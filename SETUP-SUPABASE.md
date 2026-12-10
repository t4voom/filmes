# Configurando o Supabase (guia para iniciantes) 🍿

O Supabase é o "back-end" do Pipoca: guarda as contas, listas, notas e faz as atualizações em tempo
real. Tudo cabe no **plano grátis**. Separe uns 30 minutos. Você vai precisar de:

- os e-mails de vocês dois (para criar as contas);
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

## 3. Criar as duas contas (login com e-mail e senha)

O Pipoca é só de vocês dois, então o login é por e-mail e senha, com as contas criadas por você
aqui no painel. Ninguém mais consegue se cadastrar.

1. No menu da esquerda, abra **Authentication** → **Users**.
2. Clique em **Add user** → **Create new user** e preencha:
   - **Email**: o seu e-mail
   - **Password**: uma senha (mínimo 6 caracteres; anote no gerenciador de senhas do celular)
   - Deixe marcado **Auto Confirm User**
   - Clique em **Create user**.
3. Repita para a conta dela (e-mail e senha dela).

> 🔒 As senhas ficam só com vocês. Não mande senha para ninguém (nem para o Claude).

## 4. Fechar o cadastro e ajustar o endereço

1. **Authentication** → **Sign In / Providers** (em versões antigas: **Providers**):
   - **Email** deve estar **ligado** (já vem ligado).
   - Desligue **Allow new users to sign up** e clique em **Save**. Assim só as duas contas
     que você criou conseguem entrar.
2. **Authentication** → **URL Configuration**:
   - **Site URL**: `https://t4voom.github.io/filmes/`
   - Clique em **Save**.

**Trocar a senha:** dentro do app, em **Configurações → Trocar senha**.

**Esqueceu a senha?** No **SQL Editor**, rode (trocando o e-mail e a senha nova):

```sql
update auth.users
set encrypted_password = extensions.crypt('SENHA-NOVA', extensions.gen_salt('bf'))
where email = 'email.da.pessoa@exemplo.com';
```

Deve aparecer **Success. 1 row affected**. Depois apague a query do editor (ela tem a senha) e,
se quiser, troque de novo pelo app.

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

Em **Edge Functions** a função `tmdb` deve aparecer como **Active**. Abra o app, entre com seu e-mail e senha e
veja se a tela inicial carrega os pôsteres "Em alta". Problemas? Veja **Edge Functions → tmdb → Logs**.

## 7. Testar tudo

1. Abra `https://t4voom.github.io/filmes/` no celular e entre com seu e-mail e senha.
2. Crie o casal (Configurações → Casal ou na tela de boas-vindas) e mande o link/código para ela.
3. Ela entra com a conta dela e usa o código. Pronto: vocês já estão pareados! 💑

## Problemas comuns

| Sintoma | O que fazer |
|---|---|
| "E-mail ou senha incorretos." | Confira o e-mail em **Authentication → Users**. Se esqueceu a senha, veja o fim do passo 4. |
| "Essa conta ainda não foi confirmada" | Faltou marcar **Auto Confirm User** (passo 3). Nos **⋯** do usuário, confirme o e-mail. |
| Site publicado diz "Supabase não configurado" | Faltam as variables do passo 5 ou não rodou o deploy de novo. |
| "Não foi possível falar com o TMDB" | Secret `TMDB_API_KEY` faltando ou função não publicada (passo 6). |
| Lista do casal não atualiza na hora | Confira em **Database → Publications → supabase_realtime** se as tabelas estão marcadas. |
