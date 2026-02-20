// app/layout.tsx
import "./globals.css";
import type { Metadata } from "next";

import { AuthProvider } from "./providers";
import AuthGuard from "@/components/AuthGuard";
import AppShell from "@/components/AppShell";
import ConfirmProvider from "@/components/ConfirmProvider";
import ToastProvider from "@/components/ToastProvider";
import { ThemeProvider } from "@/components/ThemeProvider";

export const metadata: Metadata = {
  title: "AQSAT",
  description: "Installments App",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* لازم AuthProvider يبقى بره الكل عشان useAuthUids يشتغل */}
        <AuthProvider>
          <ToastProvider>
            <ConfirmProvider>
              <ThemeProvider>
                <AuthGuard>
                  <AppShell>{children}</AppShell>
                </AuthGuard>
              </ThemeProvider>
            </ConfirmProvider>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}