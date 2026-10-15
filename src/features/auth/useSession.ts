import { useEffect, useState } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

export interface AuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isConfigured: boolean;
  signOut: () => Promise<void>;
}

export const useSession = (): AuthState => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(() => isConfiguredSafe());

  useEffect(() => {
    if (!isConfiguredSafe()) {
      return;
    }

    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      setSession(initialSession);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    if (isConfiguredSafe()) {
      await supabase.auth.signOut();
    }
    setSession(null);
  };

  return {
    session,
    user: session?.user ?? null,
    loading,
    isConfigured: isConfiguredSafe(),
    signOut,
  };
};

function isConfiguredSafe(): boolean {
  try {
    return isSupabaseConfigured;
  } catch {
    return false;
  }
}
