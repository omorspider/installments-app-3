"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/app/providers";
import { useEffectiveUid } from "@/lib/useEffectiveUid";
import { useTheme } from "@/components/ThemeProvider";
import NetworkWatcher from "@/lib/NetworkWatcher";

function NavLink({ href, label }: { href: string; label: string }) {
  const p = usePathname();
  const active = p === href || (href !== "/" && p.startsWith(href));
  return (
    <Link href={href}>
      <button className={`btn ${active ? "btnPrimary" : ""}`}>{label}</button>
    </Link>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { role } = useEffectiveUid();
  const { theme, toggle } = useTheme();

  return (
    <div className="container">
      <NetworkWatcher />
      <div className="card" style={{ padding: 14, display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ fontWeight: 900 }}>AQSAT</div>
          <span className="badge">v1</span>
        </div>

        <div className="row" style={{ alignItems: "center" }}>
          <NavLink href="/dashboard" label="Dashboard" />
          <NavLink href="/customers" label="Customers" />
          <NavLink href="/due" label="Due" />
          <NavLink href="/export" label="Export" />
          {role !== "viewer" && <NavLink href="/admin" label="Admin" />}

          <button className="btn" onClick={toggle} title="Toggle theme">
            {theme === "dark" ? "Light" : "Dark"}
          </button>
          {user ? (
            <button className="btn btnDanger" onClick={() => signOut(auth)}>
              Logout
            </button>
          ) : (
            <NavLink href="/login" label="Login" />
          )}
        </div>
      </div>

      <div className="space" />
      {children}
    </div>
  );
}