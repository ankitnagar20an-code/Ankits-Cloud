import type { Metadata } from 'next'
import Link from 'next/link'
import { ScrollAnimationProvider } from '@/components/ScrollAnimationProvider'
import { aboutContent } from '@/content/about'

export const metadata: Metadata = {
  title: 'About',
  description: 'We are systems builders. Not a marketing agency.',
}

export default function AboutPage() {
  const { hero, philosophy, workingStyle, team, cta } = aboutContent

  return (
    <ScrollAnimationProvider>
      {/* Hero */}
      <section className="bg-nearBlack py-24 md:py-32">
        <div className="section-container max-w-4xl">
          <div className="amber-line" aria-hidden="true" />
          <h1 className="text-4xl md:text-6xl font-extrabold text-white mb-6">{hero.heading}</h1>
          <p className="text-lg text-muted max-w-2xl leading-relaxed mb-8">{hero.subheading}</p>
          <p className="text-xl text-amber font-semibold italic">"{hero.founderStatement}"</p>
        </div>
      </section>

      {/* Philosophy */}
      <section className="bg-charcoal py-24">
        <div className="section-container">
          <div className="animate-on-scroll max-w-2xl mb-12">
            <div className="amber-line" aria-hidden="true" />
            <h2 className="text-3xl md:text-4xl font-bold text-white">{philosophy.heading}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {philosophy.beliefs.map((b, i) => (
              <div
                key={i}
                className="animate-on-scroll bg-nearBlack rounded p-8"
                style={{ transitionDelay: `${i * 80}ms` }}
              >
                <h3 className="text-base font-bold text-white mb-3">{b.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{b.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Working Style */}
      <section className="bg-nearBlack py-24">
        <div className="section-container max-w-3xl">
          <div className="animate-on-scroll mb-12">
            <div className="amber-line" aria-hidden="true" />
            <h2 className="text-3xl md:text-4xl font-bold text-white">{workingStyle.heading}</h2>
          </div>
          <ol className="space-y-5">
            {workingStyle.principles.map((p, i) => (
              <li
                key={i}
                className="animate-on-scroll flex gap-5"
                style={{ transitionDelay: `${i * 80}ms` }}
              >
                <span className="flex-shrink-0 w-7 h-7 rounded-full border border-amber text-amber text-xs font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                <p className="text-muted leading-relaxed pt-0.5">{p}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Team */}
      <section className="bg-charcoal py-24">
        <div className="section-container">
          <div className="animate-on-scroll max-w-2xl mb-12">
            <div className="amber-line" aria-hidden="true" />
            <h2 className="text-3xl md:text-4xl font-bold text-white">{team.heading}</h2>
          </div>
          <div className="animate-on-scroll max-w-2xl bg-nearBlack rounded p-8">
            {/* Photo placeholder */}
            <div className="w-20 h-20 rounded-full bg-charcoal border-2 border-amber mb-6 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-8 h-8 text-muted" aria-hidden="true">
                <circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0112 0v2"/>
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-1">{team.founder.name}</h3>
            <p className="text-sm text-amber font-semibold mb-4">{team.founder.title}</p>
            <p className="text-muted leading-relaxed text-sm mb-6">{team.founder.bio}</p>
            <ul className="space-y-2">
              {team.founder.credentials.map((c, i) => (
                <li key={i} className="text-xs text-muted flex items-center gap-2">
                  <span className="text-amber">→</span> {c}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-nearBlack py-24">
        <div className="section-container animate-on-scroll max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">{cta.heading}</h2>
          <p className="text-muted mb-8">{cta.subheading}</p>
          <Link
            href={cta.href}
            className="inline-flex items-center justify-center px-8 py-4 bg-amber text-charcoal font-semibold rounded hover:bg-amber-light hover:scale-[1.02] transition-all duration-200"
          >
            {cta.label}
          </Link>
        </div>
      </section>
    </ScrollAnimationProvider>
  )
}
