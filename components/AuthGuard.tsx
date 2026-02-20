"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthUid } from "@/lib/useAuthUid";

const PUBLIC_ROUTES = ["/login", "/register"];

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { uid, authLoading } = useAuthUid();
  const router = useRouter();
  const pathname = usePathname();

  const isPublic = PUBLIC_ROUTES.includes(pathname);

  useEffect(() => {
    if (authLoading) return;

    // لو داخل public وهو logged in → ودّيه dashboard
    if (uid && isPublic) {
      router.replace("/dashboard");
    }
  }, [authLoading, uid, isPublic, router]);

  // أثناء التحميل في public pages فقط
  if (authLoading && isPublic) return <div style={{ padding: 16 }}>Loading...</div>;

  // لو مش public، متعملش أي حاجه هنا — الحماية شغالة من ProtectedLayout
  return <>{children}</>;
}