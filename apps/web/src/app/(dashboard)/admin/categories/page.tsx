import { getCategories } from '@/app/actions/categories'
import { CategoriesManager } from '@/components/admin/category-form'
import { AdminPageHeader, AdminTabNav } from '@/components/admin/admin-shell'

export default async function CategoriesPage() {
  const { data } = await getCategories()

  return (
    <div className="bg-page">
      <div className="px-4 pt-7 md:px-10">
        <AdminPageHeader
          title="Categories"
          subtitle="Manage the expense categories submitters can pick from."
        />
        <AdminTabNav />
      </div>
      <div className="px-4 pb-7 md:px-10">
        <CategoriesManager categories={data ?? []} />
      </div>
    </div>
  )
}
