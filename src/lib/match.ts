/** Modo Match (tipo Tinder): lógica pura, testada. */
export interface Vote {
  user_id: string
  title_id: string
  liked: boolean
}

/** Títulos que os dois curtiram, na ordem da fila. */
export function computeMatches(queue: string[], votes: Vote[], users: [string, string]): string[] {
  const liked = (u: string, t: string) => votes.some((v) => v.user_id === u && v.title_id === t && v.liked)
  return queue.filter((t) => liked(users[0], t) && liked(users[1], t))
}

/** Próximo título que a pessoa ainda não votou. */
export function nextForUser(queue: string[], votes: Vote[], userId: string): string | null {
  const voted = new Set(votes.filter((v) => v.user_id === userId).map((v) => v.title_id))
  return queue.find((t) => !voted.has(t)) ?? null
}

export function progressOf(queue: string[], votes: Vote[], userId: string) {
  const set = new Set(queue)
  const done = new Set(votes.filter((v) => v.user_id === userId && set.has(v.title_id)).map((v) => v.title_id)).size
  return { done, total: queue.length }
}

export function isComplete(queue: string[], votes: Vote[], users: string[]) {
  return users.every((u) => progressOf(queue, votes, u).done >= queue.length)
}

/** O voto que acabei de dar gera match? (o par já curtiu esse título) */
export function isNewMatch(vote: Vote, votes: Vote[]): boolean {
  return vote.liked && votes.some((v) => v.title_id === vote.title_id && v.user_id !== vote.user_id && v.liked)
}
