import { homeContent } from '@/content/home'

export function HowItStarts() {
  const { howItStarts } = homeContent

  return (
    <section className="bg-charcoal py-24">
      <div className="section-container">
        <div className="animate-on-scroll max-w-2xl mb-16">
          <div className="amber-line" aria-hidden="true" />
          <h2 className="text-3xl md:text-4xl font-bold text-white">{howItStarts.heading}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {howItStarts.steps.map((step, i) => (
            <div
              key={step.number}
              className="animate-on-scroll flex gap-6"
              style={{ transitionDelay: `${i * 100}ms` }}
            >
              <div className="flex-shrink-0 w-12 h-12 rounded-full border-2 border-amber flex items-center justify-center text-amber font-bold text-lg">
                {step.number}
              </div>
              <div>
                <h3 className="text-base font-bold text-white mb-2">{step.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
