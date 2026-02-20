"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

type ToastType = "success" | "error" | "info";

type Toast = {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
};

type ToastCtx = {
  show: (t: Omit<Toast, "id">) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
};

const Ctx = createContext<ToastCtx | null>(null);

export function useToast() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useToast must be used inside ToastProvider");
  return v;
}

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback((t: Omit<Toast, "id">) => {
    const id = uid();
    const toast: Toast = { id, ...t };
    setToasts((prev) => [toast, ...prev].slice(0, 4));

    // auto dismiss
    setTimeout(() => remove(id), 3500);
  }, [remove]);

  const api = useMemo<ToastCtx>(() => ({
    show,
    success: (message, title) => show({ type: "success", message, title }),
    error: (message, title) => show({ type: "error", message, title }),
    info: (message, title) => show({ type: "info", message, title }),
  }), [show]);

  return (
    <Ctx.Provider value={api}>
      {children}

      <div style={{
        position: "fixed",
        top: 14,
        right: 14,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        zIndex: 9999,
        width: 320,
        maxWidth: "calc(100vw - 28px)",
      }}>
        {toasts.map((t) => (
          <div
            key={t.id}
            style={{
              borderRadius: 14,
              padding: 12,
              border: "1px solid rgba(255,255,255,0.12)",
              background: "rgba(10,10,10,0.95)",
              boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <div style={{ fontWeight: 900 }}>
                {t.title || (t.type === "success" ? "Done" : t.type === "error" ? "Error" : "Info")}
              </div>
              <button
                onClick={() => remove(t.id)}
                className="btn"
                style={{ padding: "4px 8px" }}
              >
                ✕
              </button>
            </div>

            <div style={{
              marginTop: 6,
              fontSize: 14,
              opacity: 0.9,
              color:
                t.type === "success" ? "#67e8a9" :
                t.type === "error" ? "#fb7185" :
                "#93c5fd"
            }}>
              {t.message}
            </div>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}