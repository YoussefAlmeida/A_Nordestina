import { createJSONStorage } from "zustand/middleware";

// Navegação privada ou bloqueio de cookies pode lançar erro: nesse caso guardamos em memória.
const memory = new Map<string, string>();
export const safeStorage = {
  getItem(key: string): string | null {
    try { return localStorage.getItem(key) ?? memory.get(key) ?? null; } catch { return memory.get(key) ?? null; }
  },
  setItem(key: string, value: string) {
    memory.set(key, value);
    try { localStorage.setItem(key, value); } catch { /* segue em memória */ }
  },
  removeItem(key: string) {
    memory.delete(key);
    try { localStorage.removeItem(key); } catch { /* segue em memória */ }
  },
};
export const jsonStorage = createJSONStorage(() => safeStorage);
