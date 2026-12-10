import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[transform,background-color,opacity] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 select-none',
  {
    variants: {
      variant: {
        primary: 'bg-fg text-bg hover:bg-white',
        accent: 'bg-accent text-white hover:bg-accent-soft shadow-[0_8px_30px_-8px_rgb(255_59_59/0.6)]',
        secondary: 'bg-surface-2 text-fg border border-line hover:bg-surface-3',
        ghost: 'text-fg hover:bg-white/5',
        glass: 'glass text-fg border border-line',
        danger: 'bg-danger/15 text-danger border border-danger/30 hover:bg-danger/25',
      },
      size: {
        sm: 'h-9 px-3.5 text-sm rounded-full',
        md: 'h-11 px-5 text-[15px] rounded-full',
        lg: 'h-14 px-7 text-base rounded-full',
        icon: 'h-10 w-10 rounded-full',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, type = 'button', ...props }, ref) => (
  <button ref={ref} type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
))
Button.displayName = 'Button'
