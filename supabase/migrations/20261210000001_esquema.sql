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
