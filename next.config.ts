import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// The Supabase origin is needed for auth, realtime (websocket) and the resume viewer.
function supabaseSources(): { http: string; ws: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return { http: "https://*.supabase.co", ws: "wss://*.supabase.co" };
  const { origin } = new URL(url);
  return { http: origin, ws: origin.replace(/^http/, "ws") };
}

const supabase = supabaseSources();
const cal = "https://cal.com https://app.cal.com";

const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js injects inline bootstrap scripts; a nonce-based policy would force every
  // page to render dynamically. 'unsafe-eval' is only needed by the dev server.
  `script-src 'self' 'unsafe-inline' https://app.cal.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${supabase.http} ${supabase.ws} ${cal}`,
  `frame-src 'self' ${supabase.http} ${cal}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Hides the round "N" badge in development. Errors are still shown.
  devIndicators: false,
  experimental: {
    // Reuse a visited page for 30 seconds so going back to it is instant. Pages with
    // live data refresh themselves in the background (components/realtime).
    staleTimes: { dynamic: 30 },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
