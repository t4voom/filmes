/**
 * Design system do Pipoca — fonte única dos tokens.
 * As mesmas cores/raios/fontes estão espelhados em `src/styles/index.css` (@theme do Tailwind),
 * então nas telas use as classes do Tailwind (bg-surface, text-muted, rounded-card…)
 * e importe daqui só o que precisa em JS (gráficos, canvas, animações).
 */

export const colors = {
  bg: '#08080a', // fundo quase preto
  surface: '#111114', // cards
  surface2: '#18181c', // cards elevados / inputs
  surface3: '#222228', // hover / sheets
  border: 'rgba(255,255,255,0.08)', // bordas finas translúcidas
  borderStrong: 'rgba(255,255,255,0.14)',
  text: '#f5f5f7',
  muted: '#a1a1aa',
  subtle: '#6b6b76',
  accent: '#ff3b3b', // vermelho cinema (marca)
  accentSoft: '#ff5a4e',
  gold: '#ffc940', // estrelas / TMDB
  success: '#34d399',
  warning: '#fbbf24',
  danger: '#f43f5e',
} as const

/** Paleta de cores pessoais: cada pessoa escolhe uma e ela marca notas, feed e estatísticas. */
export const personColors = [
  { id: 'coral', hex: '#ff6b5b', label: 'Coral' },
  { id: 'rosa', hex: '#ff5fa2', label: 'Rosa' },
  { id: 'violeta', hex: '#a78bfa', label: 'Violeta' },
  { id: 'azul', hex: '#5b9dff', label: 'Azul' },
  { id: 'ciano', hex: '#2dd4bf', label: 'Ciano' },
  { id: 'lima', hex: '#a3e635', label: 'Lima' },
  { id: 'ambar', hex: '#fbbf24', label: 'Âmbar' },
  { id: 'laranja', hex: '#fb923c', label: 'Laranja' },
] as const

export const coupleColor = '#f5f5f7'

export const radii = { sm: 8, md: 12, lg: 16, card: 18, xl: 24, sheet: 28, full: 9999 } as const

/** Espaçamento na escala de 4px do Tailwind: 1=4px, 2=8px, 3=12px, 4=16px, 5=20px, 6=24px… */
export const space = { gutter: 20, section: 32 } as const

export const typography = {
  family: "'Geist Variable', 'Inter', ui-sans-serif, system-ui, sans-serif",
  display: { size: 40, weight: 800, tracking: '-0.035em' },
  title: { size: 28, weight: 750, tracking: '-0.025em' },
  heading: { size: 20, weight: 700, tracking: '-0.015em' },
  body: { size: 15, weight: 450 },
  caption: { size: 12, weight: 500 },
} as const

export const motion = {
  spring: { type: 'spring', stiffness: 380, damping: 32 } as const,
  springSoft: { type: 'spring', stiffness: 220, damping: 26 } as const,
  fast: 0.15,
  base: 0.25,
  slow: 0.45,
} as const

export const emojis = ['🍿', '🎬', '🎞️', '🍕', '🌙', '🔥', '💜', '🐱', '🐶', '🦊', '🌻', '🍓', '👽', '🎧', '☕', '🧸'] as const
