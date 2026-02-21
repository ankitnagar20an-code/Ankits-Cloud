'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { cn } from '@/lib/utils'

interface SidebarProps {
  user?: { name?: string | null; email?: string | null }
}

const navItems = [
  { label: 'Overview', href: '/dashboard', icon: 'grid' },
  { label: 'Metrics', href: '/dashboard/metrics', icon: 'chart' },
  { label: 'Business Profile', href: '/dashboard/business', icon: 'building' },
  { label: 'Settings', href: '/dashboard/settings', icon: 'settings' },
]

const icons: Record<string, React.ReactNode> = {
  grid: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  chart: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  building: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/></svg>,
  settings: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93l-1.41 1.41M4.93 4.93l1.41 1.41M12 2v2M12 20v2M20 12h2M2 12h2M19.07 19.07l-1.41-1.41M4.93 19.07l1.41-1.41"/></svg>,
}

export function DashboardSidebar({ user }: SidebarProps) {
  const pathname = usePathname()

  return (
    <aside className="w-64 bg-charcoal flex flex-col shrink-0 min-h-screen">
      {/* Logo */}
      <div className="px-6 py-6 border-b border-nearBlack">
        <Link href="/" className="text-lg font-bold text-white">
          Luma<span className="text-amber">.</span>
          <span className="text-xs font-normal text-muted ml-2">Portal</span>
        </Link>
      </div>

      {/* User info */}
      <div className="px-6 py-5 border-b border-nearBlack">
        <p className="text-sm font-semibold text-white">{user?.name ?? 'Client'}</p>
        <p className="text-xs text-muted mt-0.5">{user?.email}</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-4 py-6 space-y-1" aria-label="Dashboard navigation">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded text-sm transition-colors duration-150',
              pathname === item.href
                ? 'bg-nearBlack text-amber font-semibold'
                : 'text-muted hover:text-white hover:bg-nearBlack/50'
            )}
          >
            {icons[item.icon]}
            {item.label}
          </Link>
        ))}
      </nav>

      {/* Sign out */}
      <div className="px-4 py-6 border-t border-nearBlack">
        <button
          onClick={() => signOut({ callbackUrl: '/' })}
          className="flex items-center gap-3 px-3 py-2.5 w-full text-sm text-muted hover:text-error transition-colors duration-150 rounded"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          Sign out
        </button>
      </div>
    </aside>
  )
}
