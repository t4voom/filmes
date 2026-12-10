import { describe, expect, it } from 'vitest'
import { toAppError } from './errors'

describe('toAppError', () => {
  it('login: senha errada, conta não confirmada e muitas tentativas', () => {
    expect(toAppError({ message: 'Invalid login credentials', code: 'invalid_credentials', status: 400 })).toMatchObject({ message: 'Usuário ou senha incorretos.', kind: 'auth' })
    expect(toAppError({ message: 'Email not confirmed', status: 400 }).message).toMatch(/não foi confirmada/)
    expect(toAppError({ message: 'Request rate limit reached', status: 429 }).message).toMatch(/Muitas tentativas/)
  })
  it('códigos do casal e objetos sem mensagem', () => {
    expect(toAppError({ message: 'convite_invalido' }).kind).toBe('invite')
    expect(toAppError(new Event('error')).message).toBe('Algo deu errado. Tenta de novo?')
  })
})
