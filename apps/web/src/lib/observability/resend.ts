import { Resend } from 'resend'

export async function sendEmail(params: { to: string; subject: string; html: string }): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.DIGEST_FROM_EMAIL
  if (!apiKey || !from) throw new Error('Resend not configured (RESEND_API_KEY / DIGEST_FROM_EMAIL)')
  // Instantiate per call (constructor is I/O-free): always uses the current key,
  // so a rotated RESEND_API_KEY takes effect immediately even on a warm container.
  const resend = new Resend(apiKey)
  const { error } = await resend.emails.send({ from, to: params.to, subject: params.subject, html: params.html })
  if (error) throw Object.assign(new Error(error.message), { code: error.name })
}
