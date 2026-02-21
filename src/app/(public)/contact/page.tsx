import type { Metadata } from 'next'
import { ScrollAnimationProvider } from '@/components/ScrollAnimationProvider'
import { DiagnosisForm } from '@/components/sections/contact/DiagnosisForm'

export const metadata: Metadata = {
  title: 'Contact — Start with a Diagnosis',
  description: 'Fill out the Growth Diagnosis form and we\'ll review your situation within 48 hours.',
}

const whatNext = [
  {
    number: '1',
    title: 'We review your submission',
    description: 'Every submission is read personally. We respond within 48 hours — sooner if we think it\'s a strong fit.',
  },
  {
    number: '2',
    title: 'Discovery call',
    description: 'A 45-minute video call to go deeper on your situation, constraints, and what working together could look like.',
  },
  {
    number: '3',
    title: 'We tell you exactly what we think',
    description: "No vague proposals. We'll tell you our read on your situation and whether we think we can genuinely help.",
  },
]

export default function ContactPage() {
  return (
    <ScrollAnimationProvider>
      {/* Hero */}
      <section className="bg-nearBlack py-20 md:py-28">
        <div className="section-container max-w-3xl">
          <div className="amber-line" aria-hidden="true" />
          <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-5">
            Let's diagnose your growth.
          </h1>
          <p className="text-lg text-muted leading-relaxed">
            Tell us about your business and your biggest constraint. We'll take it from there.
          </p>
        </div>
      </section>

      {/* Form */}
      <section className="bg-charcoal py-16">
        <div className="section-container">
          <div className="max-w-2xl">
            <DiagnosisForm />
          </div>
        </div>
      </section>

      {/* What happens next */}
      <section className="bg-nearBlack py-24">
        <div className="section-container max-w-3xl">
          <div className="animate-on-scroll mb-12">
            <div className="amber-line" aria-hidden="true" />
            <h2 className="text-2xl font-bold text-white">What happens after you submit.</h2>
          </div>
          <div className="space-y-8">
            {whatNext.map((step, i) => (
              <div
                key={step.number}
                className="animate-on-scroll flex gap-6"
                style={{ transitionDelay: `${i * 100}ms` }}
              >
                <div className="flex-shrink-0 w-10 h-10 rounded-full border-2 border-amber text-amber font-bold flex items-center justify-center text-sm">
                  {step.number}
                </div>
                <div>
                  <h3 className="font-bold text-white mb-1">{step.title}</h3>
                  <p className="text-sm text-muted leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </ScrollAnimationProvider>
  )
}
