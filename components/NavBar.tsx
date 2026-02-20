"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuthUid } from "@/lib/useAuthUid";
import { useToast } from "@/components/ToastProvider";

function NavItem({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + "/");

  return (
    <Link
      href={href}
      style={{
        padding: "8px 12px",
        borderRadius: 10,
        border: active ? "1px solid #111" : "1px solid transparent",
        background: active ? "#111" : "transparent",
        color: active ? "white" : "black",
        textDecoration: "none",
        fontWeight: 600,
        fontSize: 14,
      }}
    >
      {label}
    </Link>
  );
}

export function NavBar() {
  const { uid, authLoading } = useAuthUid();
  const toast = useToast();

  async function handleLogout() {
    try {
      await signOut(auth);
      toast.success("Logged out successfully", "Done");
    } catch (error: any) {
      toast.error(error?.message || "Logout failed", "Error");
    }
  }

  return (
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        background: "rgba(255,255,255,0.95)",
        backdropFilter: "blur(10px)",
        borderBottom: "1px solid #eee",
      }}
    >
      <div
        style={{
          maxWidth: 1100,
          margin: "0 auto",
          padding: "12px 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        {/* Left */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ fontWeight: 900, fontSize: 16 }}>Installments</div>

          <div style={{ width: 1, height: 18, background: "#ddd" }} />

          <nav style={{ display: "flex", gap: 8 }}>
            <NavItem href="/dashboard" label="Dashboard" />
            <NavItem href="/customers" label="Customers" />
            <NavItem href="/due" label="Due" />
          </nav>
        </div>

        {/* Right */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ fontSize: 12, color: "#666" }}>
            {authLoading ? "Loading..." : uid ? "User Logged In" : "Not Logged"}
          </div>

          <button
            onClick={handleLogout}
            disabled={!uid || authLoading}
            style={{
              padding: "8px 12px",
              borderRadius: 10,
              border: "1px solid #ddd",
              background: !uid || authLoading ? "#f5f5f5" : "white",
              cursor: !uid || authLoading ? "not-allowed" : "pointer",
              fontWeight: 600,
            }}
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}