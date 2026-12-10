/**
 * Verificação das políticas de RLS.
 * Ana + Bia formam um casal. Caio + Duda formam outro. Eva não tem casal.
 * Ninguém pode ver ou alterar dados de quem não é do próprio casal.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { asUser, createTestDb, createTitle, createUser, type Db } from './db'

const ANA = '00000000-0000-0000-0000-00000000000a'
const BIA = '00000000-0000-0000-0000-00000000000b'
const CAIO = '00000000-0000-0000-0000-00000000000c'
const DUDA = '00000000-0000-0000-0000-00000000000d'
const EVA = '00000000-0000-0000-0000-00000000000e'

let db: Db
let casal1: { id: string; invite_code: string }
let casal2: { id: string; invite_code: string }

async function expectDenied(p: Promise<unknown>) {
  await expect(p).rejects.toThrow()
}

beforeAll(async () => {
  db = await createTestDb()
  for (const [id, name] of [[ANA, 'Ana'], [BIA, 'Bia'], [CAIO, 'Caio'], [DUDA, 'Duda'], [EVA, 'Eva']]) {
    await createUser(db, id, name)
  }
  await createTitle(db, 'movie-1')
  await createTitle(db, 'movie-2')
  await createTitle(db, 'tv-10', { seasons: [{ season_number: 1, episode_count: 3 }, { season_number: 2, episode_count: 2 }], number_of_seasons: 2 })

  ;[casal1] = await asUser<{ id: string; invite_code: string }>(db, ANA, `select * from create_couple('Ana & Bia')`)
  await asUser(db, BIA, `select join_couple($1)`, [casal1.invite_code.toLowerCase()])
  ;[casal2] = await asUser<{ id: string; invite_code: string }>(db, CAIO, `select * from create_couple()`)
  await asUser(db, DUDA, `select join_couple($1)`, [casal2.invite_code])
})

describe('perfis', () => {
  it('perfil é criado no primeiro login com dados do Google', async () => {
    const rows = await asUser<{ display_name: string; avatar_url: string }>(db, ANA, `select * from profiles where id = $1`, [ANA])
    expect(rows[0].display_name).toBe('Ana')
    expect(rows[0].avatar_url).toBe('https://img/Ana.png')
  })

  it('vejo o meu perfil e o do meu par, nunca o de outras pessoas', async () => {
    const rows = await asUser<{ id: string }>(db, ANA, `select id from profiles order by id`)
    expect(rows.map((r) => r.id)).toEqual([ANA, BIA])
    const eva = await asUser<{ id: string }>(db, EVA, `select id from profiles`)
    expect(eva.map((r) => r.id)).toEqual([EVA])
  })

  it('não consigo editar o perfil do meu par', async () => {
    const rows = await asUser(db, ANA, `update profiles set display_name = 'hack' where id = $1 returning id`, [BIA])
    expect(rows).toHaveLength(0)
  })

  it('anônimo não vê nada', async () => {
    // sem login a API nem tem permissão na tabela (mais forte que "0 linhas")
    await expectDenied(asUser(db, null, `select * from profiles`))
  })
})

describe('casal', () => {
  it('um casal tem no máximo 2 pessoas', async () => {
    await expect(asUser(db, EVA, `select join_couple($1)`, [casal1.invite_code])).rejects.toThrow(/casal_cheio/)
  })

  it('convite inválido dá erro claro', async () => {
    await expect(asUser(db, EVA, `select join_couple('ZZZZZZ')`)).rejects.toThrow(/convite_invalido/)
  })

  it('quem já tem casal não pode criar outro', async () => {
    await expect(asUser(db, ANA, `select create_couple()`)).rejects.toThrow(/ja_tem_casal/)
  })

  it('só vejo o meu casal e os membros dele', async () => {
    const couples = await asUser<{ id: string }>(db, ANA, `select id from couples`)
    expect(couples.map((c) => c.id)).toEqual([casal1.id])
    const members = await asUser<{ user_id: string }>(db, CAIO, `select user_id from couple_members order by user_id`)
    expect(members.map((m) => m.user_id)).toEqual([CAIO, DUDA])
  })

  it('não dá para se inserir num casal direto na tabela', async () => {
    await expectDenied(asUser(db, EVA, `insert into couple_members (couple_id, user_id) values ($1, $2)`, [casal2.id, EVA]))
  })
})

describe('listas', () => {
  it('adiciono na minha lista e na do casal', async () => {
    await asUser(db, ANA, `insert into list_items (title_id, user_id) values ('movie-1', $1)`, [ANA])
    await asUser(db, ANA, `insert into list_items (title_id, couple_id) values ('movie-2', $1)`, [casal1.id])
    await asUser(db, CAIO, `insert into list_items (title_id, couple_id) values ('movie-1', $1)`, [casal2.id])
  })

  it('não posso adicionar na lista de outra pessoa ou de outro casal', async () => {
    await expectDenied(asUser(db, ANA, `insert into list_items (title_id, user_id) values ('movie-2', $1)`, [BIA]))
    await expectDenied(asUser(db, ANA, `insert into list_items (title_id, couple_id) values ('movie-1', $1)`, [casal2.id]))
  })

  it('meu par vê minha lista pessoal (só leitura) e a do casal', async () => {
    const rows = await asUser<{ title_id: string }>(db, BIA, `select title_id from list_items order by title_id`)
    expect(rows.map((r) => r.title_id)).toEqual(['movie-1', 'movie-2'])
    const upd = await asUser(db, BIA, `update list_items set status = 'ja_vi' where user_id = $1 returning id`, [ANA])
    expect(upd).toHaveLength(0)
    const del = await asUser(db, BIA, `delete from list_items where user_id = $1 returning id`, [ANA])
    expect(del).toHaveLength(0)
  })

  it('meu par edita a lista do casal', async () => {
    const rows = await asUser(db, BIA, `update list_items set status = 'assistindo' where couple_id = $1 returning id`, [casal1.id])
    expect(rows).toHaveLength(1)
  })

  it('outro casal não vê nada das nossas listas', async () => {
    const rows = await asUser<{ couple_id: string }>(db, CAIO, `select couple_id from list_items`)
    expect(rows.every((r) => r.couple_id === casal2.id)).toBe(true)
    const eva = await asUser(db, EVA, `select * from list_items`)
    expect(eva).toHaveLength(0)
  })

  it('posso mover da minha lista para a do casal, mas não para a de outro casal', async () => {
    const ok = await asUser(db, ANA, `update list_items set user_id = null, couple_id = $1 where user_id = $2 and title_id = 'movie-1' returning id`, [casal1.id, ANA])
    expect(ok).toHaveLength(1)
    await expectDenied(asUser(db, ANA, `update list_items set couple_id = $1 where couple_id = $2 and title_id = 'movie-1'`, [casal2.id, casal1.id]))
  })

  it('added_by não pode ser forjado', async () => {
    const [row] = await asUser<{ added_by: string }>(db, BIA, `insert into list_items (title_id, user_id, added_by) values ('movie-2', $1, $2) returning added_by`, [BIA, ANA])
    expect(row.added_by).toBe(BIA)
  })
})

describe('listas personalizadas', () => {
  it('crio lista do casal e o par adiciona itens; outros não veem', async () => {
    const [list] = await asUser<{ id: string }>(db, ANA, `insert into custom_lists (name, couple_id) values ('Natal', $1) returning id`, [casal1.id])
    await asUser(db, BIA, `insert into custom_list_items (list_id, title_id) values ($1, 'movie-1')`, [list.id])
    expect(await asUser(db, CAIO, `select * from custom_lists where id = $1`, [list.id])).toHaveLength(0)
    expect(await asUser(db, CAIO, `select * from custom_list_items where list_id = $1`, [list.id])).toHaveLength(0)
    await expectDenied(asUser(db, CAIO, `insert into custom_list_items (list_id, title_id) values ($1, 'movie-2')`, [list.id]))
  })

  it('lista pessoal: o par vê mas não adiciona', async () => {
    const [list] = await asUser<{ id: string }>(db, ANA, `insert into custom_lists (name, user_id) values ('Só minha', $1) returning id`, [ANA])
    expect(await asUser(db, BIA, `select * from custom_lists where id = $1`, [list.id])).toHaveLength(1)
    await expectDenied(asUser(db, BIA, `insert into custom_list_items (list_id, title_id) values ($1, 'movie-2')`, [list.id]))
  })
})

describe('notas e histórico', () => {
  it('cada um dá a própria nota; o par vê; outros não', async () => {
    await asUser(db, ANA, `insert into ratings (user_id, title_id, score, favorite) values ($1, 'movie-1', 4.5, true)`, [ANA])
    await asUser(db, BIA, `insert into ratings (user_id, title_id, score) values ($1, 'movie-1', 1.5)`, [BIA])
    expect(await asUser(db, BIA, `select * from ratings where title_id = 'movie-1'`)).toHaveLength(2)
    expect(await asUser(db, CAIO, `select * from ratings`)).toHaveLength(0)
    await expectDenied(asUser(db, ANA, `insert into ratings (user_id, title_id, score) values ($1, 'movie-2', 5)`, [BIA]))
  })

  it('nota precisa ser de 0,5 a 5 em passos de 0,5', async () => {
    await expectDenied(asUser(db, ANA, `insert into ratings (user_id, title_id, score) values ($1, 'movie-2', 4.3)`, [ANA]))
    await expectDenied(asUser(db, ANA, `insert into ratings (user_id, title_id, score) values ($1, 'movie-2', 0)`, [ANA]))
  })

  it('histórico: registro o meu, o par vê, outros não', async () => {
    await asUser(db, ANA, `insert into watch_sessions (title_id, user_id, together) values ('movie-1', $1, true)`, [ANA])
    await asUser(db, ANA, `insert into watch_sessions (title_id, user_id) values ('movie-1', $1)`, [ANA])
    expect(await asUser(db, BIA, `select * from watch_sessions`)).toHaveLength(2)
    expect(await asUser(db, DUDA, `select * from watch_sessions`)).toHaveLength(0)
    await expectDenied(asUser(db, BIA, `insert into watch_sessions (title_id, user_id) values ('movie-1', $1)`, [ANA]))
  })
})

describe('séries', () => {
  it('progresso do casal é compartilhado e gera atividade ao terminar a temporada', async () => {
    await asUser(db, ANA, `insert into series_progress (title_id, couple_id, season, episode) values ('tv-10', $1, 1, 2)`, [casal1.id])
    await asUser(db, BIA, `update series_progress set episode = 3 where couple_id = $1`, [casal1.id])
    const acts = await asUser<{ type: string; actor_id: string; data: { season: number } }>(db, ANA, `select * from activity where type = 'season_finished'`)
    expect(acts).toHaveLength(1)
    expect(acts[0].actor_id).toBe(BIA)
    expect(acts[0].data.season).toBe(1)
    await asUser(db, ANA, `update series_progress set season = 2, episode = 2 where couple_id = $1`, [casal1.id])
    expect(await asUser(db, BIA, `select * from activity where type = 'series_finished'`)).toHaveLength(1)
    expect(await asUser(db, CAIO, `select * from series_progress`)).toHaveLength(0)
  })
})

describe('match', () => {
  it('quando os dois curtem o mesmo título vira match; outros casais não veem', async () => {
    const [s] = await asUser<{ id: string }>(db, ANA, `insert into swipe_sessions (couple_id, created_by, title_ids) values ($1, $2, '{movie-1,movie-2}') returning id`, [casal1.id, ANA])
    await asUser(db, ANA, `insert into swipe_votes (session_id, user_id, title_id, liked) values ($1, $2, 'movie-1', true), ($1, $2, 'movie-2', true)`, [s.id, ANA])
    await asUser(db, BIA, `insert into swipe_votes (session_id, user_id, title_id, liked) values ($1, $2, 'movie-1', true), ($1, $2, 'movie-2', false)`, [s.id, BIA])
    const matches = await asUser<{ title_id: string }>(db, BIA, `select title_id from swipe_matches where session_id = $1`, [s.id])
    expect(matches.map((m) => m.title_id)).toEqual(['movie-1'])
    expect(await asUser(db, CAIO, `select * from swipe_matches`)).toHaveLength(0)
    expect(await asUser(db, CAIO, `select * from swipe_sessions`)).toHaveLength(0)
    await expectDenied(asUser(db, CAIO, `insert into swipe_votes (session_id, user_id, title_id, liked) values ($1, $2, 'movie-1', true)`, [s.id, CAIO]))
    await expectDenied(asUser(db, ANA, `insert into swipe_matches (session_id, title_id) values ($1, 'movie-2')`, [s.id]))
  })

  it('não dá para criar sessão para outro casal', async () => {
    await expectDenied(asUser(db, ANA, `insert into swipe_sessions (couple_id, created_by) values ($1, $2)`, [casal2.id, ANA]))
  })
})

describe('atividade', () => {
  it('o feed mostra ações do casal e nada de fora', async () => {
    const rows = await asUser<{ type: string; couple_id: string }>(db, BIA, `select type, couple_id from activity`)
    const types = new Set(rows.map((r) => r.type))
    for (const t of ['joined', 'added', 'rated', 'favorited', 'watched', 'match', 'moved', 'started']) expect(types).toContain(t)
    expect(rows.every((r) => r.couple_id === casal1.id)).toBe(true)
    expect(await asUser(db, EVA, `select * from activity`)).toHaveLength(0)
  })

  it('ninguém escreve no feed diretamente', async () => {
    await expectDenied(asUser(db, ANA, `insert into activity (couple_id, actor_id, type) values ($1, $2, 'fake')`, [casal1.id, ANA]))
  })
})

describe('títulos e cache', () => {
  it('títulos são públicos para quem está logado, mas não editáveis', async () => {
    expect(await asUser(db, EVA, `select * from titles`)).toHaveLength(3)
    await expectDenied(asUser(db, EVA, `insert into titles (id, tmdb_id, media_type, title) values ('movie-9', 9, 'movie', 'x')`))
    await expectDenied(asUser(db, EVA, `update titles set title = 'x' returning id`))
    await expectDenied(asUser(db, null, `select * from titles`))
  })

  it('cache do TMDB é inacessível para o app', async () => {
    await expectDenied(asUser(db, ANA, `select * from tmdb_cache`))
  })
})

describe('sair do casal', () => {
  it('quem sai perde acesso ao casal; o último a sair apaga o casal', async () => {
    await asUser(db, DUDA, `select leave_couple()`)
    expect(await asUser(db, DUDA, `select * from list_items`)).toHaveLength(0)
    expect(await asUser(db, DUDA, `select * from profiles`)).toHaveLength(1)
    await asUser(db, CAIO, `select leave_couple()`)
    const [{ n }] = await db.query<{ n: number }>(`select count(*)::int as n from couples where id = $1`, [casal2.id]).then((r) => r.rows)
    expect(n).toBe(0)
    // agora Eva pode entrar num casal novo com Duda
    const [c] = await asUser<{ invite_code: string }>(db, EVA, `select * from create_couple()`)
    await asUser(db, DUDA, `select join_couple($1)`, [c.invite_code])
  })

  it('funções do casal não funcionam sem login', async () => {
    await expectDenied(asUser(db, null, `select create_couple()`))
  })
})
