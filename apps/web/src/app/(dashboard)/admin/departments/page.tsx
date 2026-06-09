import { getDepartments } from '@/app/actions/departments'
import { DepartmentsManager } from '@/components/admin/department-form'
import { AdminPageHeader, AdminTabNav } from '@/components/admin/admin-shell'

export default async function DepartmentsPage() {
  const { data } = await getDepartments()

  return (
    <div className="bg-page">
      <div className="px-4 pt-7 md:px-10">
        <AdminPageHeader
          title="Departments"
          subtitle="Organise users into departments for routing and visibility."
        />
        <AdminTabNav />
      </div>
      <div className="px-4 pb-7 md:px-10">
        <DepartmentsManager departments={data ?? []} />
      </div>
    </div>
  )
}
