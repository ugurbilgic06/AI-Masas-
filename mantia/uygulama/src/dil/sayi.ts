import { yerel } from "./dil";

/** Yüzde, seçili dilin yazımıyla ("95%", "%95", "95 %"). oran: 0 ile 1 arası. */
export const yuzde = (oran: number): string => oran.toLocaleString(yerel(), { style: "percent", maximumFractionDigits: 0 });

/** Tek ondalıklı sayı, seçili dilin yazımıyla ("1.4", "1,4"). */
export const ondalik = (x: number): string => x.toLocaleString(yerel(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
