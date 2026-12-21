/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

// Geliştirmede /api istekleri (WebSocket dahil) yerel sunucuya (wrangler dev, 8787) gider.
const yerelSunucu = { "/api": { target: "http://127.0.0.1:8787", ws: true } };

export default defineConfig({
  plugins: [svelte()],
  base: "./",
  build: { outDir: "dist", target: "es2022", assetsInlineLimit: 0, sourcemap: false, emptyOutDir: true },
  // Katalog ve derslerin pakete gömülü yedeği enstruman/web/*.json (sunucuyla tek kaynak).
  server: { port: 5173, strictPort: true, proxy: yerelSunucu, fs: { allow: [".."] } },
  preview: { port: 4173, strictPort: true, proxy: yerelSunucu },
  test: { include: ["test/**/*.test.ts"], environment: "node", setupFiles: ["test/kurulum.ts"] },
});
