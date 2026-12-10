import { useReducedMotion as useFmReducedMotion } from 'framer-motion'

/** true quando o sistema pede menos animação (prefers-reduced-motion). */
export function useReducedMotion() {
  return useFmReducedMotion() ?? false
}
