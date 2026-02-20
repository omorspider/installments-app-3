"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAccess } from "@/lib/useAccess";

export function useRequireAuth(redirectTo: string = "/login") {
  const router = useRouter();
  const { uid, loading: authLoading } = useAccess();

  useEffect(() => {
    if (authLoading) return;
    if (!uid) router.replace(redirectTo);
  }, [uid, authLoading, router, redirectTo]);

  return { uid, authLoading };
}