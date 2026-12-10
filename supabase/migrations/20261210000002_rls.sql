-- =====================================================================
-- Pipoca — Row Level Security
-- Regra geral: cada pessoa vê/edita os próprios dados e os do seu casal;
-- vê (somente leitura) os dados pessoais do par; ninguém de fora vê nada.
-- =====================================================================

-- Funções auxiliares (security definer evitam recursão nas políticas)
create or replace function public.my_couple_id()
returns uuid language sql stable security definer set search_path = public as $$
  select couple_id from public.couple_members where user_id = auth.uid()
$$;

create or replace function public.partner_id()
returns uuid language sql stable security definer set search_path = public as $$
  select m.user_id from public.couple_members m
  where m.couple_id = public.my_couple_id() and m.user_id <> auth.uid()
$$;

-- Eu mesmo ou meu par
create or replace function public.can_see_user(target uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select target is not null and auth.uid() is not null and (
    target = auth.uid()
    or exists (
      select 1 from public.couple_members a
      join public.couple_members b on a.couple_id = b.couple_id
      where a.user_id = auth.uid() and b.user_id = target
    )
  )
$$;

-- Lista/progresso que posso EDITAR: meu ou do meu casal
create or replace function public.owns(owner_user uuid, owner_couple uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    (owner_user is not null and owner_user = auth.uid())
    or (owner_couple is not null and owner_couple = public.my_couple_id())
  )
$$;

-- Lista/progresso que posso VER: meu, do meu casal ou pessoal do meu par
create or replace function public.can_see_owner(owner_user uuid, owner_couple uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.owns(owner_user, owner_couple) or public.can_see_user(owner_user)
$$;

-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.titles enable row level security;
alter table public.tmdb_cache enable row level security;
alter table public.list_items enable row level security;
alter table public.custom_lists enable row level security;
alter table public.custom_list_items enable row level security;
alter table public.ratings enable row level security;
alter table public.watch_sessions enable row level security;
alter table public.series_progress enable row level security;
alter table public.swipe_sessions enable row level security;
alter table public.swipe_votes enable row level security;
alter table public.swipe_matches enable row level security;
alter table public.activity enable row level security;

-- Perfis
create policy "perfil: ver o meu e o do par" on public.profiles
  for select to authenticated using (public.can_see_user(id));
create policy "perfil: criar o meu" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "perfil: editar o meu" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Casal (criação/entrada/saída só pelas funções RPC)
create policy "casal: ver o meu" on public.couples
  for select to authenticated using (id = public.my_couple_id());
create policy "casal: renomear o meu" on public.couples
  for update to authenticated using (id = public.my_couple_id()) with check (id = public.my_couple_id());

create policy "membros: ver os do meu casal" on public.couple_members
  for select to authenticated using (couple_id = public.my_couple_id());

-- Títulos: dados públicos do TMDB, leitura para quem está logado
create policy "títulos: leitura" on public.titles
  for select to authenticated using (true);
-- tmdb_cache: RLS ligado e nenhuma política => só a Edge Function (service role)

-- Listas
create policy "listas: ver" on public.list_items
  for select to authenticated using (public.can_see_owner(user_id, couple_id));
create policy "listas: adicionar" on public.list_items
  for insert to authenticated with check (public.owns(user_id, couple_id));
create policy "listas: editar" on public.list_items
  for update to authenticated using (public.owns(user_id, couple_id)) with check (public.owns(user_id, couple_id));
create policy "listas: remover" on public.list_items
  for delete to authenticated using (public.owns(user_id, couple_id));

-- Listas personalizadas
create policy "listas pers.: ver" on public.custom_lists
  for select to authenticated using (public.can_see_owner(user_id, couple_id));
create policy "listas pers.: criar" on public.custom_lists
  for insert to authenticated with check (public.owns(user_id, couple_id));
create policy "listas pers.: editar" on public.custom_lists
  for update to authenticated using (public.owns(user_id, couple_id)) with check (public.owns(user_id, couple_id));
create policy "listas pers.: apagar" on public.custom_lists
  for delete to authenticated using (public.owns(user_id, couple_id));

create policy "itens pers.: ver" on public.custom_list_items
  for select to authenticated using (exists (
    select 1 from public.custom_lists l where l.id = list_id and public.can_see_owner(l.user_id, l.couple_id)));
create policy "itens pers.: adicionar" on public.custom_list_items
  for insert to authenticated with check (exists (
    select 1 from public.custom_lists l where l.id = list_id and public.owns(l.user_id, l.couple_id)));
create policy "itens pers.: remover" on public.custom_list_items
  for delete to authenticated using (exists (
    select 1 from public.custom_lists l where l.id = list_id and public.owns(l.user_id, l.couple_id)));

-- Notas
create policy "notas: ver minhas e do par" on public.ratings
  for select to authenticated using (public.can_see_user(user_id));
create policy "notas: criar as minhas" on public.ratings
  for insert to authenticated with check (user_id = auth.uid());
create policy "notas: editar as minhas" on public.ratings
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notas: apagar as minhas" on public.ratings
  for delete to authenticated using (user_id = auth.uid());

-- Histórico
create policy "histórico: ver meu e do par" on public.watch_sessions
  for select to authenticated using (public.can_see_user(user_id));
create policy "histórico: registrar o meu" on public.watch_sessions
  for insert to authenticated with check (user_id = auth.uid());
create policy "histórico: apagar o meu" on public.watch_sessions
  for delete to authenticated using (user_id = auth.uid());

-- Progresso de séries
create policy "séries: ver" on public.series_progress
  for select to authenticated using (public.can_see_owner(user_id, couple_id));
create policy "séries: criar" on public.series_progress
  for insert to authenticated with check (public.owns(user_id, couple_id));
create policy "séries: editar" on public.series_progress
  for update to authenticated using (public.owns(user_id, couple_id)) with check (public.owns(user_id, couple_id));
create policy "séries: apagar" on public.series_progress
  for delete to authenticated using (public.owns(user_id, couple_id));

-- Match
create policy "match: ver sessões do casal" on public.swipe_sessions
  for select to authenticated using (couple_id = public.my_couple_id());
create policy "match: criar sessão" on public.swipe_sessions
  for insert to authenticated with check (couple_id = public.my_couple_id() and created_by = auth.uid());
create policy "match: encerrar sessão" on public.swipe_sessions
  for update to authenticated using (couple_id = public.my_couple_id()) with check (couple_id = public.my_couple_id());

create policy "votos: ver do casal" on public.swipe_votes
  for select to authenticated using (exists (
    select 1 from public.swipe_sessions s where s.id = session_id and s.couple_id = public.my_couple_id()));
create policy "votos: votar" on public.swipe_votes
  for insert to authenticated with check (user_id = auth.uid() and exists (
    select 1 from public.swipe_sessions s
    where s.id = session_id and s.couple_id = public.my_couple_id() and s.status = 'ativa'));

create policy "matches: ver do casal" on public.swipe_matches
  for select to authenticated using (exists (
    select 1 from public.swipe_sessions s where s.id = session_id and s.couple_id = public.my_couple_id()));

-- Atividade (somente leitura; triggers escrevem)
create policy "atividade: ver do casal" on public.activity
  for select to authenticated using (
    actor_id = auth.uid() or (couple_id is not null and couple_id = public.my_couple_id()));
