# 🍿 Pipoca

**O app de filmes e séries do casal.** Listas suas e do casal, notas lado a lado, progresso de séries, sorteio com roleta, Modo Duelo, Modo Match (tipo Tinder, em tempo real), feed de atividade, estatísticas e uma Retrospectiva do ano em stories.

🔗 **Site:** https://t4voom.github.io/filmes/

Feito como PWA (instala no celular como app), em português, com visual escuro de cinema.

---

## O que tem

| | |
|---|---|
| 🔐 **Login com Google** | Perfil com nome, foto, cor e emoji |
| 💑 **Casal** | Um cria e manda o código/link, o outro entra. Exatamente 2 pessoas |
| 📚 **Listas** | Minhas e do casal: *Quero ver*, *Assistindo*, *Já vi*. Listas personalizadas com emoji e cor. Filtros, ordenação, grade ou lista, tempo real |
| ⭐ **Notas** | 0,5 a 5 estrelas, comentário, favorito ❤️. Lado a lado com média do casal e nota do TMDB. Aviso “vocês discordaram feio nesse 😅”. Histórico de “vi de novo” |
| 📺 **Séries** | Temporada/episódio, “+1 episódio”, barra de progresso, compartilhado no casal, “Continuar assistindo” |
| 🎲 **Sorteio** | De mim / do casal / tudo, filtros de tipo, tempo, humor, gênero e plataforma. Roleta de pôsteres e revelação com trailer |
| ⚔️ **Modo Duelo** | Pôsteres se enfrentam até sobrar um campeão |
| 💘 **Modo Match** | Cada um desliza no seu celular. Quando os dois curtem, aparece **MATCH!** com confete nos dois aparelhos ao mesmo tempo |
| 📰 **Feed** | O que cada um fez, com foto e “há 2h”, em tempo real |
| 📊 **Estatísticas** | Você, seu par e o casal: horas, gêneros, notas vs TMDB, por mês, top 10, quem é mais exigente, mais concordaram/discordaram |
| ✨ **Retrospectiva** | O ano em stories (casal e individual), salva como imagem e compartilha |
| ⚙️ **Configurações** | Perfil, casal (código, sair), streamings que vocês assinam, exportar CSV, sair |

Funciona offline para **ver** as listas (as mudanças precisam de internet).

---

## Primeira vez? Siga nesta ordem

1. **[SETUP-SUPABASE.md](SETUP-SUPABASE.md)**: criar o banco, rodar o SQL, ligar o login com Google.
2. **[SETUP-TMDB.md](SETUP-TMDB.md)**: pegar a chave do TMDB e publicar a função que conversa com ele.
3. **GitHub** (abaixo): colocar a URL e a anon key do Supabase e ligar o GitHub Pages.

### O que ativar no GitHub

1. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
   *(Sem isso o deploy falha no passo “deploy”, mesmo com o build passando.)*
2. **Settings → Secrets and variables → Actions → aba Variables → New repository variable**, e crie:
   - `VITE_SUPABASE_URL`: a *Project URL* do Supabase (ex.: `https://abcd1234.supabase.co`)
   - `VITE_SUPABASE_ANON_KEY`: a chave **anon public** do Supabase

   *(Também funciona como “Secrets” em vez de “Variables”. As duas são públicas por design: quem protege os dados é o RLS do banco.)*
3. Faça qualquer push na `main` (ou vá em **Actions → Deploy → Run workflow**). Em ~2 minutos o site atualiza em https://t4voom.github.io/filmes/

> ⚠️ **Nunca** coloque a chave `service_role` do Supabase nem a chave do TMDB no GitHub ou no front-end. A do TMDB fica só como *secret* da Edge Function no Supabase.

---

## Instalar no celular

**Android (Chrome)**
1. Abra https://t4voom.github.io/filmes/ e entre com o Google.
2. Toque no menu **⋮** → **Instalar app** (ou **Adicionar à tela inicial**).
3. O Pipoca aparece como app, em tela cheia, com o ícone de pipoca.

**iPhone (Safari)**
1. Abra o link **no Safari** (no Chrome do iPhone não dá para instalar).
2. Toque em **Compartilhar** (o quadrado com a setinha) → **Adicionar à Tela de Início** → **Adicionar**.
3. Abra pelo ícone. Se o login com Google abrir o Safari, conclua lá e volte para o app.

---

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install
```

Crie o arquivo `.env.local` (ele **não** vai para o GitHub) a partir do exemplo e preencha com a URL e a anon key:

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Abra http://localhost:5173/filmes/. Para o login com Google funcionar localmente, adicione `http://localhost:5173/filmes/` nas *Redirect URLs* do Supabase (está no SETUP-SUPABASE.md).

### Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | App em modo desenvolvimento |
| `npm test` | Todos os testes: sorteio, filtros, duelo, match, estatísticas, CSV, proxy do TMDB e **RLS do banco** (Postgres de verdade, rodando em WASM) |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript do app e da Edge Function |
| `npm run build` | Gera o site em `dist/` |
| `npm run build:sql` | Regenera `supabase/setup.sql` a partir das migrations |
| `npm run gen:types` | Regenera os tipos do banco a partir do seu projeto Supabase |
| `npm run shots` | Tira screenshots das telas com dados de mentira (Playwright), sem precisar de Supabase (veja abaixo) |

### Ver as telas sem Supabase (dados de mentira)

Útil para mexer no visual antes de configurar o banco:

```bash
VITE_SUPABASE_URL=https://demo.supabase.co VITE_SUPABASE_ANON_KEY=demo npm run dev
```

Em outro terminal (as imagens vão para a pasta `shots/`):

```bash
npm run shots -- http://localhost:5173/filmes/ shots / /listas /sortear /estatisticas
```

---

## Como é feito

- **Front:** Vite + React + TypeScript, Tailwind (tokens em `src/styles/tokens.ts`), Framer Motion, TanStack Query (com cache no IndexedDB para offline), Recharts, vite-plugin-pwa.
- **Back:** Supabase: Auth (Google, PKCE), Postgres com **RLS em todas as tabelas**, Realtime, e a Edge Function `tmdb` (proxy com cache; a chave fica só lá).
- **Rotas:** `HashRouter` (`#/listas`, `#/titulo/movie-550`…), então o GitHub Pages não precisa de configuração de rotas. O deploy também copia `index.html` para `404.html` por garantia.

```
src/
  styles/       tokens de design + CSS global
  components/   ui (Button, Sheet, Stars…), layout, title (pôsteres, carrosséis)
  data/         acesso ao Supabase + React Query + Realtime
  features/     uma pasta por tela: home, search, title, lists, draw, match, feed, stats, wrapped, settings…
  lib/          lógica pura e testada (sorteio, duelo, match, estatísticas, CSV, filtros, séries, notas)
supabase/
  migrations/   esquema, RLS, funções e gatilhos
  functions/    Edge Function do TMDB (+ testes)
  tests/        testes de RLS (PGlite) e roteiro de verificação manual
e2e/            mocks e screenshots
```

### Segurança e privacidade

- Cada pessoa vê **só** os próprios dados e os do seu casal. Ninguém de fora vê nada: testado automaticamente em `supabase/tests/rls.test.ts`.
- O par pode **ver** suas listas pessoais e notas (para as notas lado a lado), mas não pode editá-las.
- Autoria não pode ser falsificada: gatilhos no banco preenchem “quem fez”.
- No repositório não há nenhum segredo; o `.gitignore` bloqueia `.env*`.

---

## Ideias para a v2

- 🔔 **Notificações push** quando o par começa um Match, termina uma série ou avalia algo (Web Push + Edge Function agendada).
- 📅 **“Sessão marcada”**: combinar dia e hora para assistir e receber lembrete.
- 🎟️ **Cinema**: lançamentos nos cinemas da cidade e lista “ver no cinema”.
- 🧠 **Recomendações melhores**: usar as notas dos dois (e não só as do TMDB) para sugerir títulos com chance alta de match.
- 🍿 **Modo festa**: Match com amigos (3+ pessoas), com sessões temporárias por link.
- 📥 **Importar do Letterboxd / IMDb / TV Time** via CSV.
- 🏆 **Conquistas**: “maratonou 3 temporadas num fim de semana”, “10 filmes de terror em outubro”…
- 📺 **Episódios com data**: registrar quando viu cada episódio e mostrar no feed/retrospectiva.
- 🖥️ **Modo TV**: tela grande para o sorteio na TV da sala (Chromecast / navegador da TV).
- 🌐 **Outros idiomas** e região configurável (hoje é pt-BR / Brasil).

---

Dados de filmes e séries fornecidos pelo [TMDB](https://www.themoviedb.org/). Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB. Disponibilidade em streamings: JustWatch via TMDB.
