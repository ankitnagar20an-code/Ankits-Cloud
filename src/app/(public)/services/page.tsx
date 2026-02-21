import type { Metadata } from 'next'
import Link from 'next/link'
import { ScrollAnimationProvider } from '@/components/ScrollAnimationProvider'
import { ProcessCard } from '@/components/ui/ProcessCard'
import { servicesContent } from '@/content/services'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Services',
  description: 'Growth systems for founders who\'ve outgrown guesswork.',
}

export default function ServicesPage() {
  const { hero, tiers, process, cta } = servicesContent

  return (
    <ScrollAnimationProvider>
      {/* Hero */}
      <section className="bg-nearBlack py-24 md:py-32">
        <div className="section-container max-w-4xl">
          <div className="amber-line" aria-hidden="true" />
          <h1 className="text-4xl md:text-6xl font-extrabold text-white mb-6">{hero.heading}</h1>
          <p className="text-lg text-muted max-w-2xl leading-relaxed">{hero.subheading}</p>
        </div>
      </section>

      {/* Tier Cards */}
      <section className="bg-charcoal py-24">
        <div className="section-container">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {tiers.map((tier, i) => (
              <div
                key={tier.id}
                className={cn(
                  'animate-on-scroll flex flex-col bg-nearBlack rounded p-8',
                  tier.cta.primary && 'ring-2 ring-amber'
                )}
                style={{ transitionDelay: `${i * 100}ms` }}
              >
                {tier.cta.primary && (
                  <span className="inline-block text-xs font-bold text-charcoal bg-amber rounded px-2 py-1 mb-4 self-start uppercase tracking-wide">
                    Start here
                  </span>
                )}
                <p className="text-xs font-semibold text-amber uppercase tracking-widest mb-2">{tier.price}</p>
                <h2 className="text-xl font-bold text-white mb-4">{tier.name}</h2>
                <p className="text-sm text-muted leading-relaxed mb-6">{tier.description}</p>
                <ul className="space-y-2 mb-8 flex-1">
                  {tier.included.map((item, j) => (
                    <li key={j} className="flex items-start gap-2 text-sm text-muted">
                      <span className="text-amber mt-0.5 flex-shrink-0">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
                <Link
                  href={tier.cta.href}
                  className={cn(
                    'block text-center py-3 px-6 rounded font-semibold text-sm transition-all duration-200',
                    tier.cta.primary
                      ? 'bg-amber text-charcoal hover:bg-amber-light hover:scale-[1.02]'
                      : 'border border-charcoal text-white hover:border-amber'
                  )}
                >
                  {tier.cta.label}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="bg-nearBlack py-24">
        <div className="section-container">
          <div className="animate-on-scroll max-w-2xl mb-16">
            <div className="amber-line" aria-hidden="true" />
            <h2 className="text-3xl md:text-4xl font-bold text-white">{process.heading}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {process.steps.map((step, i) => (
              <div
                key={step.number}
                className="animate-on-scroll"
                style={{ transitionDelay: `${i * 100}ms` }}
              >
                <ProcessCard
                  number={step.number}
                  title={step.title}
                  description={step.description}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-charcoal py-24">
        <div className="section-container animate-on-scroll max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">{cta.heading}</h2>
          <p className="text-muted mb-8">{cta.subheading}</p>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center px-10 py-4 bg-amber text-charcoal font-semibold rounded hover:bg-amber-light hover:scale-[1.02] transition-all duration-200"
          >
            {cta.label}
          </Link>
        </div>
      </section>
    </ScrollAnimationProvider>
  )
}
