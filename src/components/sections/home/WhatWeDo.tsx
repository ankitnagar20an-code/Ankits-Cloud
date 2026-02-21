import { ProcessCard } from '@/components/ui/ProcessCard'
import { homeContent } from '@/content/home'

export function WhatWeDo() {
  const { whatWeDo } = homeContent

  return (
    <section className="bg-nearBlack py-24">
      <div className="section-container">
        <div className="animate-on-scroll max-w-2xl mb-16">
          <div className="amber-line" aria-hidden="true" />
          <h2 className="text-3xl md:text-4xl font-bold text-white">{whatWeDo.heading}</h2>
          <p className="mt-4 text-muted leading-relaxed">{whatWeDo.subheading}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {whatWeDo.steps.map((step, i) => (
            <div
              key={step.number}
              className="animate-on-scroll"
              style={{ transitionDelay: `${i * 100}ms` }}
            >
              <ProcessCard
                number={step.number}
                title={step.title}
                description={step.description}
                bullets={step.bullets}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
