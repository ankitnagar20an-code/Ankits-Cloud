import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { SettingsForm } from '@/components/portal/SettingsForm'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const session = await getServerSession(authOptions)
  const clientId = (session?.user as { id?: string })?.id ?? ''

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-sm text-muted mt-1">Manage your account and security settings.</p>
      </div>
      <div className="max-w-md">
        <SettingsForm clientId={clientId} />
      </div>
    </div>
  )
}
