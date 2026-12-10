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
