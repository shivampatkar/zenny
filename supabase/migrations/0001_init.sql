-- =====================================================================
-- 0001_init.sql
-- =====================================================================

-- ---------- helper: updated_at ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- ledgers ----------
create table public.ledgers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('self','other')),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create unique index ledgers_one_self_per_user on public.ledgers (user_id) where kind = 'self';

-- ---------- accounts ----------
create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ledger_id uuid not null,
  name text not null,
  type text not null check (type in ('bank','cash','savings')),
  last4 text check (last4 ~ '^[0-9]{4}$'),            -- matches captured SMS/notifications
  opening_balance numeric(14,2) not null default 0,
  include_in_spendable boolean not null default true,  -- false for savings/FD
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (ledger_id, user_id) references public.ledgers (id, user_id) on delete cascade
);
create index accounts_ledger_idx on public.accounts (ledger_id);

-- ---------- categories ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  parent_id uuid,                                      -- null = top-level category
  kind text not null default 'expense' check (kind in ('expense','income')),
  name text not null,
  color_key text not null default 'others',            -- token key from DESIGN.md section 2.3
  icon text not null default 'tag',                    -- lucide icon name (kebab-case)
  sort_order int not null default 0,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (parent_id, user_id) references public.categories (id, user_id) on delete cascade
);
create unique index categories_unique_name on public.categories
  (user_id, coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(name));

-- ---------- udhaar ----------
create table public.udhaar_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  friend_name text not null,
  friend_phone text,
  direction text not null check (direction in ('gave','took')),
  amount numeric(14,2) not null check (amount > 0),
  entry_date date not null default current_date,
  note text,
  status text not null default 'open' check (status in ('open','partial','settled')),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.udhaar_settlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entry_id uuid not null,
  amount numeric(14,2) not null check (amount > 0),
  settled_on date not null default current_date,
  created_at timestamptz not null default now(),
  foreign key (entry_id, user_id) references public.udhaar_entries (id, user_id) on delete cascade
);

-- ---------- transactions ----------
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ledger_id uuid not null,
  account_id uuid not null,
  to_account_id uuid,                                  -- only for transfers
  type text not null check (type in ('expense','income','transfer','investment','udhaar','adjustment')),
  direction text check (direction in ('in','out')),
  amount numeric(14,2) not null check (amount > 0),
  category_id uuid,
  merchant text,
  merchant_key text,
  note text,
  occurred_at timestamptz not null default now(),
  status text not null default 'confirmed' check (status in ('pending','confirmed')),
  sources text[] not null default array['manual'],
  upi_ref text,
  udhaar_entry_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (ledger_id, user_id) references public.ledgers (id, user_id) on delete cascade,
  foreign key (account_id, user_id) references public.accounts (id, user_id) on delete restrict,
  foreign key (to_account_id, user_id) references public.accounts (id, user_id) on delete restrict,
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete set null (category_id),
  foreign key (udhaar_entry_id, user_id) references public.udhaar_entries (id, user_id) on delete set null (udhaar_entry_id),
  check ((type = 'transfer') = (to_account_id is not null)),
  check ((type = 'transfer' and direction is null) or (type <> 'transfer' and direction is not null)),
  check (type <> 'expense' or direction = 'out'),
  check (type <> 'income' or direction = 'in'),
  check (sources <@ array['sms','app','manual','corrected'])
);
create unique index transactions_upi_ref_uq on public.transactions (user_id, upi_ref) where upi_ref is not null;
create index transactions_user_time_idx on public.transactions (user_id, occurred_at desc);
create index transactions_ledger_status_time_idx on public.transactions (ledger_id, status, occurred_at desc);
create index transactions_account_idx on public.transactions (account_id);
create index transactions_merchant_idx on public.transactions (user_id, merchant_key);
create trigger transactions_updated_at before update on public.transactions
  for each row execute function public.set_updated_at();

-- ---------- merchant_rules ----------
create table public.merchant_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  merchant_key text not null,
  category_id uuid not null,
  confirmations int not null default 1,
  updated_at timestamptz not null default now(),
  unique (user_id, merchant_key),
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete cascade
);
create trigger merchant_rules_updated_at before update on public.merchant_rules
  for each row execute function public.set_updated_at();

-- ---------- reserves ----------
create table public.reserves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ledger_id uuid not null,
  kind text not null check (kind in ('emi','goal','emergency')),
  name text not null,
  target_amount numeric(14,2),                         -- goal
  saved_amount numeric(14,2) not null default 0,       -- goal; kept in sync by the app
  monthly_amount numeric(14,2),                        -- emi / emergency
  due_day int check (due_day between 1 and 31),        -- emi
  target_date date,                                    -- goal
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (ledger_id, user_id) references public.ledgers (id, user_id) on delete cascade,
  check (kind <> 'goal' or (target_amount is not null and target_date is not null)),
  check (kind = 'goal' or monthly_amount is not null),
  check (kind <> 'emi' or due_day is not null)
);

create table public.reserve_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reserve_id uuid not null,
  month date not null check (extract(day from month) = 1),   -- first day of the month
  amount numeric(14,2) not null check (amount > 0),
  transaction_id uuid,
  created_at timestamptz not null default now(),
  foreign key (reserve_id, user_id) references public.reserves (id, user_id) on delete cascade
);
create index reserve_payments_month_idx on public.reserve_payments (reserve_id, month);

-- ---------- recurring_flags ----------
create table public.recurring_flags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  merchant_key text not null,
  typical_amount numeric(14,2) not null,
  interval_days int not null,
  confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, merchant_key)
);

-- ---------- user_settings ----------
create table public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  invest_nudge_amount numeric(14,2) not null default 500,
  ui_language text not null default 'hinglish' check (ui_language in ('hinglish','english')),
  updated_at timestamptz not null default now()
);
create trigger user_settings_updated_at before update on public.user_settings
  for each row execute function public.set_updated_at();

-- ---------- RLS on every table ----------
do $$
declare t text;
begin
  foreach t in array array[
    'ledgers','accounts','categories','udhaar_entries','udhaar_settlements',
    'transactions','merchant_rules','reserves','reserve_payments',
    'recurring_flags','user_settings'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- ---------- account balances (respects RLS of the caller) ----------
create view public.account_balances with (security_invoker = true) as
select
  a.id as account_id,
  a.ledger_id,
  a.user_id,
  a.opening_balance + coalesce(sum(
    case
      when t.status <> 'confirmed' then 0
      when t.type = 'transfer' and t.account_id = a.id then -t.amount
      when t.type = 'transfer' and t.to_account_id = a.id then t.amount
      when t.account_id = a.id and t.direction = 'in' then t.amount
      when t.account_id = a.id and t.direction = 'out' then -t.amount
      else 0
    end), 0) as balance
from public.accounts a
left join public.transactions t on t.account_id = a.id or t.to_account_id = a.id
group by a.id;

-- ---------- default categories ----------
create or replace function public.seed_default_categories(uid uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare cat jsonb; parent uuid; sub text; n int := 0;
begin
  for cat in select * from jsonb_array_elements('[
    {"n":"Food","c":"food","i":"utensils","s":["Cafe","Restaurant","Street food","Groceries"]},
    {"n":"Fuel","c":"fuel","i":"fuel","s":["Petrol/Diesel","Servicing"]},
    {"n":"Bills","c":"bills","i":"receipt","s":["Electricity","Mobile recharge","Internet","Rent"]},
    {"n":"Gym","c":"gym","i":"dumbbell","s":["Fees","Diet","Supplements"]},
    {"n":"Shopping","c":"shopping","i":"shopping-bag","s":["Clothes","Electronics","Online"]},
    {"n":"Travel","c":"travel","i":"plane","s":["Bus/Train","Cab","Stay"]},
    {"n":"Health","c":"health","i":"heart-pulse","s":["Medicines","Doctor"]},
    {"n":"Education","c":"education","i":"graduation-cap","s":["Courses","Books"]},
    {"n":"Entertainment","c":"entertainment","i":"clapperboard","s":["Movies","Subscriptions","Games"]},
    {"n":"Udhaar","c":"udhaar","i":"hand-coins","s":[]},
    {"n":"Others","c":"others","i":"tag","s":[]},
    {"n":"Salary","c":"neutral","i":"banknote","k":"income","s":[]},
    {"n":"Freelance","c":"neutral","i":"briefcase","k":"income","s":[]},
    {"n":"Refund","c":"neutral","i":"undo-2","k":"income","s":[]},
    {"n":"Other income","c":"neutral","i":"banknote","k":"income","s":[]}
  ]'::jsonb) loop
    n := n + 1;
    insert into public.categories (user_id, name, color_key, icon, kind, sort_order)
      values (uid, cat->>'n', cat->>'c', cat->>'i', coalesce(cat->>'k','expense'), n)
      returning id into parent;
    for sub in select jsonb_array_elements_text(cat->'s') loop
      insert into public.categories (user_id, parent_id, name, color_key, icon, kind)
        values (uid, parent, sub, cat->>'c', cat->>'i', coalesce(cat->>'k','expense'));
    end loop;
  end loop;
end $$;

-- ---------- on signup: ledger, accounts, settings, categories ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare lid uuid;
begin
  insert into public.ledgers (user_id, name, kind) values (new.id, 'My money', 'self') returning id into lid;
  insert into public.accounts (user_id, ledger_id, name, type) values
    (new.id, lid, 'Cash', 'cash'),
    (new.id, lid, 'Kotak Bank', 'bank');
  insert into public.user_settings (user_id) values (new.id);
  perform public.seed_default_categories(new.id);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
