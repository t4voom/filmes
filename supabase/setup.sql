-- =====================================================================
-- Pipoca — SQL completo (gerado a partir de supabase/migrations)
-- Cole TUDO no SQL Editor do Supabase e clique em "Run".
-- Rode apenas UMA vez, num projeto novo.
-- =====================================================================

-- >>> 20261210000001_esquema.sql
-- =====================================================================
-- Pipoca — esquema principal
-- =====================================================================

create type public.list_status as enum ('quero_ver', 'assistindo', 'ja_vi');
create type public.media_type as enum ('movie', 'tv');

-- Função genérica para manter updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Perfis (1 por usuário do Auth)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  avatar_url text,
  color text not null default '#ff6b5b' check (color ~ '^#[0-9a-fA-F]{6}$'),
  emoji text not null default '🍿' check (char_length(emoji) <= 16),
  providers integer[] not null default '{}', -- plataformas de streaming (ids do TMDB)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Casal (exatamente 2 pessoas, garantido por trigger)
-- ---------------------------------------------------------------------
create table public.couples (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique,
  name text check (char_length(name) <= 40),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.couple_members (
  couple_id uuid not null references public.couples (id) on delete cascade,
  user_id uuid not null unique references public.profiles (id) on delete cascade, -- 1 casal por pessoa
  joined_at timestamptz not null default now(),
  primary key (couple_id, user_id)
);

-- ---------------------------------------------------------------------
-- Títulos: cache dos dados do TMDB (escrito só pela Edge Function)
-- id = 'movie-550' ou 'tv-1396'
-- ---------------------------------------------------------------------
create table public.titles (
  id text primary key check (id ~ '^(movie|tv)-[0-9]+$'),
  tmdb_id integer not null,
  media_type public.media_type not null,
  title text not null,
  original_title text,
  overview text,
  poster_path text,
  backdrop_path text,
  genre_ids integer[] not null default '{}',
  genres text[] not null default '{}',
  runtime integer, -- minutos (série: duração média do episódio)
  number_of_seasons integer,
  number_of_episodes integer,
  seasons jsonb not null default '[]', -- [{season_number, episode_count, name}]
  vote_average numeric(3, 1),
  release_date date,
  release_year integer,
  trailer_key text, -- YouTube
  providers integer[] not null default '{}', -- onde assistir no BR (assinatura)
  providers_data jsonb not null default '[]',
  updated_at timestamptz not null default now(),
  unique (media_type, tmdb_id)
);

-- Cache bruto das respostas do TMDB (uso exclusivo da Edge Function)
create table public.tmdb_cache (
  key text primary key,
  payload jsonb not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index tmdb_cache_expires_idx on public.tmdb_cache (expires_at);

-- ---------------------------------------------------------------------
-- Listas: dono é UM usuário OU o casal
-- ---------------------------------------------------------------------
create table public.list_items (
  id uuid primary key default gen_random_uuid(),
  title_id text not null references public.titles (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete cascade,
  couple_id uuid references public.couples (id) on delete cascade,
  status public.list_status not null default 'quero_ver',
  added_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint list_items_one_owner check ((user_id is null) <> (couple_id is null)),
  constraint list_items_user_unique unique (user_id, title_id),
  constraint list_items_couple_unique unique (couple_id, title_id)
);
create index list_items_title_idx on public.list_items (title_id);
create trigger list_items_updated_at before update on public.list_items
  for each row execute function public.set_updated_at();

create table public.custom_lists (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  emoji text not null default '🎬',
  color text not null default '#ff3b3b' check (color ~ '^#[0-9a-fA-F]{6}$'),
  user_id uuid references public.profiles (id) on delete cascade,
  couple_id uuid references public.couples (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  constraint custom_lists_one_owner check ((user_id is null) <> (couple_id is null))
);

create table public.custom_list_items (
  list_id uuid not null references public.custom_lists (id) on delete cascade,
  title_id text not null references public.titles (id) on delete cascade,
  added_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (list_id, title_id)
);

-- ---------------------------------------------------------------------
-- Notas: uma por pessoa por título
-- ---------------------------------------------------------------------
create table public.ratings (
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  title_id text not null references public.titles (id) on delete cascade,
  score numeric(2, 1) check (score between 0.5 and 5 and score * 2 = floor(score * 2)),
  comment text check (char_length(comment) <= 280),
  favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, title_id)
);
create index ratings_title_idx on public.ratings (title_id);
create trigger ratings_updated_at before update on public.ratings
  for each row execute function public.set_updated_at();

-- Cada vez que alguém assistiu (histórico, inclui "vi de novo")
create table public.watch_sessions (
  id uuid primary key default gen_random_uuid(),
  title_id text not null references public.titles (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  together boolean not null default false, -- assistiu junto com o par
  watched_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index watch_sessions_user_idx on public.watch_sessions (user_id, watched_on desc);

-- Progresso de séries: individual ou do casal
create table public.series_progress (
  id uuid primary key default gen_random_uuid(),
  title_id text not null references public.titles (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete cascade,
  couple_id uuid references public.couples (id) on delete cascade,
  season integer not null default 1 check (season >= 1),
  episode integer not null default 0 check (episode >= 0), -- último episódio visto na temporada
  updated_by uuid references public.profiles (id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now(),
  constraint series_progress_one_owner check ((user_id is null) <> (couple_id is null)),
  constraint series_progress_user_unique unique (user_id, title_id),
  constraint series_progress_couple_unique unique (couple_id, title_id)
);
create trigger series_progress_updated_at before update on public.series_progress
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Modo Match (tipo Tinder)
-- ---------------------------------------------------------------------
create table public.swipe_sessions (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  status text not null default 'ativa' check (status in ('ativa', 'encerrada')),
  source text not null default 'casal',
  filters jsonb not null default '{}',
  title_ids text[] not null default '{}', -- fila (mesma ordem nos dois celulares)
  created_at timestamptz not null default now(),
  ended_at timestamptz
);

create table public.swipe_votes (
  session_id uuid not null references public.swipe_sessions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  title_id text not null references public.titles (id) on delete cascade,
  liked boolean not null,
  created_at timestamptz not null default now(),
  primary key (session_id, user_id, title_id)
);

-- Preenchida por trigger quando os dois curtem o mesmo título
create table public.swipe_matches (
  session_id uuid not null references public.swipe_sessions (id) on delete cascade,
  title_id text not null references public.titles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (session_id, title_id)
);

-- ---------------------------------------------------------------------
-- Feed de atividade do casal (escrito só por triggers)
-- ---------------------------------------------------------------------
create table public.activity (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid references public.couples (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete cascade,
  type text not null,
  title_id text references public.titles (id) on delete cascade,
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index activity_couple_idx on public.activity (couple_id, created_at desc);
create index activity_actor_idx on public.activity (actor_id, created_at desc);


-- >>> 20261210000002_rls.sql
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


-- >>> 20261210000003_funcoes_gatilhos.sql
-- =====================================================================
-- Pipoca — funções (RPC), gatilhos e tempo real
-- =====================================================================

-- ---------------------------------------------------------------------
-- Perfil criado automaticamente no primeiro login (dados do Google)
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  palette text[] := array['#ff6b5b', '#ff5fa2', '#a78bfa', '#5b9dff', '#2dd4bf', '#a3e635', '#fbbf24', '#fb923c'];
begin
  insert into public.profiles (id, display_name, avatar_url, color)
  values (
    new.id,
    left(split_part(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1), ''), ' ', 1), 40),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture'),
    palette[1 + floor(random() * array_length(palette, 1))::int]
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Autoria sempre é quem está logado (não dá pra forjar)
-- ---------------------------------------------------------------------
create or replace function public.force_added_by()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then new.added_by := auth.uid(); end if;
  return new;
end $$;
create trigger list_items_author before insert on public.list_items for each row execute function public.force_added_by();
create trigger custom_list_items_author before insert on public.custom_list_items for each row execute function public.force_added_by();

create or replace function public.force_created_by()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then new.created_by := auth.uid(); end if;
  return new;
end $$;
create trigger custom_lists_author before insert on public.custom_lists for each row execute function public.force_created_by();

create or replace function public.force_updated_by()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then new.updated_by := auth.uid(); end if;
  return new;
end $$;
create trigger series_progress_author before insert or update on public.series_progress for each row execute function public.force_updated_by();

-- ---------------------------------------------------------------------
-- Casal: no máximo 2 pessoas
-- ---------------------------------------------------------------------
create or replace function public.enforce_couple_size()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform 1 from public.couples where id = new.couple_id for update;
  if (select count(*) from public.couple_members where couple_id = new.couple_id) >= 2 then
    raise exception 'casal_cheio' using hint = 'Este casal já tem duas pessoas.';
  end if;
  return new;
end $$;
create trigger couple_members_max_two before insert on public.couple_members
  for each row execute function public.enforce_couple_size();

create or replace function public.generate_invite_code()
returns text language plpgsql as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.couples where invite_code = code);
  end loop;
  return code;
end $$;

-- Cria um casal e já entra nele. Retorna o casal (com o código de convite).
create or replace function public.create_couple(couple_name text default null)
returns public.couples language plpgsql security definer set search_path = public as $$
declare
  c public.couples;
begin
  if auth.uid() is null then raise exception 'nao_autenticado'; end if;
  if exists (select 1 from public.couple_members where user_id = auth.uid()) then
    raise exception 'ja_tem_casal' using hint = 'Você já faz parte de um casal.';
  end if;
  insert into public.couples (invite_code, name, created_by)
  values (public.generate_invite_code(), nullif(trim(couple_name), ''), auth.uid())
  returning * into c;
  insert into public.couple_members (couple_id, user_id) values (c.id, auth.uid());
  return c;
end $$;

-- Entra num casal pelo código de convite.
create or replace function public.join_couple(code text)
returns public.couples language plpgsql security definer set search_path = public as $$
declare
  c public.couples;
begin
  if auth.uid() is null then raise exception 'nao_autenticado'; end if;
  select * into c from public.couples where invite_code = upper(trim(code));
  if not found then
    raise exception 'convite_invalido' using hint = 'Código de convite não encontrado.';
  end if;
  if exists (select 1 from public.couple_members where user_id = auth.uid() and couple_id = c.id) then
    return c; -- já está nesse casal
  end if;
  if exists (select 1 from public.couple_members where user_id = auth.uid()) then
    raise exception 'ja_tem_casal' using hint = 'Saia do casal atual antes de entrar em outro.';
  end if;
  insert into public.couple_members (couple_id, user_id) values (c.id, auth.uid());
  return c;
end $$;

-- Sai do casal. Se ficar vazio, o casal (e as listas dele) é apagado.
create or replace function public.leave_couple()
returns void language plpgsql security definer set search_path = public as $$
declare
  cid uuid;
begin
  if auth.uid() is null then raise exception 'nao_autenticado'; end if;
  select couple_id into cid from public.couple_members where user_id = auth.uid();
  if cid is null then return; end if;
  delete from public.couple_members where user_id = auth.uid();
  if not exists (select 1 from public.couple_members where couple_id = cid) then
    delete from public.couples where id = cid;
  end if;
end $$;

-- Gera um novo código de convite para o meu casal
create or replace function public.regenerate_invite_code()
returns text language plpgsql security definer set search_path = public as $$
declare
  cid uuid := public.my_couple_id();
  code text;
begin
  if cid is null then raise exception 'sem_casal'; end if;
  code := public.generate_invite_code();
  update public.couples set invite_code = code where id = cid;
  return code;
end $$;

-- ---------------------------------------------------------------------
-- Match: quando os dois curtem o mesmo título na mesma sessão
-- ---------------------------------------------------------------------
create or replace function public.detect_swipe_match()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.liked and exists (
    select 1 from public.swipe_votes v
    where v.session_id = new.session_id and v.title_id = new.title_id
      and v.user_id <> new.user_id and v.liked
  ) then
    insert into public.swipe_matches (session_id, title_id) values (new.session_id, new.title_id)
    on conflict do nothing;
  end if;
  return new;
end $$;
create trigger swipe_votes_match after insert on public.swipe_votes
  for each row execute function public.detect_swipe_match();

-- ---------------------------------------------------------------------
-- Feed de atividade
-- ---------------------------------------------------------------------
create or replace function public.log_activity(actor uuid, kind text, title text, payload jsonb default '{}')
returns void language plpgsql security definer set search_path = public as $$
begin
  if actor is null then return; end if;
  insert into public.activity (couple_id, actor_id, type, title_id, data)
  values ((select couple_id from public.couple_members where user_id = actor), actor, kind, title, payload);
end $$;

create or replace function public.activity_list_items()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  actor uuid := coalesce(auth.uid(), new.added_by);
  scope text := case when new.couple_id is not null then 'casal' else 'pessoal' end;
begin
  if tg_op = 'INSERT' then
    perform public.log_activity(actor, 'added', new.title_id, jsonb_build_object('scope', scope, 'status', new.status));
  else
    if (old.couple_id is distinct from new.couple_id) then
      perform public.log_activity(actor, 'moved', new.title_id, jsonb_build_object('scope', scope));
    end if;
    if old.status is distinct from new.status and new.status = 'assistindo' then
      perform public.log_activity(actor, 'started', new.title_id, jsonb_build_object('scope', scope));
    end if;
  end if;
  return new;
end $$;
create trigger list_items_activity after insert or update on public.list_items
  for each row execute function public.activity_list_items();

create or replace function public.activity_ratings()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.score is not null and (tg_op = 'INSERT' or old.score is distinct from new.score) then
    -- evita poluir o feed quando a pessoa ajusta a nota várias vezes seguidas
    delete from public.activity
      where actor_id = new.user_id and title_id = new.title_id and type = 'rated'
        and created_at > now() - interval '15 minutes';
    perform public.log_activity(new.user_id, 'rated', new.title_id,
      jsonb_build_object('score', new.score, 'comment', new.comment));
  end if;
  if new.favorite and (tg_op = 'INSERT' or not old.favorite) then
    perform public.log_activity(new.user_id, 'favorited', new.title_id);
  end if;
  return new;
end $$;
create trigger ratings_activity after insert or update on public.ratings
  for each row execute function public.activity_ratings();

create or replace function public.activity_watch_sessions()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.log_activity(new.user_id, 'watched', new.title_id, jsonb_build_object(
    'together', new.together,
    'rewatch', exists (select 1 from public.watch_sessions w
                       where w.user_id = new.user_id and w.title_id = new.title_id and w.id <> new.id)));
  return new;
end $$;
create trigger watch_sessions_activity after insert on public.watch_sessions
  for each row execute function public.activity_watch_sessions();

create or replace function public.activity_series_progress()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  t public.titles;
  ep_count int;
  actor uuid := coalesce(auth.uid(), new.updated_by);
  scope text := case when new.couple_id is not null then 'casal' else 'pessoal' end;
begin
  select * into t from public.titles where id = new.title_id;
  select (s ->> 'episode_count')::int into ep_count
    from jsonb_array_elements(t.seasons) s where (s ->> 'season_number')::int = new.season limit 1;
  if ep_count is not null and ep_count > 0 and new.episode >= ep_count
     and (tg_op = 'INSERT' or old.season <> new.season or old.episode < ep_count) then
    if t.number_of_seasons is not null and new.season >= t.number_of_seasons then
      perform public.log_activity(actor, 'series_finished', new.title_id, jsonb_build_object('scope', scope));
    else
      perform public.log_activity(actor, 'season_finished', new.title_id,
        jsonb_build_object('season', new.season, 'scope', scope));
    end if;
  end if;
  return new;
end $$;
create trigger series_progress_activity after insert or update on public.series_progress
  for each row execute function public.activity_series_progress();

create or replace function public.activity_swipe_matches()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  s public.swipe_sessions;
begin
  select * into s from public.swipe_sessions where id = new.session_id;
  insert into public.activity (couple_id, actor_id, type, title_id, data)
  values (s.couple_id, null, 'match', new.title_id, jsonb_build_object('session_id', s.id));
  return new;
end $$;
create trigger swipe_matches_activity after insert on public.swipe_matches
  for each row execute function public.activity_swipe_matches();

create or replace function public.activity_couple_members()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.activity (couple_id, actor_id, type) values (new.couple_id, new.user_id, 'joined');
  return new;
end $$;
create trigger couple_members_activity after insert on public.couple_members
  for each row execute function public.activity_couple_members();

-- ---------------------------------------------------------------------
-- Permissões das funções
-- ---------------------------------------------------------------------
revoke all on table public.tmdb_cache from anon, authenticated;
revoke execute on function public.create_couple(text), public.join_couple(text), public.leave_couple(),
  public.regenerate_invite_code(), public.log_activity(uuid, text, text, jsonb) from public, anon;
grant execute on function public.create_couple(text), public.join_couple(text), public.leave_couple(),
  public.regenerate_invite_code() to authenticated;
revoke execute on function public.log_activity(uuid, text, text, jsonb) from authenticated;

-- ---------------------------------------------------------------------
-- Tempo real (Supabase Realtime respeita o RLS acima)
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table
      public.list_items, public.ratings, public.watch_sessions, public.series_progress, public.activity,
      public.swipe_sessions, public.swipe_votes, public.swipe_matches,
      public.custom_lists, public.custom_list_items, public.couple_members, public.profiles;
  end if;
end $$;


-- >>> 20261210000004_permissoes.sql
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


-- >>> 20261210000005_duas_contas.sql
-- =====================================================================
-- Pipoca — só duas pessoas
--  * o banco aceita no máximo 2 contas (ninguém mais consegue se cadastrar)
--  * as contas são criadas aqui no SQL Editor com usuário + senha
--  * a 2ª conta entra automaticamente no casal da 1ª (sem código)
-- =====================================================================

-- O login no app é só "usuário"; por baixo vira um e-mail interno que
-- nunca recebe mensagem: ayne → ayne@pipoca.local
create or replace function public.login_email(usuario text)
returns text language sql immutable as $$
  select lower(trim(usuario)) || '@pipoca.local'
$$;

-- ---------------------------------------------------------------------
-- No máximo 2 contas no banco inteiro
-- ---------------------------------------------------------------------
create or replace function public.limita_duas_contas()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from auth.users) >= 2 then
    raise exception 'so_duas_contas' using hint = 'O Pipoca é só para duas pessoas e as duas contas já existem.';
  end if;
  return new;
end $$;

create trigger limita_duas_contas before insert on auth.users
  for each row execute function public.limita_duas_contas();

-- ---------------------------------------------------------------------
-- Criar conta (rodar no SQL Editor):
--   select criar_conta('ayne', 'senha-dela', 'Ayne');
-- ---------------------------------------------------------------------
create or replace function public.criar_conta(usuario text, senha text, nome text default null)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare
  login text := lower(trim(usuario));
  mail text := public.login_email(usuario);
  uid uuid := gen_random_uuid();
  cid uuid;
begin
  if login !~ '^[a-z0-9._-]{2,30}$' then
    raise exception 'Usuário inválido: use de 2 a 30 letras minúsculas, números, ponto ou traço (sem espaço e sem acento).';
  end if;
  if coalesce(length(senha), 0) < 4 then
    raise exception 'A senha precisa ter pelo menos 4 caracteres.';
  end if;
  if exists (select 1 from auth.users where email = mail) then
    raise exception 'O usuário "%" já existe. Para trocar a senha use: select trocar_senha(''%'', ''nova-senha'');', login, login;
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  ) values (
    '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', mail,
    crypt(senha, gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}',
    jsonb_build_object('full_name', coalesce(nullif(trim(nome), ''), initcap(login))),
    now(), now(), '', '', '', '', '', '', '', ''
  );

  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (uid::text, uid, jsonb_build_object('sub', uid::text, 'email', mail, 'email_verified', true), 'email', now(), now(), now());

  -- casal automático: entra no casal que tem só 1 pessoa, ou cria um
  select c.id into cid from public.couples c
  where (select count(*) from public.couple_members m where m.couple_id = c.id) = 1
  order by c.created_at limit 1;
  if cid is null then
    insert into public.couples (invite_code, created_by)
    values (public.generate_invite_code(), uid) returning id into cid;
  end if;
  insert into public.couple_members (couple_id, user_id) values (cid, uid);

  return format('Pronto! Conta "%s" criada. No app, entre com o usuário %s e a senha que você escolheu.', login, login);
end $$;

-- Trocar a senha de alguém (rodar no SQL Editor):
--   select trocar_senha('ayne', 'senha-nova');
create or replace function public.trocar_senha(usuario text, senha text)
returns text language plpgsql security definer set search_path = public, extensions as $$
begin
  if coalesce(length(senha), 0) < 4 then
    raise exception 'A senha precisa ter pelo menos 4 caracteres.';
  end if;
  update auth.users set encrypted_password = crypt(senha, gen_salt('bf')), updated_at = now()
  where email = public.login_email(usuario);
  if not found then
    raise exception 'Não existe o usuário "%".', lower(trim(usuario));
  end if;
  return 'Senha trocada!';
end $$;

-- Só o dono do banco (você, no SQL Editor) pode rodar essas duas
revoke all on function public.criar_conta(text, text, text) from public, anon, authenticated;
revoke all on function public.trocar_senha(text, text) from public, anon, authenticated;
revoke all on function public.limita_duas_contas() from public, anon, authenticated;


