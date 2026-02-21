import { cn } from '@/lib/utils'

interface CaseStudyCardProps {
  clientType: string
  industry: string
  situation: string
  broken: string
  action: string
  result: string
  attribution?: string
  className?: string
}

export function CaseStudyCard({
  clientType,
  industry,
  situation,
  broken,
  action,
  result,
  attribution,
  className,
}: CaseStudyCardProps) {
  return (
    <div className={cn('bg-charcoal rounded p-8 space-y-6', className)}>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <span className="text-xs font-semibold text-amber uppercase tracking-widest">{industry}</span>
          <h3 className="text-lg font-bold text-white mt-1">{clientType}</h3>
        </div>
      </div>

      <div className="space-y-4">
        {[
          { label: 'Situation', content: situation },
          { label: 'What was broken', content: broken },
          { label: 'What we did', content: action },
          { label: 'Result', content: result },
        ].map(({ label, content }) => (
          <div key={label}>
            <p className="text-xs font-semibold text-amber uppercase tracking-wider mb-1">{label}</p>
            <p className="text-sm text-muted leading-relaxed">{content}</p>
          </div>
        ))}
      </div>

      {attribution && (
        <p className="text-xs text-muted border-t border-charcoal/60 pt-4">{attribution}</p>
      )}
    </div>
  )
}
