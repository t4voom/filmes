# Como criar a chave grátis do TMDB 🎬

O Pipoca usa o [TMDB](https://www.themoviedb.org) (The Movie Database) para buscar filmes, séries,
pôsteres, sinopses, trailers e onde assistir no Brasil. A chave é **gratuita** para uso pessoal.

> 🔒 A chave **não vai no site nem no GitHub**. Ela fica guardada como *secret* no Supabase e só a
> Edge Function `tmdb` usa. Por isso nunca cole a chave em arquivos do projeto.

## Passo a passo

1. **Crie uma conta** em <https://www.themoviedb.org/signup> e confirme o e-mail.
2. Entre na conta, clique na sua foto (canto superior direito) → **Settings** (Configurações).
3. No menu da esquerda, clique em **API**.
4. Clique em **Create** / **Request an API Key** e escolha **Developer** (desenvolvedor).
5. Aceite os termos e preencha o formulário:
   - **Type of use**: Personal (pessoal)
   - **Application name**: `Pipoca`
   - **Application URL**: `https://t4voom.github.io/filmes/`
   - **Application summary**: "App pessoal para eu e minha namorada organizarmos filmes e séries."
   - Os outros campos (endereço, telefone) são obrigatórios, preencha com seus dados.
6. Pronto! Na mesma página **API** aparecem duas coisas:
   - **API Key** (uma sequência curta de letras e números) ✅
   - **API Read Access Token** (um texto bem longo que começa com `eyJ`) ✅

   **Qualquer uma das duas funciona** no Pipoca. Copie uma delas.

## Onde colar a chave

No Supabase, como *secret* chamado **`TMDB_API_KEY`**. O passo a passo está em
[SETUP-SUPABASE.md → Passo 6](./SETUP-SUPABASE.md#6-publicar-a-edge-function-do-tmdb).

## Conferindo se funcionou

Depois de publicar a função e entrar no app, a tela inicial deve mostrar "Em alta no Brasil" com
pôsteres. Se aparecer "Não foi possível falar com o TMDB":

- confira se o secret se chama exatamente `TMDB_API_KEY` (maiúsculas, com underline);
- confira se você copiou a chave inteira, sem espaços no começo ou no fim;
- veja os logs em **Supabase → Edge Functions → tmdb → Logs**.

## Limites

O TMDB permite bastante uso (dezenas de pedidos por segundo). Mesmo assim, a função guarda as
respostas em cache (tabela `tmdb_cache`): "em alta" por 6 horas e detalhes por 3 dias, então vocês
quase nunca vão chegar perto do limite.

> Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
