import { getUsers, getAssignableRoles } from '@/app/actions/users'
import { getDepartments } from '@/app/actions/departments'
import { UsersManager } from '@/components/admin/user-form'
import { AdminPageHeader, AdminTabNav } from '@/components/admin/admin-shell'

export default async function UsersPage() {
  const [{ data: users }, { data: departments }, { data: roles }] = await Promise.all([
    getUsers(),
    getDepartments(),
    getAssignableRoles(),
  ])

  return (
    <div className="bg-page">
      <div className="px-4 pt-7 md:px-10">
        <AdminPageHeader
          title="Users"
          subtitle="Invite, edit, and manage user roles across the organisation."
        />
        <AdminTabNav />
      </div>
      <div className="px-4 pb-7 md:px-10">
        <UsersManager users={users ?? []} departments={departments ?? []} roles={roles} />
      </div>
    </div>
  )
}
