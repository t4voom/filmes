/** Domínio interno: o login é só "usuário", por baixo vira ayne@pipoca.local (nunca recebe e-mail). */
export const LOGIN_DOMAIN = 'pipoca.local'

/** " Ayne " → "ayne@pipoca.local". Um e-mail completo passa direto. */
export function loginEmail(usuario: string) {
  const u = usuario.trim().toLowerCase()
  return u.includes('@') ? u : `${u}@${LOGIN_DOMAIN}`
}
