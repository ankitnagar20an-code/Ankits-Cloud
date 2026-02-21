import { cn } from '@/lib/utils'

interface StatsCardProps {
  label: string
  value: string | number
  delta?: string
  positive?: boolean
  className?: string
}

export function StatsCard({ label, value, delta, positive, className }: StatsCardProps) {
  return (
    <div className={cn('bg-charcoal rounded p-6', className)}>
      <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">{label}</p>
      <p className="text-3xl font-bold text-white">{value}</p>
      {delta && (
        <p className={cn('text-xs mt-1 font-semibold', positive ? 'text-green-400' : 'text-error')}>
          {positive ? '↑' : '↓'} {delta}
        </p>
      )}
    </div>
  )
}
