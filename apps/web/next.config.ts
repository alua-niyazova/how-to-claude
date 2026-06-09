import type { NextConfig } from "next";
import path from "node:path";

// In a pnpm workspace, dependencies (including `next` itself) are installed
// into the workspace root's node_modules. Tell Turbopack to use the workspace
// root so module resolution can walk up to find them.
const workspaceRoot = path.resolve(__dirname, "../..");

// Baseline security headers applied to every response. These are the
// non-breaking, high-value protections (clickjacking, MIME sniffing, referrer
// leakage, unused browser features). A full script-src CSP needs per-request
// nonces + dynamic rendering and live-browser validation against PostHog /
// Supabase origins, so it is intentionally deferred rather than shipped in a
// form that could break hydration or analytics.
const securityHeaders = [
  // Stop browsers from MIME-sniffing a response into an unexpected type.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Clickjacking defense. frame-ancestors (below) is the modern equivalent;
  // X-Frame-Options covers older browsers. The receipt proxy serves images
  // inline on this origin, so disallowing cross-origin framing matters.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  // Don't leak full URLs (which can carry IDs) to third-party origins.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // This app uses none of these powerful features; disable them org-wide.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  turbopack: {
    root: workspaceRoot,
  },
  outputFileTracingRoot: workspaceRoot,
  allowedDevOrigins: ["172.20.10.3"],
  // Hide the dev "Rendering…" badge when capturing enablement-video footage.
  // Start the dev server with RECORDING=1 pnpm dev to enable.
  devIndicators: process.env.RECORDING === "1" ? false : undefined,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
