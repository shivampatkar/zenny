-- =====================================================================
-- 0002_monthly_budgets.sql
-- Monthly category spending limits scoped by user, ledger, category, and calendar month
-- =====================================================================

create table public.category_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ledger_id uuid not null,
  category_id uuid not null,
  month text not null check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  limit_amount numeric(14,2) not null check (limit_amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, ledger_id, category_id, month),
  foreign key (ledger_id, user_id) references public.ledgers (id, user_id) on delete cascade,
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete cascade
);

create index category_budgets_ledger_month_idx
  on public.category_budgets (user_id, ledger_id, month);

create trigger category_budgets_updated_at
  before update on public.category_budgets
  for each row execute function public.set_updated_at();

alter table public.category_budgets enable row level security;

create policy "own rows" on public.category_budgets
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
