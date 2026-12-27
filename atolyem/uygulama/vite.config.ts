/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from "vite";
import { readFileSync } from "node:fs";
import { svelte } from "@sveltejs/vite-plugin-svelte";

// Geliştirmede /api istekleri (WebSocket dahil) ve proje fotoğrafları yerel sunucuya (wrangler dev, 8787) gider.
const yerelSunucu = { "/api": { target: "http://127.0.0.1:8787", ws: true }, "/projeler": { target: "http://127.0.0.1:8787" } };

/** Derlemede paketteki atölye listesi: henüz açılmamış atölyeler ve iç notlar pakete girmez (açılınca sunucudan gelir). */
const acikAtolyeler: Plugin = {
  name: "acik-atolyeler",
  apply: "build",
  enforce: "pre",
  load(id) {
    if (!id.split("?")[0].endsWith("/web/atolyeler.json")) return null;
    const { not: _, ...dosya } = JSON.parse(readFileSync(id.split("?")[0], "utf8"));
    return JSON.stringify({ ...dosya, atolyeler: dosya.atolyeler.filter((a: { durum?: string }) => a.durum !== "kapali") });
  },
};

export default defineConfig({
  plugins: [acikAtolyeler, svelte()],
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
