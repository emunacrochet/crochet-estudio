
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { supabase } from "./lib/supabase";

const SessionContext = createContext();

export function SessionProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [membership, setMembership] = useState(null);
  const [accessError, setAccessError] = useState(false);

  useEffect(() => {
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (!active) return;

      setLoading(true);
      setMembership(null);
      setSession(currentSession);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function verificarMembresia() {
      if (!session) {
        setMembership(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setAccessError(false);

      try {
        const { data, error } =
          await supabase.functions.invoke(
            "paypal-sandbox-access",
            { body: {} }
          );

        if (!active) return;

        if (
          error ||
          data?.ok !== true ||
          data.environment !== "sandbox"
        ) {
          throw new Error("access_check_failed");
        }

        setMembership({
          userId: session.user.id,
          allowed: data.allowed === true,
          accessUntil: data.access_until || null,
        });

      } catch {
        if (!active) return;

        setMembership(null);
        setAccessError(true);

      } finally {
        if (active) setLoading(false);
      }
    }

    verificarMembresia();

    const interval = setInterval(
      verificarMembresia,
      60000
    );

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [session]);

  const hasAccess =
    !!session &&
    membership?.userId === session.user.id &&
    membership?.allowed === true &&
    Date.parse(membership.accessUntil) > Date.now();

  const trialExpired = !!session && !hasAccess;

  return (
    <SessionContext.Provider
      value={{
        session,
        loading,
        membership,
        hasAccess,
        trialExpired,
        accessError,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}
