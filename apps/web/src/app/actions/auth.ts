'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getPermissionsFromUser } from '@expense/shared/permissions'
import { defaultRouteFor } from '@/lib/auth/route-priority'
import { readNewPassword } from '@/lib/utils/password'

type AuthState = { error?: string; success?: boolean } | null

export async function login(_prevState: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const { data, error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) return { error: error.message }

  const requiresPasswordChange = data.user?.app_metadata?.requiresPasswordChange === true
  const perms = getPermissionsFromUser(data.user)
  redirect(requiresPasswordChange ? '/set-password' : defaultRouteFor(perms))
}

async function completePasswordChange(
  supabase: Awaited<ReturnType<typeof createClient>>,
  password: string,
): Promise<{ error: string } | null> {
  const { data, error } = await supabase.auth.updateUser({ password })
  if (error) return { error: error.message }
  if (!data.user) return { error: 'Not authenticated' }

  // app_metadata is admin-write-only. Clearing the flag from a user-context
  // client is impossible, so use the service role. Setting to null removes
  // the key under Supabase Auth's shallow-merge semantics.
  const admin = createAdminClient()
  const { error: metaErr } = await admin.auth.admin.updateUserById(data.user.id, {
    app_metadata: { requiresPasswordChange: null },
  })
  if (metaErr) return { error: metaErr.message }

  // Force the cookie's JWT to be reissued so middleware sees the cleared flag
  // on the next request — otherwise the user loops back to /set-password.
  const { error: refreshErr } = await supabase.auth.refreshSession()
  if (refreshErr) return { error: refreshErr.message }

  return null
}

export async function setPassword(_prevState: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = readNewPassword(formData)
  if ('error' in parsed) return { error: parsed.error }

  const supabase = await createClient()
  const result = await completePasswordChange(supabase, parsed.password)
  if (result) return result

  redirect('/')
}

export async function requestPasswordReset(_prevState: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const redirectTo = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback?next=/reset-password`

  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
  // Never reveal to the client whether the email exists or why a send failed —
  // that enables account enumeration and leaks internal detail. Log server-side
  // and always return the same generic success state.
  if (error) {
    console.error('[requestPasswordReset]', error)
  }

  return { success: true }
}

export async function resetPassword(_prevState: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = readNewPassword(formData)
  if ('error' in parsed) return { error: parsed.error }

  const supabase = await createClient()
  const result = await completePasswordChange(supabase, parsed.password)
  if (result) return result

  redirect('/')
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
