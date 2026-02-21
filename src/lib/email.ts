export interface LeadEmailPayload {
  name: string
  company: string
  email: string
  website?: string
  whatYouSell: string
  revenueRange: string
  mainProblem: string
  primaryChannel: string
}

/**
 * Stub email sender. Replace implementation with Postmark/Resend/SES.
 * Environment variable EMAIL_PROVIDER controls routing.
 */
export async function sendLeadNotification(lead: LeadEmailPayload): Promise<void> {
  const provider = process.env.EMAIL_PROVIDER ?? 'stub'

  if (provider === 'stub') {
    console.log('[email:stub] New lead notification:')
    console.log(`  Name:    ${lead.name} <${lead.email}>`)
    console.log(`  Company: ${lead.company} — ${lead.revenueRange}`)
    console.log(`  Problem: ${lead.mainProblem}`)
    return
  }

  // TODO: integrate real email provider
  throw new Error(`Unsupported EMAIL_PROVIDER: ${provider}`)
}
