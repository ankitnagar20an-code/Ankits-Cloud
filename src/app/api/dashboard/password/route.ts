import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getDataAdapter } from '@/lib/data'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const bodySchema = z.object({
  clientId: z.string(),
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
})

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const sessionClientId = (session.user as { id?: string }).id
  const body = await req.json()
  const parsed = bodySchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid data' }, { status: 400 })
  }

  // Ensure user can only change their own password
  if (parsed.data.clientId !== sessionClientId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const adapter = getDataAdapter()
  const client = await adapter.getClientById(parsed.data.clientId)
  if (!client) {
    return NextResponse.json({ error: 'Client not found' }, { status: 404 })
  }

  const currentMatch = await bcrypt.compare(parsed.data.currentPassword, client.hashedPassword)
  if (!currentMatch) {
    return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 })
  }

  const hashedPassword = await bcrypt.hash(parsed.data.newPassword, 12)
  await adapter.updatePassword(parsed.data.clientId, hashedPassword)

  return NextResponse.json({ success: true })
}
