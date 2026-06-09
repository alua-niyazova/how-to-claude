import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getPermissionsFromUser } from '@expense/shared/permissions'
import { TopNav } from '@/components/layout/top-nav'
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav'
import { IdentifyUser } from '@/components/providers/identify-user'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('name, department:departments!users_department_id_fkey(name)')
    .eq('supabase_auth_id', user.id)
    .single()

  const userName = profile?.name ?? user.email ?? 'User'
  const deptName = (profile?.department as { name: string } | null)?.name ?? 'Unknown'
  // Read permissions server-side and pass down so nav Client Components don't
  // each spin up a browser supabase client + getUser(). Three concurrent
  // getUser() callers on one storageKey was racing the navigator.locks
  // 5s acquire timeout and triggering "Lock was stolen by another request".
  const permissions = getPermissionsFromUser(user)
  const primaryRole = permissions[0] ?? 'employee'

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-page">
      <IdentifyUser userId={user.id} primaryRole={primaryRole} department={deptName} />
      <TopNav userName={userName} permissions={permissions} />
      <main className="flex flex-1 flex-col overflow-y-auto pb-16 md:pb-0">
        <div className="mx-auto w-full max-w-[1400px] flex-1">
          {children}
        </div>
      </main>
      <MobileBottomNav permissions={permissions} />
    </div>
  )
}
