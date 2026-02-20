import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    const csp = [
      "default-src 'self'",
      // Next/Vercel + images
      "img-src 'self' data: https: blob:",
      // Firebase Auth / Firestore / Google
      "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.gstatic.com",
      // Firebase auth popups / redirects
      "frame-src 'self' https://*.firebaseapp.com https://*.google.com",
      // scripts (Next + firebase)
      "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://*.gstatic.com https://*.google.com",
      // styles
      "style-src 'self' 'unsafe-inline'",
      // fonts
      "font-src 'self' data: https:",
    ].join("; ");

    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
          { key: "Content-Security-Policy", value: csp },
        ],
      },
    ];
  },
};

export default nextConfig;