/**
 * O banco é só para duas pessoas: contas criadas no SQL Editor com
 * usuário + senha, casal automático e nenhuma 3ª conta possível.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { asUser, createTestDb, type Db } from './db'

let db: Db

beforeAll(async () => {
  db = await createTestDb({ limiteDuasContas: true })
})

const q = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows

describe('duas contas', () => {
  it('ninguém de fora consegue criar conta ou trocar senha pela API', async () => {
    await expect(asUser(db, null, `select criar_conta('intruso', '123456')`)).rejects.toThrow(/permission denied/)
    await expect(asUser(db, null, `select trocar_senha('ayne', '123456')`)).rejects.toThrow(/permission denied/)
  })

  it('cria a 1ª conta com usuário e senha (e-mail interno, já confirmada)', async () => {
    const [{ criar_conta }] = await q<{ criar_conta: string }>(`select criar_conta(' Ayne ', '1234')`)
    expect(criar_conta).toMatch(/Conta "ayne" criada/)
    const [u] = await q<{ id: string; email: string; ok: boolean; confirmed: boolean }>(
      `select id, email, encrypted_password = extensions.crypt('1234', encrypted_password) as ok, email_confirmed_at is not null as confirmed from auth.users`,
    )
    expect(u).toMatchObject({ email: 'ayne@pipoca.local', ok: true, confirmed: true })
    const [p] = await q<{ display_name: string }>(`select display_name from profiles where id = $1`, [u.id])
    expect(p.display_name).toBe('Ayne')
    expect(await q(`select * from auth.identities where user_id = $1 and provider = 'email'`, [u.id])).toHaveLength(1)
  })

  it('valida usuário, senha e repetido', async () => {
    await expect(q(`select criar_conta('com espaço', '1234')`)).rejects.toThrow(/Usuário inválido/)
    await expect(q(`select criar_conta('leo', '12')`)).rejects.toThrow(/pelo menos 4/)
    await expect(q(`select criar_conta('AYNE', '9999')`)).rejects.toThrow(/já existe/)
  })

  it('a 2ª conta entra sozinha no casal da 1ª', async () => {
    await q(`select criar_conta('leo', 'pipoca', 'Leonardo')`)
    const rows = await q<{ couple_id: string; display_name: string }>(
      `select m.couple_id, p.display_name from couple_members m join profiles p on p.id = m.user_id order by p.display_name`,
    )
    expect(rows.map((r) => r.display_name)).toEqual(['Ayne', 'Leonardo'])
    expect(rows[0].couple_id).toBe(rows[1].couple_id)
    // e um enxerga o outro como parceiro
    const [ayne] = await q<{ id: string }>(`select id from auth.users where email = 'ayne@pipoca.local'`)
    const [{ partner_id }] = await asUser<{ partner_id: string }>(db, ayne.id, `select partner_id()`)
    expect(partner_id).not.toBeNull()
  })

  it('não existe 3ª conta: nem pela função nem por cadastro direto', async () => {
    await expect(q(`select criar_conta('terceiro', '1234')`)).rejects.toThrow(/so_duas_contas/)
    await expect(q(`insert into auth.users (id, email) values (gen_random_uuid(), 'x@y.com')`)).rejects.toThrow(/so_duas_contas/)
  })

  it('troca a senha', async () => {
    await q(`select trocar_senha('leo', 'nova123')`)
    const [{ ok }] = await q<{ ok: boolean }>(
      `select encrypted_password = extensions.crypt('nova123', encrypted_password) as ok from auth.users where email = 'leo@pipoca.local'`,
    )
    expect(ok).toBe(true)
    await expect(q(`select trocar_senha('ninguem', '1234')`)).rejects.toThrow(/Não existe/)
  })
})
