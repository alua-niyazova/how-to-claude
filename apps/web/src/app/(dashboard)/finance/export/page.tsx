import { getCategories } from '@/app/actions/categories'
import { getDepartments } from '@/app/actions/departments'
import { getFinanceClaims } from '@/app/actions/finance'
import { ExportFilters } from '@/components/finance/export-filters'
import { FinancePageHeader, FinanceTabNav } from '@/components/finance/finance-shell'

export default async function FinanceExportPage() {
  const [categoriesResult, departmentsResult, claimsResult] = await Promise.all([
    getCategories(),
    getDepartments(),
    getFinanceClaims(),
  ])

  const claims = claimsResult.data ?? []
  const now = new Date()
  const ymPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const monthLabel = now.toLocaleString('en-HK', { month: 'long', year: 'numeric' })
  const monthlyTotal = claims
    .filter((c) => c.expense_date.startsWith(ymPrefix))
    .reduce((sum, c) => sum + Number(c.amount), 0)

  return (
    <div className="bg-page">
      <div className="px-4 pt-7 md:px-10">
        <FinancePageHeader monthLabel={monthLabel} total={monthlyTotal} />
        <FinanceTabNav />
      </div>

      <div className="px-4 pb-7 md:px-10">
        <div className="mb-4">
          <h2 className="mb-1 text-[18px] font-extrabold tracking-[-0.03em] text-text-1">
            Export claims to CSV
          </h2>
          <p className="text-[13px] text-text-2">
            Download a filtered list of approved claims as CSV.
          </p>
        </div>
        <ExportFilters
          categories={categoriesResult.data ?? []}
          departments={departmentsResult.data ?? []}
        />
      </div>
    </div>
  )
}
