// Tanıtım ve mağaza görselleri, uygulamadaki SVG tanımlarını doğrudan kullanır.
import { readFileSync } from "node:fs";

export const atolye = readFileSync(new URL("../uygulama/src/tasarim/atolye.svg", import.meta.url), "utf8");
export const R = { krem: "#f9f4ea", kum: "#f0e5d4", murekkep: "#301c13", kagit: "#fffdf7", sari: "#f9d28b" };
