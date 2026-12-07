"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
} from "react";

import { supabase } from "./lib/supabase";

const SessionContext = createContext();

export function SessionProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [membership, setMembership] = useState(null);
  const [accessError, setAccessError] = useState(false);
  const currentUser = useRef(null);

  const userId = session?.user?.id || null;

  useEffect(() => {
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        if (!active) return;

        const nextUser =
          currentSession?.user?.id || null;

        if (currentUser.current !== nextUser) {
          currentUser.current = nextUser;
          setLoading(true);
          setMembership(null);
          setAccessError(false);
        }

        setSession(currentSession);

        if (!nextUser) {
          setLoading(false);
        }
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!userId) return;

    let active = true;
    let checking = false;

    async function verificarMembresia() {
      if (!active || checking) return;

      checking = true;

      try {
        const { data, error } =
          await supabase.functions.invoke(
            "paypal-live-access",
            { body: {} }
          );

        if (
          !active ||
          currentUser.current !== userId
        ) return;

        if (
          error ||
          data?.ok !== true ||
          data.environment !== "live"
        ) {
          throw new Error("access_check_failed");
        }

        setMembership({
          userId,
          allowed: data.allowed === true,
          accessUntil: data.access_until || null,
        });

        setAccessError(false);

      } catch {
        if (
          !active ||
          currentUser.current !== userId
        ) return;

        setMembership(null);
        setAccessError(true);

      } finally {
        checking = false;

        if (
          active &&
          currentUser.current === userId
        ) {
          setLoading(false);
        }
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
  }, [userId]);

  const hasAccess =
    !!session &&
    membership?.userId === userId &&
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
