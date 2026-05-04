interface PlaceholderCardProps {
  title: string
  description: string
}

export default function PlaceholderCard({ title, description }: PlaceholderCardProps) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 text-xs text-[var(--color-text-muted)]">{description}</p>
    </div>
  )
}
