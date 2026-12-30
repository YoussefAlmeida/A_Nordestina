import { fileURLToPath } from "node:url";
import tailwind from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const demoHead: Plugin = {
  name: "demo-head",
  transformIndexHtml: {
    order: "post",
    handler: (html) =>
      html
        .replaceAll(" crossorigin", "")
        .replace("</title>", `</title>\n    <meta name="claude:search" content="Cardápio digital da A Nordestina Cafeteria e Gelatos, em Feira de Santana. O visitante escolhe lanches, refeições, salgados, bebidas, sobremesas e combos, personaliza com adicionais, monta a sacola e finaliza o pedido para o WhatsApp. Inclui painel administrativo de pedidos e produtos. Visual em marrom chocolate e areia com fotos grandes. Versão de demonstração com produtos e preços fictícios." />`),
  },
};

// "npm run build"      → site de produção (Vercel, Netlify…)
// "npm run build:demo" → demonstração sem servidor, em caminhos relativos
export default defineConfig(({ mode }) => ({
  base: mode === "demo" ? "./" : "/",
  plugins: [react(), tailwind(), ...(mode === "demo" ? [demoHead] : [])],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: {
    outDir: mode === "demo" ? "dist-demo" : "dist",
    target: "es2022",
    assetsInlineLimit: (file: string) => (mode === "demo" && file.endsWith(".woff2") ? true : undefined),
  },
}));
