"use client";

import { useEffectiveUid } from "@/lib/useEffectiveUid";
import { useAuthUid } from "@/lib/useAuthUid";

// Unified access info:
// - authUid: logged-in user UID
// - uid: effective owner UID used for all reads/writes under users/{uid}/...
export function useAccess() {
  const { uid: authUid, authLoading } = useAuthUid();
  const { effectiveUid, role, canWrite, loading: effLoading } = useEffectiveUid();

  // useEffectiveUid already depends on auth uid; treat either loading as auth loading.
  const loading = authLoading || effLoading;

  return { authUid, uid: effectiveUid, role, canWrite, loading };
}
