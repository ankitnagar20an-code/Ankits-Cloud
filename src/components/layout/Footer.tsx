import Link from 'next/link'
import { navLinks } from '@/content/nav'

export function Footer() {
  return (
    <footer className="bg-nearBlack border-t border-charcoal">
      <div className="section-container py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-6">
          {/* Brand column */}
          <div>
            <Link href="/" className="text-xl font-bold text-white">
              Luma<span className="text-amber">.</span>
            </Link>
            <p className="mt-3 text-sm text-muted leading-relaxed max-w-xs">
              We build growth systems that compound — for B2B founders who've outgrown spray-and-pray.
            </p>
          </div>

          {/* Nav links column */}
          <div>
            <p className="text-xs font-semibold text-muted uppercase tracking-widest mb-4">Pages</p>
            <nav aria-label="Footer navigation" className="flex flex-col gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-sm text-muted hover:text-amber transition-colors duration-200"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Contact info column */}
          <div>
            <p className="text-xs font-semibold text-muted uppercase tracking-widest mb-4">Contact</p>
            <div className="flex flex-col gap-2 text-sm text-muted">
              <a href="mailto:hello@lumagrowthlab.com" className="hover:text-amber transition-colors duration-200">
                hello@lumagrowthlab.com
              </a>
              <p>Remote-first. India-based.</p>
              <Link
                href="/contact"
                className="mt-4 inline-flex items-center text-amber font-semibold hover:text-amber-light transition-colors duration-200 text-sm"
              >
                Start with a Diagnosis →
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-charcoal flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <p className="text-xs text-muted">
            © {new Date().getFullYear()} Luma Growth Lab. All rights reserved.
          </p>
          <Link href="/login" className="text-xs text-muted hover:text-amber transition-colors duration-200">
            Client Portal
          </Link>
        </div>
      </div>
    </footer>
  )
}
