import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getPermissionsFromUser } from '@expense/shared/permissions'
import { defaultRouteFor } from '@/lib/auth/route-priority'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  redirect(defaultRouteFor(getPermissionsFromUser(user)))
}
