import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getDataAdapter } from '@/lib/data'
import { BusinessForm } from '@/components/portal/BusinessForm'

export const dynamic = 'force-dynamic'

export default async function BusinessPage() {
  const session = await getServerSession(authOptions)
  const clientId = (session?.user as { id?: string })?.id ?? ''

  const adapter = getDataAdapter()
  const profile = await adapter.getBusinessProfile(clientId)

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Business Profile</h1>
        <p className="text-sm text-muted mt-1">Keep your business details up to date for accurate reporting.</p>
      </div>
      <div className="max-w-2xl">
        <BusinessForm clientId={clientId} initialData={profile ?? undefined} />
      </div>
    </div>
  )
}
