import Link from 'next/link'
import { TestimonialBlock } from '@/components/ui/TestimonialBlock'
import { homeContent } from '@/content/home'

export function Proof() {
  const { testimonial, miniCaseStudies } = homeContent

  return (
    <section className="bg-nearBlack py-24">
      <div className="section-container">
        <div className="animate-on-scroll max-w-2xl mb-16">
          <div className="amber-line" aria-hidden="true" />
          <h2 className="text-3xl md:text-4xl font-bold text-white">What founders say.</h2>
        </div>

        {/* Testimonial */}
        <div className="animate-on-scroll mb-20 max-w-3xl">
          <TestimonialBlock
            quote={testimonial.quote}
            role={testimonial.role}
            company={testimonial.company}
            revenueRange={testimonial.revenueRange}
          />
        </div>

        {/* Mini case study teasers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {miniCaseStudies.map((cs, i) => (
            <div
              key={i}
              className="animate-on-scroll bg-charcoal rounded p-6"
              style={{ transitionDelay: `${i * 100}ms` }}
            >
              <p className="text-xs font-semibold text-amber uppercase tracking-widest mb-1">{cs.industry}</p>
              <h3 className="text-base font-bold text-white mb-3">{cs.clientType}</h3>
              <p className="text-sm text-muted">{cs.teaser}</p>
            </div>
          ))}
        </div>

        <div className="animate-on-scroll mt-10">
          <Link
            href="/case-studies"
            className="text-amber font-semibold text-sm hover:text-amber-light transition-colors duration-200 underline"
          >
            Read all case studies →
          </Link>
        </div>
      </div>
    </section>
  )
}
