import confetti from 'canvas-confetti'

/** Confete nas cores do casal (respeita prefers-reduced-motion). */
export function celebrate(colors: string[]) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const opts = { colors: [...colors, '#ffc940', '#ffffff'], zIndex: 70, disableForReducedMotion: true }
  confetti({ ...opts, particleCount: 90, spread: 75, origin: { x: 0.2, y: 0.7 }, angle: 60 })
  confetti({ ...opts, particleCount: 90, spread: 75, origin: { x: 0.8, y: 0.7 }, angle: 120 })
  setTimeout(() => confetti({ ...opts, particleCount: 120, spread: 120, startVelocity: 35, origin: { y: 0.4 } }), 250)
}
