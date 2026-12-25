// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// A separate constant because the wrapper's types omit `vercel`, though Nitro receives it.
const vercelNitro = {
  preset: "vercel",
  vercel: { config: { version: 3, images: { sizes: [640, 1200], formats: ["image/webp"], minimumCacheTTL: 31536000, domains: [], localPatterns: [{ pathname: "^/photo/.*$" }] } } },
};

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  // Only applies on Vercel's own build machines (VERCEL is set there, never inside the
  // Lovable sandbox), so Lovable's Cloudflare publishing is unaffected.
  ...(process.env["VERCEL"] ? { nitro: vercelNitro } : {}),
  // Vercel's image resizer only exists there, so other hosts must request the original photo.
  vite: { define: { __VERCEL_IMAGES__: JSON.stringify(Boolean(process.env["VERCEL"])) } },
});
