import { cn } from '@/lib/utils'

interface TestimonialBlockProps {
  quote: string
  role: string
  company: string
  revenueRange?: string
  className?: string
}

export function TestimonialBlock({ quote, role, company, revenueRange, className }: TestimonialBlockProps) {
  return (
    <figure className={cn('relative px-4', className)}>
      {/* Oversized decorative quote mark */}
      <span
        className="absolute -top-6 -left-2 text-amber font-serif select-none pointer-events-none"
        style={{ fontSize: '120px', lineHeight: 1, opacity: 0.25 }}
        aria-hidden="true"
      >
        "
      </span>

      <blockquote className="relative z-10">
        <p className="text-2xl md:text-3xl font-semibold text-white italic leading-snug">{quote}</p>
      </blockquote>

      <figcaption className="mt-6">
        <p className="text-sm text-amber font-semibold">
          {role}, {company}
          {revenueRange && <span className="text-muted font-normal ml-1">· {revenueRange}</span>}
        </p>
      </figcaption>
    </figure>
  )
}
