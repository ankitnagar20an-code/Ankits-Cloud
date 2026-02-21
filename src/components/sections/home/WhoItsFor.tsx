import { homeContent } from '@/content/home'

export function WhoItsFor() {
  const { whoItsFor } = homeContent

  return (
    <section className="bg-nearBlack py-24">
      <div className="section-container">
        <div className="animate-on-scroll max-w-2xl mb-16">
          <div className="amber-line" aria-hidden="true" />
          <h2 className="text-3xl md:text-4xl font-bold text-white">{whoItsFor.heading}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Ideal */}
          <div className="animate-on-scroll bg-charcoal rounded p-8">
            <h3 className="text-base font-bold text-white mb-6 flex items-center gap-2">
              <span className="text-amber">✓</span> This is for you if...
            </h3>
            <ul className="space-y-4">
              {whoItsFor.ideal.map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-muted">
                  <span className="text-green-400 mt-0.5 flex-shrink-0">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Not ideal */}
          <div className="animate-on-scroll bg-charcoal rounded p-8" style={{ transitionDelay: '100ms' }}>
            <h3 className="text-base font-bold text-white mb-6 flex items-center gap-2">
              <span className="text-error">✕</span> This isn't for you if...
            </h3>
            <ul className="space-y-4">
              {whoItsFor.notIdeal.map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-muted">
                  <span className="text-error mt-0.5 flex-shrink-0">✕</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
