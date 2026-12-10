import type { ReactNode } from 'react'

export function EmptyState({ emoji, title, text, action }: { emoji: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-8 py-14 text-center">
      <div className="mb-4 text-5xl">{emoji}</div>
      <h3 className="text-heading">{title}</h3>
      {text && <p className="mt-2 max-w-xs text-sm text-muted">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
