'use client'

import { useEffect, useRef } from 'react'

/**
 * Wraps page content and initialises IntersectionObserver
 * for all .animate-on-scroll elements inside it.
 */
export function ScrollAnimationProvider({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = ref.current
    if (!container) return

    const targets = container.querySelectorAll<HTMLElement>('.animate-on-scroll')
    if (!targets.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement
            const delay = el.style.transitionDelay || '0ms'
            // Apply stagger via CSS transitionDelay (already set inline)
            el.classList.add('is-visible')
            observer.unobserve(el)
          }
        })
      },
      { rootMargin: '0px 0px -60px 0px', threshold: 0.1 }
    )

    targets.forEach((el) => observer.observe(el))

    return () => observer.disconnect()
  }, [])

  return <div ref={ref}>{children}</div>
}
