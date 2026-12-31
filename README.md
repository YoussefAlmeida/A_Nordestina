# A Nordestina · Cardápio digital

Cardápio com pedido pelo WhatsApp e painel administrativo.
Feito em React, TypeScript, Tailwind CSS e Supabase (banco de dados, login e fotos).

> Produtos, preços e fotos são **de demonstração**. As fotos foram geradas por IA: troque pelas fotos reais antes de divulgar.

## Ver no seu computador

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install
npm run dev
```

Abra o endereço que aparecer. Sem o Supabase configurado, o site roda em **modo demonstração**: tudo funciona, mas fica salvo só no seu navegador. O painel fica em `/admin`.

## Colocar no ar

### 1. Criar o banco (Supabase)

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Abra **SQL Editor** e rode, nesta ordem, o conteúdo de:
   - `supabase/migrations/0001_estrutura.sql` (tabelas)
   - `supabase/migrations/0002_seguranca.sql` (regras de acesso e função de pedido)
   - `supabase/migrations/0003_aniversarios.sql` (cadastro de clientes e aniversários)
   - `supabase/migrations/0004_protecao.sql` (limite de pedidos e conferência de segurança)
   - `supabase/seed.sql` (cardápio de demonstração, opcional)

### 2. Criar o administrador

1. Em **Authentication > Users**, crie o usuário com e-mail e senha.
2. No **SQL Editor**, troque o e-mail e o nome e rode:

```sql
insert into public.admin_users (user_id, name)
select id, 'Nome da pessoa' from auth.users where email = 'email@da-loja.com';
```

3. Em **Authentication > Sign In / Providers**, desligue a criação de contas por visitantes. Mesmo ligada, uma conta comum não entra no painel, mas não há motivo para deixar aberta.

Para tirar o acesso de alguém: `update public.admin_users set active = false where user_id = '…';`

### 3. Ligar o site ao banco

Copie `.env.example` para `.env` e preencha com a URL e a chave **pública** do projeto (publishable ou anon). Nunca use a `service_role` no site.

### 4. Publicar (Vercel)

1. Suba o projeto para um repositório no GitHub e importe na Vercel.
2. Em **Environment Variables**, cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Publique. O `vercel.json` já traz as rotas e os cabeçalhos de segurança.
4. Se usar outro domínio, troque o endereço de `og:image` no `index.html` para a foto continuar aparecendo ao compartilhar o link.

### 5. Ajustar para a loja

| O que | Onde |
| --- | --- |
| Número do WhatsApp, horário, taxa de entrega, pedido mínimo, abrir e fechar a loja | Painel > Ajustes |
| Produtos, preços, fotos, destaques, indisponíveis | Painel > Produtos |
| Categorias e ordem | Painel > Categorias |
| Adicionais | Painel > Adicionais |
| Logo oficial | `public/images/logo.png` e `logo-pequena.png` |
| Endereço e textos do topo | `src/config/brand.ts` |
| Cores | Início de `src/styles.css` |

A faixa "Versão de apresentação" fica ligada até você desligar em **Ajustes**. Desligue só depois de cadastrar o cardápio real.

## Como o pedido funciona

1. O navegador envia só os produtos escolhidos e as quantidades.
2. A função `create_order`, no banco, confere disponibilidade e calcula preço, taxa e total. Ninguém consegue mudar o valor pelo navegador.
3. O pedido aparece no painel e o WhatsApp abre com a mensagem pronta. O cliente toca em enviar.

## Segurança

- Visitante só lê o cardápio. Não lê pedidos nem clientes e não altera nada.
- Só quem está em `admin_users` cadastra, edita, exclui e vê pedidos. Nem o administrador altera o valor de um pedido já feito.
- Tocar duas vezes em enviar não gera dois pedidos.
- Máximo de 5 pedidos em 10 minutos por telefone.

## Organização

```
src/
  config/       marca e chaves
  data/         cardápio de demonstração (fonte única)
  types/        formatos dos dados
  services/     conversa com os dados: supabase.ts (real) e demo.ts (demonstração)
  store/        sacola, dados do cliente e avisos
  hooks/        cardápio carregado e janelas ligadas ao botão voltar
  lib/          dinheiro, telefone, WhatsApp, fotos, contraste
  components/   ui (base), layout, menu, order
  pages/        telas do cliente e pages/admin
supabase/       tabelas, segurança e dados de demonstração
tests/          regras do carrinho, mensagem e segurança do banco
```

## Comandos

| Comando | Faz |
| --- | --- |
| `npm run dev` | abre o site para desenvolvimento |
| `npm test` | roda os testes (o banco é testado em memória, sem instalar nada) |
| `npm run build` | gera a versão de produção em `dist` |
| `npm run build:demo` | gera a demonstração em `dist-demo` |
| `npm run seed:gerar` | recria `supabase/seed.sql` a partir de `src/data/cardapio.json` |

Desenvolvido por ForYou.
