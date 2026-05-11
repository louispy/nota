import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
}

const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, invalid, onFocus, inputMode, ...rest },
  ref,
) {
  const isNumeric = inputMode === 'numeric' || inputMode === 'decimal'
  return (
    <input
      ref={ref}
      inputMode={inputMode}
      className={cn(
        'h-11 w-full rounded-lg border bg-[var(--color-surface-2)] px-3 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]',
        invalid ? 'border-[var(--color-danger)]' : 'border-[var(--color-border)]',
        className,
      )}
      onFocus={(e) => {
        onFocus?.(e)
        if (isNumeric) e.currentTarget.select()
      }}
      {...rest}
    />
  )
})

export default Input
