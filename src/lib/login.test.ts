import { expect, it } from 'vitest'
import { loginEmail } from './login'

it('usuário vira o e-mail interno; e-mail completo passa direto', () => {
  expect(loginEmail(' Ayne ')).toBe('ayne@pipoca.local')
  expect(loginEmail('Alguem@Gmail.com')).toBe('alguem@gmail.com')
})
