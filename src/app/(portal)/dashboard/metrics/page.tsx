import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getDataAdapter } from '@/lib/data'
import { MetricsChart } from '@/components/portal/MetricsChart'
import { formatDate } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function MetricsPage() {
  const session = await getServerSession(authOptions)
  const clientId = (session?.user as { id?: string })?.id ?? ''

  const adapter = getDataAdapter()
  const metrics = await adapter.getMetrics(clientId)

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Metrics</h1>
        <p className="text-sm text-muted mt-1">
          Weekly pipeline and activity — last {metrics?.dataPoints.length ?? 0} data points.
        </p>
      </div>

      {metrics ? (
        <>
          <div className="bg-charcoal rounded p-6 mb-6">
            <MetricsChart data={metrics.dataPoints} />
          </div>
          <p className="text-xs text-muted">
            Last updated: {metrics.updatedAt ? formatDate(metrics.updatedAt) : '—'}
          </p>
        </>
      ) : (
        <div className="bg-charcoal rounded p-12 text-center">
          <p className="text-muted">No metrics data available yet.</p>
          <p className="text-xs text-muted mt-2">Data will appear here once your engagement begins.</p>
        </div>
      )}
    </div>
  )
}
