import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

interface MoneyInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  invalid?: boolean
  symbol?: string
}

const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(function MoneyInput(
  { className, invalid, symbol, ...rest },
  ref,
) {
  return (
    <div className="relative">
      {symbol && (
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-[var(--color-text-muted)]">
          {symbol}
        </span>
      )}
      <input
        ref={ref}
        type="text"
        inputMode="decimal"
        placeholder="0.00"
        className={cn(
          'h-11 w-full rounded-lg border bg-[var(--color-surface-2)] pr-3 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]',
          symbol ? 'pl-9' : 'pl-3',
          invalid ? 'border-[var(--color-danger)]' : 'border-[var(--color-border)]',
          className,
        )}
        {...rest}
        onFocus={(e) => {
          rest.onFocus?.(e)
          e.currentTarget.select()
        }}
      />
    </div>
  )
})

export default MoneyInput
