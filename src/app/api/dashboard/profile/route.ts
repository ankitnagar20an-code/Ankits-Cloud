import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getDataAdapter } from '@/lib/data'
import { businessProfileSchema } from '@/lib/validations/client'

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const clientId = (session.user as { id?: string }).id
  if (!clientId) {
    return NextResponse.json({ error: 'Session error' }, { status: 400 })
  }

  const body = await req.json()
  const parsed = businessProfileSchema.safeParse({ ...body, clientId })

  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid data', issues: parsed.error.flatten() }, { status: 400 })
  }

  const adapter = getDataAdapter()
  await adapter.updateBusinessProfile(clientId, parsed.data)

  return NextResponse.json({ success: true })
}
