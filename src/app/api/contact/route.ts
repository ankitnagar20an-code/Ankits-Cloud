import { NextRequest, NextResponse } from 'next/server'
import { diagnosisFormSchema } from '@/lib/validations/contact'
import { getDataAdapter } from '@/lib/data'
import { sendLeadNotification } from '@/lib/email'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = diagnosisFormSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid form data', issues: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const adapter = getDataAdapter()
    const lead = await adapter.createLead(parsed.data)

    // Fire-and-forget email notification
    sendLeadNotification({
      name: parsed.data.name,
      company: parsed.data.company,
      email: parsed.data.email,
      website: parsed.data.website,
      whatYouSell: parsed.data.whatYouSell,
      revenueRange: parsed.data.revenueRange,
      mainProblem: parsed.data.mainProblem,
      primaryChannel: parsed.data.primaryChannel,
    }).catch((err) => {
      console.error('[contact] Email notification failed:', err)
    })

    return NextResponse.json({ success: true, id: lead.id }, { status: 201 })
  } catch (err) {
    console.error('[contact] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
