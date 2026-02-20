"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

type ConfirmOptions = {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
};

type ConfirmCtx = {
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
};

const Ctx = createContext<ConfirmCtx | null>(null);

export function useConfirm() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useConfirm must be used inside ConfirmProvider");
  return v;
}

export default function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const [resolver, setResolver] = useState<((v: boolean) => void) | null>(null);

  const confirm = useCallback((o: ConfirmOptions) => {
    setOpts(o);
    setOpen(true);
    return new Promise<boolean>((resolve) => {
      setResolver(() => resolve);
    });
  }, []);

  const close = useCallback((result: boolean) => {
    setOpen(false);
    resolver?.(result);
    setResolver(null);
    setTimeout(() => setOpts(null), 0);
  }, [resolver]);

  const api = useMemo(() => ({ confirm }), [confirm]);

  return (
    <Ctx.Provider value={api}>
      {children}

      {open && opts && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9998,
            padding: 16,
          }}
          onMouseDown={() => close(false)}
        >
          <div
            className="card"
            style={{ width: 420, maxWidth: "100%", padding: 14 }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div style={{ fontWeight: 900, fontSize: 18 }}>
              {opts.title || "Confirm"}
            </div>

            <div className="space" />

            <div className="muted" style={{ lineHeight: 1.4 }}>
              {opts.message}
            </div>

            <div className="space" />

            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button className="btn" onClick={() => close(false)}>
                {opts.cancelText || "Cancel"}
              </button>

              <button
                className={`btn ${opts.danger ? "btnDanger" : "btnPrimary"}`}
                onClick={() => close(true)}
              >
                {opts.confirmText || "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}