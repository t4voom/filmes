# Verificação das políticas de segurança (RLS)

## Automática (recomendado)

```bash
npm test
```

O arquivo `rls.test.ts` sobe um Postgres em memória (PGlite), aplica um "shim" que imita o Supabase
(`supabase-shim.sql`: papéis `anon`/`authenticated`, `auth.users`, `auth.uid()`) e todas as migrations.
Depois simula 5 pessoas (Ana + Bia num casal, Caio + Duda em outro, Eva sozinha) e confere que:

- cada um vê só o próprio perfil e o do par;
- ninguém lê ou altera listas, notas, histórico, séries, match ou feed de outro casal;
- o par vê (somente leitura) as listas pessoais do outro, mas edita as do casal;
- o casal tem no máximo 2 pessoas, convites inválidos dão erro claro;
- autoria (`added_by`) não pode ser forjada; ninguém escreve direto no feed ou nos matches;
- `tmdb_cache` é inacessível para o app; anônimos não veem nada.

## Manual (no projeto real do Supabase)

1. Em **Authentication → Users**, crie três contas de teste (A, B e C) com **Auto Confirm User**.
2. A cria um casal no app e B entra com o código. C cria outro casal.
3. No SQL Editor do Supabase, simule a pessoa C:
   ```sql
   begin;
   set local role authenticated;
   select set_config('request.jwt.claims', json_build_object('sub', '<ID-DO-C>')::text, true);
   select count(*) from list_items;      -- deve mostrar só itens do C/casal do C
   select count(*) from ratings;         -- idem
   select * from profiles;               -- só C (e o par dele)
   rollback;
   ```
   Os IDs ficam em **Authentication → Users**.
4. Repita trocando o `sub` por A: deve ver os itens de A, de B (pessoais, só leitura) e do casal.
