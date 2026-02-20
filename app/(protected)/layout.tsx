"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthUid } from "@/lib/useAuthUid";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { uid, authLoading } = useAuthUid();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !uid) router.replace("/login");
  }, [uid, authLoading, router]);

  if (authLoading) return <div style={{ padding: 16 }}>Loading…</div>;
  if (!uid) return <div style={{ padding: 16 }}>Redirecting…</div>;

  return <>{children}</>;
}