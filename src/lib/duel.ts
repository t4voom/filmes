/** Modo Duelo: a escolhida enfrenta a próxima, até sobrar uma (lógica pura, testada). */
export interface DuelState {
  champion: string | null
  challenger: string | null
  queue: string[]
  eliminated: string[]
  round: number
  totalRounds: number
  winner: string | null
}

export function startDuel(ids: string[]): DuelState {
  const unique = [...new Set(ids)]
  if (unique.length === 0) return { champion: null, challenger: null, queue: [], eliminated: [], round: 0, totalRounds: 0, winner: null }
  if (unique.length === 1) return { champion: unique[0], challenger: null, queue: [], eliminated: [], round: 0, totalRounds: 0, winner: unique[0] }
  const [champion, challenger, ...queue] = unique
  return { champion, challenger, queue, eliminated: [], round: 1, totalRounds: unique.length - 1, winner: null }
}

export function choose(state: DuelState, chosen: string): DuelState {
  if (state.winner || !state.champion || !state.challenger) return state
  if (chosen !== state.champion && chosen !== state.challenger) return state
  const loser = chosen === state.champion ? state.challenger : state.champion
  const [next, ...rest] = state.queue
  if (!next) return { ...state, champion: chosen, challenger: null, eliminated: [...state.eliminated, loser], winner: chosen }
  return { ...state, champion: chosen, challenger: next, queue: rest, eliminated: [...state.eliminated, loser], round: state.round + 1 }
}
