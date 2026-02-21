'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { navLinks } from '@/content/nav'
import { MobileDrawer } from './MobileDrawer'

export function Nav() {
  const pathname = usePathname()
  const [drawerOpen, setDrawerOpen] = useState(false)

  return (
    <>
      <header className="sticky top-0 z-30 bg-nearBlack/95 backdrop-blur border-b border-charcoal">
        <div className="section-container">
          <div className="flex items-center justify-between h-16 md:h-20">
            {/* Logo */}
            <Link href="/" className="text-xl font-bold text-white shrink-0">
              Luma<span className="text-amber">.</span>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-8" aria-label="Primary navigation">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'text-sm font-medium transition-colors duration-200 relative py-1',
                    'after:absolute after:bottom-0 after:left-0 after:h-0.5 after:bg-amber',
                    'after:transition-all after:duration-200',
                    pathname === link.href
                      ? 'text-amber after:w-full'
                      : 'text-white hover:text-amber after:w-0 hover:after:w-full'
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Desktop CTA */}
            <Link
              href="/contact"
              className="hidden md:inline-flex items-center px-5 py-2.5 bg-amber text-charcoal text-sm font-semibold rounded hover:bg-amber-light transition-colors duration-200 shrink-0"
            >
              Start with a Diagnosis →
            </Link>

            {/* Mobile hamburger */}
            <button
              className="md:hidden p-2 text-white"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        currentPath={pathname}
      />
    </>
  )
}
