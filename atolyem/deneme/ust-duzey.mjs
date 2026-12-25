// Sunucu modülünün üst düzeyini Node'da çalıştırır. Tanım sırası (const'a tanımından önce erişim) gibi hataları
// Cloudflare yükleme anında reddeder; yerel wrangler dev bunları her zaman göstermez. Yayından önce çalıştır.
// Çalıştırma: node atolyem/deneme/ust-duzey.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const kaynak = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../sunucu/worker.js");
const satir = 'import { DurableObject } from "cloudflare:workers";';
const metin = fs.readFileSync(kaynak, "utf8");
if (!metin.includes(satir)) throw new Error("cloudflare:workers içe aktarması bulunamadı");
const klasor = fs.mkdtempSync(path.join(os.tmpdir(), "atolyem-ust-"));
const dosya = path.join(klasor, "worker.mjs");
fs.writeFileSync(dosya, metin.replace(satir, "class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }"));
try {
  const m = await import(pathToFileURL(dosya).href);
  if (!m.default || typeof m.default.fetch !== "function" || typeof m.default.scheduled !== "function") throw new Error("fetch ya da scheduled yok");
  console.log("üst düzey tamam:", Object.keys(m).join(", "));
} catch (e) {
  console.error("ÜST DÜZEY HATASI:", e && e.message);
  process.exitCode = 1;
} finally {
  fs.rmSync(klasor, { recursive: true, force: true });
}
