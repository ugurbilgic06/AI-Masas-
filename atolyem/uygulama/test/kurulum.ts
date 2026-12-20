// Testler Türkçe çalışır: dil, cihaz dili yerine bu sahte depodan okunur. İngilizce denemesi test/dil.test.ts'te.
const depo = new Map<string, string>([["atolyem.dil", "tr"]]);
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (k: string) => depo.get(k) ?? null,
    setItem: (k: string, v: string) => void depo.set(k, String(v)),
    removeItem: (k: string) => void depo.delete(k),
    clear: () => depo.clear(),
    key: (i: number) => [...depo.keys()][i] ?? null,
    get length() {
      return depo.size;
    },
  },
});
