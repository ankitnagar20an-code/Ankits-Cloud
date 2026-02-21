import Link from 'next/link'
import { homeContent } from '@/content/home'

export function FinalCTA() {
  const { finalCta } = homeContent

  return (
    <section className="bg-charcoal py-24">
      <div className="section-container">
        <div className="animate-on-scroll max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-white mb-6">
            {finalCta.heading}
          </h2>
          <p className="text-muted text-lg leading-relaxed mb-10">{finalCta.subheading}</p>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center px-10 py-5 bg-amber text-charcoal font-semibold text-lg rounded hover:bg-amber-light hover:scale-[1.02] transition-all duration-200 min-w-[240px]"
          >
            {finalCta.cta}
          </Link>
        </div>
      </div>
    </section>
  )
}
