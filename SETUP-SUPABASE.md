# Configurando o Supabase (guia para iniciantes) 🍿

O Supabase é o "back-end" do Pipoca: guarda as contas, listas, notas e faz as atualizações em tempo
real. Tudo cabe no **plano grátis**. Separe uns 30 minutos. Você vai precisar de:

- uma conta Google (a mesma que você vai usar no app serve);
- a chave do TMDB (veja [SETUP-TMDB.md](./SETUP-TMDB.md));
- um computador com [Node.js](https://nodejs.org) instalado (só para o passo 6).

Endereços que vão aparecer no guia:

| O quê | Valor |
|---|---|
| Site publicado | `https://t4voom.github.io/filmes/` |
| Site local (desenvolvimento) | `http://localhost:5173/filmes/` |
| Seu projeto Supabase | `https://SEU-ID.supabase.co` (você descobre no passo 1) |

---

## 1. Criar o projeto

1. Acesse <https://supabase.com> e clique em **Start your project**. Entre com o GitHub ou Google.
2. Clique em **New project**.
3. Preencha:
   - **Name**: `pipoca`
   - **Database Password**: clique em *Generate a password* e **guarde essa senha** num lugar seguro
     (gerenciador de senhas). Você quase não vai usar, mas não dá pra ver depois.
   - **Region**: `South America (São Paulo)` — fica mais rápido pra vocês.
4. Clique em **Create new project** e espere uns 2 minutos.
5. Quando terminar, vá em **Project Settings** (engrenagem) → **General** e copie o **Project ID**
   (algo como `abcdefghijklmnop`). O endereço do seu projeto é `https://<Project ID>.supabase.co`.

## 2. Criar as tabelas (rodar as migrations)

Jeito mais fácil, só pelo navegador:

1. No menu da esquerda, abra **SQL Editor**.
2. Clique em **New query** (ou no `+`).
3. Abra o arquivo [`supabase/setup.sql`](./supabase/setup.sql) aqui no GitHub, clique no botão
   **Copy raw file** (ícone de copiar) e cole tudo no editor.
4. Clique em **Run** (ou `Ctrl + Enter`). Deve aparecer **Success. No rows returned**.
5. Confira em **Table Editor**: devem existir tabelas como `profiles`, `couples`, `list_items`,
   `ratings`… todas com o selo **RLS enabled**.

> ⚠️ Rode o `setup.sql` **uma vez só**. Se precisar recomeçar do zero, o mais simples é apagar o
> projeto e criar outro.

<details>
<summary>Jeito alternativo, pela linha de comando</summary>

```bash
npx supabase login
npx supabase link --project-ref SEU-ID
npx supabase db push
```
(`db push` pede a senha do banco do passo 1.)
</details>

## 3. Configurar o login com Google — parte Google Cloud

1. Acesse <https://console.cloud.google.com> e entre com sua conta Google.
2. No topo, clique no seletor de projetos → **New project** → nome `Pipoca` → **Create**. Selecione
   o projeto criado.
3. Menu ☰ → **APIs & Services** → **OAuth consent screen** (em algumas contas aparece como
   **Google Auth Platform**). Clique em **Get started** e preencha:
   - **App name**: `Pipoca`
   - **User support email**: seu e-mail
   - **Audience**: **External**
   - **Contact information**: seu e-mail
   - Aceite e clique em **Create**.
4. Ainda nessa área, vá em **Audience** (Público-alvo):
   - Enquanto o app estiver em **Testing**, só e-mails cadastrados conseguem entrar. Em
     **Test users** → **Add users**, adicione **o seu e-mail e o da sua namorada**.
   - (Opcional) Clique em **Publish app** para qualquer conta Google conseguir entrar. Como o
     Pipoca só pede nome, e-mail e foto, o Google não exige verificação.
5. Vá em **Clients** (ou **Credentials** → **Create credentials** → **OAuth client ID**):
   - **Application type**: **Web application**
   - **Name**: `Pipoca Web`
   - **Authorized JavaScript origins** → **Add URI**:
     - `https://t4voom.github.io`
     - `http://localhost:5173`
   - **Authorized redirect URIs** → **Add URI**:
     - `https://SEU-ID.supabase.co/auth/v1/callback`  ← troque `SEU-ID` pelo Project ID
   - Clique em **Create**.
6. Vai aparecer o **Client ID** e o **Client secret**. Copie os dois (dá pra ver de novo depois).

## 4. Configurar o login com Google — parte Supabase

1. No Supabase, vá em **Authentication** → **Sign In / Providers** (em versões antigas:
   **Providers**).
2. Clique em **Google**, ligue **Enable Sign in with Google** e cole:
   - **Client ID**: o do passo 3.6
   - **Client Secret**: o do passo 3.6
3. Clique em **Save**.
4. Agora vá em **Authentication** → **URL Configuration**:
   - **Site URL**: `https://t4voom.github.io/filmes/`
   - **Redirect URLs** → **Add URL**, adicione as duas:
     - `https://t4voom.github.io/filmes/**`
     - `http://localhost:5173/filmes/**`
   - Clique em **Save**.

> 💡 Se o login voltar para uma página errada ou der "redirect_uri_mismatch", quase sempre é um
> endereço digitado diferente nos passos 3.5 ou 4.4. Confira barra no final, `https` e o Project ID.

## 5. Pegar a URL e a chave pública do projeto

1. Vá em **Project Settings** → **API Keys** (ou **Data API** / **API**, dependendo da versão).
2. Copie:
   - **Project URL**: `https://SEU-ID.supabase.co`
   - A chave pública: **Publishable key** (começa com `sb_publishable_`) **ou** a **anon public**
     key na aba *Legacy API keys* (um texto longo começando com `eyJ`). Qualquer uma serve.

> ✅ Essas duas informações são **públicas por design**: elas vão no site. Quem protege os dados é o
> RLS que o `setup.sql` criou.
>
> ⛔ **Nunca** copie a `service_role` key / `Secret key` para o site, para o GitHub ou para o chat.

Coloque-as no GitHub (para o site publicado):

1. No repositório `t4voom/filmes` → **Settings** → **Secrets and variables** → **Actions**.
2. Aba **Variables** → **New repository variable**:
   - `VITE_SUPABASE_URL` = a Project URL
   - `VITE_SUPABASE_ANON_KEY` = a chave pública
3. Em **Settings** → **Pages** → **Build and deployment** → **Source**, escolha **GitHub Actions**.
4. Vá em **Actions**, abra o último "Deploy no GitHub Pages" e clique em **Re-run all jobs**.

E, se for rodar no seu computador, crie um arquivo `.env.local` (ele é ignorado pelo git):

```bash
VITE_SUPABASE_URL=https://SEU-ID.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-publica
```

## 6. Publicar a Edge Function do TMDB

A função `tmdb` é o "intermediário" que conversa com o TMDB usando a sua chave secreta.

### Pelo terminal (recomendado)

Na pasta do projeto (depois de `git clone https://github.com/t4voom/filmes` e `npm install`):

```bash
npx supabase login
```

```bash
npx supabase link --project-ref SEU-ID
```

```bash
npx supabase secrets set TMDB_API_KEY=cole-sua-chave-do-tmdb-aqui
```

```bash
npx supabase functions deploy tmdb
```

O `login` abre o navegador para autorizar. Se o `deploy` reclamar de Docker, rode
`npx supabase functions deploy tmdb --use-api`.

### Só pelo navegador (alternativa)

1. **Edge Functions** → **Secrets** → **Add new secret**: nome `TMDB_API_KEY`, valor = sua chave do
   TMDB → **Save**.
2. **Edge Functions** → **Deploy a new function** → **Via Editor**.
3. Nome da função: **`tmdb`** (exatamente assim).
4. Substitua o conteúdo de `index.ts` pelo arquivo
   [`supabase/functions/tmdb/index.ts`](./supabase/functions/tmdb/index.ts).
5. Crie um segundo arquivo chamado **`core.ts`** (botão de novo arquivo) com o conteúdo de
   [`supabase/functions/tmdb/core.ts`](./supabase/functions/tmdb/core.ts).
6. Clique em **Deploy function**.

### Conferindo

Em **Edge Functions** a função `tmdb` deve aparecer como **Active**. Abra o app, entre com o Google e
veja se a tela inicial carrega os pôsteres "Em alta". Problemas? Veja **Edge Functions → tmdb → Logs**.

## 7. Testar tudo

1. Abra `https://t4voom.github.io/filmes/` no celular e entre com o Google.
2. Crie o casal (Configurações → Casal ou na tela de boas-vindas) e mande o link/código para ela.
3. Ela entra com a conta dela e usa o código. Pronto: vocês já estão pareados! 💑

## Problemas comuns

| Sintoma | O que fazer |
|---|---|
| "Error 400: redirect_uri_mismatch" no Google | O endereço do passo 3.5 tem que ser exatamente `https://SEU-ID.supabase.co/auth/v1/callback`. |
| "Access blocked: app not verified / not a test user" | Adicione o e-mail em **Test users** (passo 3.4) ou publique o app. |
| Depois do login volta pra `localhost:3000` | Faltou o **Site URL** / **Redirect URLs** do passo 4.4. |
| Site publicado diz "Supabase não configurado" | Faltam as variables do passo 5 ou não rodou o deploy de novo. |
| "Não foi possível falar com o TMDB" | Secret `TMDB_API_KEY` faltando ou função não publicada (passo 6). |
| Lista do casal não atualiza na hora | Confira em **Database → Publications → supabase_realtime** se as tabelas estão marcadas. |
