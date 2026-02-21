import { cn } from '@/lib/utils'

interface ProcessCardProps {
  number: string
  title: string
  description: string
  bullets?: string[]
  className?: string
}

export function ProcessCard({ number, title, description, bullets, className }: ProcessCardProps) {
  return (
    <div
      className={cn(
        'border-l-4 border-amber bg-charcoal rounded p-8 hover:translate-y-[-2px] transition-transform duration-200',
        className
      )}
    >
      <div className="inline-flex items-center justify-center w-10 h-10 rounded bg-amber text-charcoal text-sm font-bold mb-4">
        {number}
      </div>
      <h3 className="text-xl font-bold text-white mb-3">{title}</h3>
      <p className="text-muted leading-relaxed mb-4">{description}</p>
      {bullets && bullets.length > 0 && (
        <ul className="space-y-2">
          {bullets.map((b, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-muted">
              <span className="text-amber mt-0.5 flex-shrink-0">→</span>
              {b}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
