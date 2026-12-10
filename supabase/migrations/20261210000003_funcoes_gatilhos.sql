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
