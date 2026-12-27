// Testler için bellekte sahte localStorage (Node ortamında yoktur). Dil anahtarı yoksa testler cihaz dilini değil
// Türkçeyi kullanır; İngilizce denemeleri dili kendileri seçer.
const depo = new Map<string, string>();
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
