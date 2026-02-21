import type { Metadata } from 'next'
import Link from 'next/link'
import { ScrollAnimationProvider } from '@/components/ScrollAnimationProvider'
import { CaseStudyCard } from '@/components/ui/CaseStudyCard'
import { caseStudiesContent } from '@/content/case-studies'

export const metadata: Metadata = {
  title: 'Case Studies',
  description: 'Real companies. Real systems. Real results.',
}

export default function CaseStudiesPage() {
  const { hero, studies, cta } = caseStudiesContent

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

      {/* Case study grid */}
      <section className="bg-charcoal py-24">
        <div className="section-container">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {studies.map((study, i) => (
              <div
                key={i}
                className="animate-on-scroll"
                style={{ transitionDelay: `${i * 100}ms` }}
              >
                <CaseStudyCard {...study} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-nearBlack py-24">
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
