const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabaseConfig = url && key ? { url, key } : null;

/**
 * Demonstração (VITE_DEMO=true): sem banco, dados guardados só neste navegador. Com as chaves do Supabase, sai de cena sozinha.
 * Em produção sem as chaves do Supabase o site mostra um aviso em vez de fingir que recebe pedidos.
 */
export const isDemo = !supabaseConfig && (import.meta.env.VITE_DEMO === "true" || import.meta.env.DEV);
