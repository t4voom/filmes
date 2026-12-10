-- Permissões explícitas da API (Data API).
-- Projetos novos do Supabase podem vir com "Grant API access to new tables automatically"
-- desligado; então damos as permissões aqui. Quem decide QUAIS LINHAS cada um vê é o RLS.

grant usage on schema public to anon, authenticated, service_role;

-- usuário logado: lê e escreve (sempre filtrado pelas políticas de RLS)
grant select, insert, update, delete on all tables in schema public to authenticated;
-- títulos e feed: só leitura pelo app (escritos pela Edge Function e por gatilhos)
revoke insert, update, delete on table public.titles, public.activity from authenticated;
-- cache do TMDB: invisível para o app
revoke all on table public.tmdb_cache from anon, authenticated;
-- visitante sem login: nada
revoke all on all tables in schema public from anon;

-- Edge Function (service_role): acesso total, ignora RLS
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
