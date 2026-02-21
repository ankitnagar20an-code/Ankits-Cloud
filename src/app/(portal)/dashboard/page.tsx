import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getDataAdapter } from '@/lib/data'
import { StatsCard } from '@/components/ui/StatsCard'
import { formatDate } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  const clientId = (session?.user as { id?: string })?.id ?? ''

  const adapter = getDataAdapter()
  const [metrics, profile] = await Promise.all([
    adapter.getMetrics(clientId),
    adapter.getBusinessProfile(clientId),
  ])

  const latest = metrics?.dataPoints.at(-1)
  const prev = metrics?.dataPoints.at(-2)

  const planLabels: Record<string, string> = {
    'diagnosis': 'Growth Diagnosis',
    'systems-build': 'Systems Build',
    'ongoing-partner': 'Ongoing Partner',
  }
  const plan = (session?.user as { plan?: string })?.plan ?? ''

  return (
    <div>
      <div className="mb-8">
        <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-1">Welcome back</p>
        <h1 className="text-2xl font-bold text-white">{session?.user?.name}</h1>
        <span className="inline-block mt-2 text-xs font-semibold bg-amber/10 text-amber border border-amber/30 rounded px-2 py-1">
          {planLabels[plan] ?? plan}
        </span>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        <StatsCard
          label="Leads (this week)"
          value={latest?.leads ?? '—'}
          delta={prev && latest ? `${latest.leads - prev.leads} vs last week` : undefined}
          positive={latest && prev ? latest.leads >= prev.leads : undefined}
        />
        <StatsCard
          label="Qualified"
          value={latest?.qualified ?? '—'}
          delta={prev && latest ? `${latest.qualified - prev.qualified} vs last week` : undefined}
          positive={latest && prev ? latest.qualified >= prev.qualified : undefined}
        />
        <StatsCard
          label="In Pipeline"
          value={latest?.pipeline ?? '—'}
          delta={prev && latest ? `${latest.pipeline - prev.pipeline} vs last week` : undefined}
          positive={latest && prev ? latest.pipeline >= prev.pipeline : undefined}
        />
        <StatsCard
          label="Closed"
          value={latest?.closed ?? '—'}
          delta={prev && latest ? `${latest.closed - prev.closed} vs last week` : undefined}
          positive={latest && prev ? latest.closed >= prev.closed : undefined}
        />
      </div>

      {/* Profile summary */}
      {profile && (
        <div className="bg-charcoal rounded p-6 max-w-lg">
          <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-4">Business Snapshot</p>
          <dl className="space-y-3">
            {[
              { label: 'Company', value: profile.companyName },
              { label: 'Industry', value: profile.industry },
              { label: 'Team size', value: profile.teamSize },
              { label: 'Current revenue', value: profile.currentRevenue },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between gap-4 text-sm">
                <dt className="text-muted">{label}</dt>
                <dd className="text-white font-medium text-right">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 pt-4 border-t border-nearBlack text-xs text-muted">
            Updated {profile.updatedAt ? formatDate(profile.updatedAt) : '—'}
          </p>
        </div>
      )}
    </div>
  )
}
