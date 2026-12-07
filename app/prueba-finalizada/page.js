"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";

export default function PruebaFinalizada() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function activar() {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        window.location.assign("/login");
        return;
      }

      const { data, error: failure } =
        await supabase.functions.invoke(
          "paypal-live-start",
          { body: {} }
        );

      if (
        failure ||
        data?.ok !== true ||
        data.environment !== "live"
      ) {
        throw new Error("subscription_failed");
      }

      if (data.checkout_enabled !== true) {
        setError(
          "Las suscripciones estarán disponibles próximamente."
        );
        return;
      }

      const target = new URL(data.approval_url);

      if (target.origin !== "https://www.paypal.com") {
        throw new Error("invalid_url");
      }

      window.location.assign(target.href);

    } catch {
      setError(
        "No pudimos iniciar tu suscripción. Intentá nuevamente o contactá con Emuná."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={page}>
      <section style={card}>
        <h1 style={titulo}>
          Tu crochet con firma
        </h1>

        <p style={texto}>
          Seguí creando con Emuná Crochet Estudio.
        </p>

        <p style={texto}>
          Accedé a todas las herramientas por USD 6 al mes.
        </p>

        <p style={texto}>
          Si es tu primera suscripción, disponés de 14 días gratuitos.
        </p>

        <p style={texto}>
          Si ya utilizaste tu período gratuito, podés reactivar tu membresía mensual.
        </p>

        <p style={texto}>
          Podés cancelar la renovación automática desde PayPal.
        </p>

        <button
          style={boton}
          onClick={activar}
          disabled={busy}
        >
          {busy
            ? "Conectando con PayPal..."
            : "Activar mi membresía"}
        </button>

        {error && (
          <p role="alert" style={texto}>
            {error}
          </p>
        )}
      </section>
    </main>
  );
}

const page = {
  minHeight: "100vh",
  background: "#f5f1ea",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "20px",
};

const card = {
  width: "100%",
  maxWidth: "520px",
  background: "white",
  padding: "40px",
  borderRadius: "28px",
  border: "1px solid #eadfd5",
  textAlign: "center",
};

const titulo = {
  fontSize: "42px",
  color: "#2f221c",
  marginBottom: "20px",
};

const texto = {
  color: "#6b625d",
  lineHeight: "1.7",
  marginBottom: "16px",
  fontSize: "18px",
};

const boton = {
  marginTop: "20px",
  padding: "16px 24px",
  borderRadius: "16px",
  border: "none",
  background: "#3f2e27",
  color: "white",
  fontSize: "16px",
  cursor: "pointer",
};
