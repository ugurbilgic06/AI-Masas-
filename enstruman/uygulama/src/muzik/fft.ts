// Gerçek sinyal için radix-2 FFT (genlik spektrumu). Akor kroması ve vuruş akısı için.

const onbellek = new Map<number, { cos: Float32Array; sin: Float32Array; ters: Uint32Array; pencere: Float32Array }>();

function hazirla(n: number) {
  let h = onbellek.get(n);
  if (h) return h;
  if (n & (n - 1)) throw new Error("FFT boyu 2'nin kuvveti olmalı");
  const cos = new Float32Array(n / 2);
  const sin = new Float32Array(n / 2);
  for (let i = 0; i < n / 2; i++) {
    cos[i] = Math.cos((2 * Math.PI * i) / n);
    sin[i] = -Math.sin((2 * Math.PI * i) / n);
  }
  const ters = new Uint32Array(n);
  const bit = Math.log2(n);
  for (let i = 0; i < n; i++) {
    let r = 0;
    for (let b = 0; b < bit; b++) r |= ((i >> b) & 1) << (bit - 1 - b);
    ters[i] = r;
  }
  // Hann penceresi
  const pencere = new Float32Array(n);
  for (let i = 0; i < n; i++) pencere[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
  h = { cos, sin, ters, pencere };
  onbellek.set(n, h);
  return h;
}

/**
 * x[bas .. bas+n) penceresinin (Hann) genlik spektrumu: cikis[0 .. n/2]. Dizi dışındaki örnekler 0 sayılır.
 * re/im çalışma dizileri (n uzunlukta) verilirse yeniden kullanılır.
 */
export function genlikSpektrumu(x: Float32Array, bas: number, n: number, cikis: Float32Array, re?: Float32Array, im?: Float32Array): Float32Array {
  const { cos, sin, ters, pencere } = hazirla(n);
  const R = re && re.length >= n ? re : new Float32Array(n);
  const I = im && im.length >= n ? im : new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const k = bas + i;
    const v = k >= 0 && k < x.length ? x[k] * pencere[i] : 0;
    R[ters[i]] = v;
    I[ters[i]] = 0;
  }
  for (let boy = 2; boy <= n; boy <<= 1) {
    const yarim = boy >> 1;
    const adim = n / boy;
    for (let i = 0; i < n; i += boy) {
      for (let j = 0; j < yarim; j++) {
        const c = cos[j * adim];
        const s = sin[j * adim];
        const a = i + j;
        const b = a + yarim;
        const tr = R[b] * c - I[b] * s;
        const ti = R[b] * s + I[b] * c;
        R[b] = R[a] - tr;
        I[b] = I[a] - ti;
        R[a] += tr;
        I[a] += ti;
      }
    }
  }
  const m = n / 2 + 1;
  const o = cikis.length >= m ? cikis : new Float32Array(m);
  for (let i = 0; i < m; i++) o[i] = Math.hypot(R[i], I[i]);
  return o;
}
