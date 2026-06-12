import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Standard Vite + Netlify dev setup. The dev server proxies the official Netlify
// functions path (/.netlify/functions) to the local Netlify dev port. We target
// the explicit IPv4 loopback 127.0.0.1 (not "localhost") to avoid DNS / IPv6
// (::1) resolution delays or failures on Windows.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/.netlify/functions": {
        target: "http://127.0.0.1:8888",
        changeOrigin: true,
      },
    },
  },
  build: { outDir: "dist" },
});
