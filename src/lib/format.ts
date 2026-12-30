const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const money = (cents: number) => brl.format(cents / 100);

/** "34,90", "1.234,5" ou "34.90" → centavos. Devolve null se não for um valor. */
export function parseMoney(text: string): number | null {
  const clean = text.replace(/[R$\s]/g, "");
  if (!/^\d[\d.,]*$/.test(clean)) return null;
  const normalized = clean.includes(",") ? clean.replaceAll(".", "").replace(",", ".") : clean;
  const value = Number(normalized);
  return Number.isFinite(value) ? Math.round(value * 100) : null;
}

export const moneyInput = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

export const digits = (text: string) => text.replace(/\D/g, "");

export function phoneMask(text: string): string {
  const d = digits(text).slice(0, 11);
  if (d.length <= 2) return d && `(${d}`;
  const cut = d.length > 10 ? 7 : 6;
  return `(${d.slice(0, 2)}) ${d.slice(2, cut)}${d.length > cut ? `-${d.slice(cut)}` : ""}`;
}

export const isPhone = (text: string) => /^[1-9]\d{9,10}$/.test(digits(text));

/** Compara sem acento e sem maiúscula: "refeicao" encontra "Refeição". */
export const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

export const slugify = (text: string) => normalize(text).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
