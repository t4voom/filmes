import { Check } from 'lucide-react'
import { emojis, personColors } from '@/styles/tokens'
import { cn } from '@/lib/utils'

export function ColorPicker({ value, onChange, disabledColor }: { value: string; onChange: (c: string) => void; disabledColor?: string }) {
  return (
    <div className="grid grid-cols-8 gap-2">
      {personColors.map((c) => {
        const taken = disabledColor?.toLowerCase() === c.hex.toLowerCase()
        return (
          <button
            key={c.id}
            type="button"
            aria-label={c.label + (taken ? ' (cor do seu par)' : '')}
            aria-pressed={value.toLowerCase() === c.hex.toLowerCase()}
            onClick={() => onChange(c.hex)}
            className={cn('flex aspect-square items-center justify-center rounded-full transition-transform active:scale-90', taken && 'opacity-30')}
            style={{ background: c.hex }}
          >
            {value.toLowerCase() === c.hex.toLowerCase() && <Check size={16} strokeWidth={3} className="text-black/80" />}
          </button>
        )
      })}
    </div>
  )
}

export function EmojiPicker({ value, onChange }: { value: string; onChange: (e: string) => void }) {
  return (
    <div className="grid grid-cols-8 gap-2">
      {emojis.map((e) => (
        <button
          key={e}
          type="button"
          aria-pressed={value === e}
          onClick={() => onChange(e)}
          className={cn('flex aspect-square items-center justify-center rounded-xl text-xl transition-all active:scale-90', value === e ? 'bg-white/15 ring-2 ring-fg' : 'bg-surface-2')}
        >
          {e}
        </button>
      ))}
    </div>
  )
}

export function TextField({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-subtle">{label}</span>
      <input
        {...props}
        className={cn('h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-[15px] outline-none transition-colors placeholder:text-subtle focus:border-line-strong focus:bg-surface-3', props.className)}
      />
    </label>
  )
}
