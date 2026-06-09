import { getPolicyRules } from '@/app/actions/policy-rules'
import { getCategories } from '@/app/actions/categories'
import { getDepartments } from '@/app/actions/departments'
import { PolicyRulesManager } from '@/components/admin/policy-rule-form'
import { AdminPageHeader, AdminTabNav } from '@/components/admin/admin-shell'

export default async function PoliciesPage() {
  const [rulesResult, categoriesResult, departmentsResult] = await Promise.all([
    getPolicyRules(),
    getCategories(),
    getDepartments(),
  ])

  return (
    <div className="bg-page">
      <div className="px-4 pt-7 md:px-10">
        <AdminPageHeader
          title="Policies"
          subtitle="Configure expense policy enforcement rules."
        />
        <AdminTabNav />
      </div>
      <div className="px-4 pb-7 md:px-10">
        <PolicyRulesManager
          rules={rulesResult.data ?? []}
          categories={categoriesResult.data ?? []}
          departments={departmentsResult.data ?? []}
        />
      </div>
    </div>
  )
}
