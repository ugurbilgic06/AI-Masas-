/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

// Geliştirmede /api istekleri (WebSocket dahil) ve tarif fotoğrafları yerel sunucuya (wrangler dev, 8787) gider.
const yerelSunucu = { "/api": { target: "http://127.0.0.1:8787", ws: true }, "/tarifler": { target: "http://127.0.0.1:8787" } };

export default defineConfig({
  plugins: [svelte()],
  base: "./",
  build: { outDir: "dist", target: "es2022", assetsInlineLimit: 0, sourcemap: false, emptyOutDir: true },
  // Tariflerin yedeği sofrato/web/tarifler.json (sunucuyla tek kaynak).
  server: { port: 5173, strictPort: true, proxy: yerelSunucu, fs: { allow: [".."] } },
  preview: { port: 4173, strictPort: true, proxy: yerelSunucu },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
    // Kısıtlı Windows ortamında her dosya için ayrı süreç açmak EPERM ile kesiliyor.
    ...(process.platform === "win32" ? { pool: "threads" as const, maxWorkers: 2 } : {}),
  },
});
