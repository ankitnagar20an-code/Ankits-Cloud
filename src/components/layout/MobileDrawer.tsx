'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { navLinks } from '@/content/nav'

interface MobileDrawerProps {
  open: boolean
  onClose: () => void
  currentPath: string
}

export function MobileDrawer({ open, onClose, currentPath }: MobileDrawerProps) {
  // Lock body scroll when drawer open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [open])

  // Close on Escape
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          'fixed inset-0 z-40 bg-nearBlack/80 transition-opacity duration-300',
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={cn(
          'fixed top-0 right-0 z-50 h-full w-80 max-w-full bg-charcoal flex flex-col',
          'transition-transform duration-300',
          open ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-nearBlack">
          <Link href="/" onClick={onClose} className="text-xl font-bold text-white">
            Luma<span className="text-amber">.</span>
          </Link>
          <button
            onClick={onClose}
            aria-label="Close navigation menu"
            className="p-2 text-muted hover:text-white transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Nav links */}
        <nav className="flex-1 px-6 py-8 flex flex-col gap-2" aria-label="Mobile navigation">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={onClose}
              className={cn(
                'py-3 text-lg font-semibold border-b border-charcoal/50 transition-colors duration-200',
                currentPath === link.href ? 'text-amber' : 'text-white hover:text-amber'
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* CTA at bottom */}
        <div className="px-6 pb-8">
          <Link
            href="/contact"
            onClick={onClose}
            className="block w-full text-center bg-amber text-charcoal font-semibold py-4 rounded hover:bg-amber-light transition-colors duration-200"
          >
            Start with a Diagnosis →
          </Link>
        </div>
      </div>
    </>
  )
}
