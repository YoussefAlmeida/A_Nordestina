// Os cards usam a cor do fundo da própria foto. Aqui garantimos que o texto continue legível em qualquer tom.
type RGB = [number, number, number];
export const CREAM = "#FFF5E9";
export const INK = "#2B130B";

const toRgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const toHex = (rgb: RGB) => "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

function luminance([r, g, b]: RGB) {
  const f = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(toRgb(a)), luminance(toRgb(b))].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

export const inkFor = (tone: string) => (contrast(tone, CREAM) >= contrast(tone, INK) ? CREAM : INK);

/** Escurece o tom aos poucos até o texto passar de 5:1 (acima do mínimo WCAG AA). */
export function readableTone(hex: string): string {
  let rgb = toRgb(hex);
  while (contrast(toHex(rgb), inkFor(toHex(rgb))) < 5) rgb = rgb.map((v) => v * 0.96) as RGB;
  return toHex(rgb);
}
