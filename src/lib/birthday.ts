import { digits } from "./format";

const pad = (n: number) => String(n).padStart(2, "0");
const isLeap = (y: number) => new Date(y, 1, 29).getMonth() === 1;

/** Digita só números, as barras entram sozinhas: 25/12/1998. */
export function dateMask(text: string): string {
  const d = digits(text).slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join("/");
}

/** "25/12/1998" → "1998-12-25". Devolve null se a data não existe, é futura ou anterior a 1900. */
export function parseBirth(text: string, today = new Date()): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!m) return null;
  const [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(year, month - 1, day);
  if (date.getMonth() !== month - 1 || date.getDate() !== day || year < 1900 || date > today) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

export const birthInput = (iso: string) => iso.split("-").reverse().join("/");

/** Mês e dia num número (25/12 = 1225), igual à coluna birth_md do banco. */
export const birthMd = (iso: string) => Number(iso.slice(5, 7)) * 100 + Number(iso.slice(8, 10));

/** Dias de aniversário comemorados na data. Quem nasceu em 29/02 entra em 28/02 nos anos comuns. */
export function mdsOf(date: Date): number[] {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  return md === 228 && !isLeap(date.getFullYear()) ? [228, 229] : [md];
}

export interface BirthdayDay { date: Date; mds: number[] }

/** Hoje e os próximos dias, no horário do aparelho da loja. */
export const nextDays = (count: number, from = new Date()): BirthdayDay[] =>
  Array.from({ length: count }, (_, i) => {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    return { date, mds: mdsOf(date) };
  });
