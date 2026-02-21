import Link from 'next/link'
import { homeContent } from '@/content/home'

export function HomeHero() {
  const { hero } = homeContent

  return (
    <section className="relative min-h-[90vh] flex items-center bg-nearBlack overflow-hidden">
      {/* Abstract geometric SVG background */}
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-full opacity-[0.04] pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#FCA311" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
        {/* Flow lines */}
        <circle cx="20%" cy="30%" r="300" fill="none" stroke="#FCA311" strokeWidth="1" opacity="0.5" />
        <circle cx="80%" cy="70%" r="200" fill="none" stroke="#FCA311" strokeWidth="0.8" opacity="0.4" />
        <circle cx="60%" cy="20%" r="150" fill="none" stroke="#FCA311" strokeWidth="0.6" opacity="0.3" />
      </svg>

      <div className="section-container relative z-10 py-24 md:py-32">
        <div className="max-w-4xl">
          <div className="amber-line" aria-hidden="true" />
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold text-white leading-tight mb-6">
            {hero.headline}
          </h1>
          <p className="text-lg md:text-xl text-muted max-w-2xl leading-relaxed mb-10">
            {hero.subheadline}
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center px-8 py-4 bg-amber text-charcoal font-semibold text-base rounded hover:bg-amber-light hover:scale-[1.02] transition-all duration-200 min-w-[200px] justify-center"
          >
            {hero.cta}
          </Link>
        </div>
      </div>
    </section>
  )
}
