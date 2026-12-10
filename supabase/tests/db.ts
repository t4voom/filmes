import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const here = new URL('.', import.meta.url).pathname
const migrationsDir = join(here, '..', 'migrations')

/**
 * Cria um Postgres em memória com o shim do Supabase + todas as migrations.
 * Os testes de RLS precisam de mais de 2 contas, então por padrão o limite
 * de 2 contas fica desligado; `{ limiteDuasContas: true }` liga.
 */
export async function createTestDb({ limiteDuasContas = false } = {}) {
  const db = new PGlite({ extensions: { pgcrypto } })
  await db.exec(await readFile(join(here, 'supabase-shim.sql'), 'utf8'))
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort()
  for (const f of files) {
    await db.exec(await readFile(join(migrationsDir, f), 'utf8'))
  }
  if (!limiteDuasContas) await db.exec('alter table auth.users disable trigger limita_duas_contas')
  return db
}

export type Db = Awaited<ReturnType<typeof createTestDb>>

/** Executa SQL como um usuário logado (papel authenticated + auth.uid()). */
export async function asUser<T = Record<string, unknown>>(db: Db, uid: string | null, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [uid ?? ''])
    await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}`)
    const res = await tx.query<T>(sql, params)
    return res.rows
  })
}

export async function createUser(db: Db, id: string, name: string) {
  await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [
    id,
    `${name.toLowerCase()}@exemplo.com`,
    JSON.stringify({ full_name: `${name} Sobrenome`, avatar_url: `https://img/${name}.png` }),
  ])
}

export async function createTitle(db: Db, id: string, extra: Record<string, unknown> = {}) {
  const [media, tmdb] = id.split('-')
  await db.query(
    `insert into public.titles (id, tmdb_id, media_type, title, seasons, number_of_seasons) values ($1, $2, $3, $4, $5, $6)`,
    [id, Number(tmdb), media, `Título ${id}`, JSON.stringify(extra.seasons ?? []), extra.number_of_seasons ?? null],
  )
}
