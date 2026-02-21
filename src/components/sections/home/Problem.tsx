import { homeContent } from '@/content/home'

const icons = {
  founder: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M6 20v-2a6 6 0 0112 0v2" />
    </svg>
  ),
  channel: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8" aria-hidden="true">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  ),
  ops: (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8" aria-hidden="true">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  ),
}

export function Problem() {
  const { problem } = homeContent

  return (
    <section className="bg-charcoal py-24">
      <div className="section-container">
        <div className="animate-on-scroll max-w-2xl mb-16">
          <div className="amber-line" aria-hidden="true" />
          <h2 className="text-3xl md:text-4xl font-bold text-white">{problem.heading}</h2>
          <p className="mt-4 text-muted leading-relaxed">{problem.subheading}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {problem.items.map((item, i) => (
            <div
              key={i}
              className="animate-on-scroll p-8 bg-nearBlack rounded"
              style={{ transitionDelay: `${i * 100}ms` }}
            >
              <div className="text-amber mb-5">
                {icons[item.icon as keyof typeof icons]}
              </div>
              <h3 className="text-lg font-bold text-white mb-3">{item.title}</h3>
              <p className="text-muted text-sm leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
