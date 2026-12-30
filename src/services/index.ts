import { isDemo, supabaseConfig } from "@/config/env";
import type { DataService } from "./types";

// Cada modo é carregado só quando usado: a demonstração não pesa no site real, e vice-versa.
let instance: Promise<DataService> | undefined;

export function service(): Promise<DataService> {
  instance ??= isDemo
    ? import("./demo").then((m) => m.createDemoService())
    : supabaseConfig
      ? import("./supabase").then((m) => m.createSupabaseService(supabaseConfig!))
      : Promise.reject(new Error("Faltam as chaves do Supabase. Veja o arquivo .env.example."));
  return instance;
}

export const errorText = (error: unknown) =>
  error instanceof Error && error.message ? error.message : "Algo falhou. Tente de novo.";
