'use client'

import { useEffect, useRef } from 'react'

/**
 * Attaches IntersectionObserver to elements with .animate-on-scroll class.
 * Adds .is-visible when element enters the viewport.
 */
export function useScrollAnimation(rootMargin = '0px 0px -60px 0px') {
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
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { rootMargin, threshold: 0.1 }
    )

    targets.forEach((el) => observer.observe(el))

    return () => observer.disconnect()
  }, [rootMargin])

  return ref
}
