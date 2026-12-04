
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "./SessionProvider";

export default function AuthGuard({ children }) {
  const router = useRouter();

  const {
    session,
    loading,
    hasAccess,
    accessError,
  } = useSession();

  useEffect(() => {
    if (loading) return;

    if (!session) {
      router.replace("/login");
      return;
    }

    if (!hasAccess && !accessError) {
      router.replace("/prueba-finalizada");
    }
  }, [
    session,
    loading,
    hasAccess,
    accessError,
    router,
  ]);

  if (loading) {
    return (
      <main style={loadingStyle}>
        Verificando membresía...
      </main>
    );
  }

  if (session && accessError) {
    return (
      <main style={loadingStyle}>
        <p>No pudimos verificar tu membresía.</p>
        <button
          style={buttonStyle}
          onClick={() => window.location.reload()}
        >
          Intentar nuevamente
        </button>
      </main>
    );
  }

  if (!session || !hasAccess) {
    return null;
  }

  return children;
}

const loadingStyle = {
  minHeight: "100vh",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  background: "#f5f1ea",
  fontFamily: "Georgia, serif",
  fontSize: "22px",
  textAlign: "center",
  padding: "20px",
};

const buttonStyle = {
  padding: "14px 24px",
  borderRadius: "12px",
  border: "none",
  background: "#3f2e27",
  color: "white",
  fontSize: "16px",
  cursor: "pointer",
};
