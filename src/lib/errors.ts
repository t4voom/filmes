/** Converte qualquer erro numa mensagem amigável em português. */
export class AppError extends Error {
  constructor(
    message: string,
    public kind: 'offline' | 'tmdb' | 'auth' | 'invite' | 'generic' = 'generic',
  ) {
    super(message)
  }
}

const known: Record<string, { msg: string; kind: AppError['kind'] }> = {
  convite_invalido: { msg: 'Esse código de convite não existe. Confere se digitou certinho?', kind: 'invite' },
  casal_cheio: { msg: 'Esse casal já está completo — um casal tem exatamente duas pessoas.', kind: 'invite' },
  ja_tem_casal: { msg: 'Você já faz parte de um casal. Saia dele nas Configurações para entrar em outro.', kind: 'invite' },
  sem_casal: { msg: 'Você ainda não está em um casal.', kind: 'invite' },
  so_duas_contas: { msg: 'O Pipoca é só para vocês dois — as duas contas já existem.', kind: 'auth' },
  nao_autenticado: { msg: 'Sua sessão expirou. Entre de novo.', kind: 'auth' },
}

export function isOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

export function toAppError(e: unknown): AppError {
  if (e instanceof AppError) return e
  if (isOffline()) return new AppError('Sem internet agora. Você pode ver suas listas, mas não dá para salvar mudanças.', 'offline')
  const err = e as { message?: string; code?: string; status?: number; name?: string } | null
  // objetos sem mensagem útil (ex.: um Event de imagem que falhou) não viram "[object Event]"
  const message = typeof err?.message === 'string' ? err.message : typeof e === 'string' ? e : ''
  for (const [code, v] of Object.entries(known)) {
    if (message.includes(code)) return new AppError(v.msg, v.kind)
  }
  if (err?.code === 'invalid_credentials' || /invalid login credentials/i.test(message)) {
    return new AppError('Usuário ou senha incorretos.', 'auth')
  }
  if (err?.code === 'email_not_confirmed' || /email not confirmed/i.test(message)) {
    return new AppError('Essa conta ainda não foi confirmada. No painel do Supabase, confirme o usuário em Authentication → Users.', 'auth')
  }
  if (err?.status === 429 || /rate limit|too many requests/i.test(message)) {
    return new AppError('Muitas tentativas seguidas. Espere um minutinho e tente de novo.', 'auth')
  }
  if (err?.status === 401 || /jwt|token.*expired|refresh token|not authenticated/i.test(message) || err?.code === 'PGRST301') {
    return new AppError('Sua sessão expirou. Entre de novo.', 'auth')
  }
  if (/Failed to fetch|NetworkError|Load failed|network/i.test(message)) {
    return new AppError('Não conseguimos conectar. Verifique sua internet.', 'offline')
  }
  if (err?.code === '23505') return new AppError('Isso já está na lista.', 'generic')
  return new AppError(message || 'Algo deu errado. Tenta de novo?', 'generic')
}

export function errorMessage(e: unknown) {
  return toAppError(e).message
}
