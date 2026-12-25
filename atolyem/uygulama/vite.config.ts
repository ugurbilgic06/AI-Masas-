/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

// Geliştirmede /api istekleri (WebSocket dahil) ve proje fotoğrafları yerel sunucuya (wrangler dev, 8787) gider.
const yerelSunucu = { "/api": { target: "http://127.0.0.1:8787", ws: true }, "/projeler": { target: "http://127.0.0.1:8787" } };

export default defineConfig({
  plugins: [svelte()],
  base: "./",
  build: {
    outDir: "dist",
    target: "es2022",
    assetsInlineLimit: 0,
    sourcemap: false,
    emptyOutDir: true,
    // Çevrimdışı kataloglar uygulamayla birlikte yüklenir, ayrı dosyada paketlenir.
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: "katalog", test: /\/(web|global\/icerik)\/.*\.json$/ }] },
      },
    },
  },
  // Projelerin yedeği atolyem/web/projeler.json (sunucuyla tek kaynak).
  server: { port: 5173, strictPort: true, proxy: yerelSunucu, fs: { allow: [".."] } },
  preview: { port: 4173, strictPort: true, proxy: yerelSunucu },
  test: { include: ["test/**/*.test.ts"], environment: "node", setupFiles: ["test/kurulum.ts"] },
});
