import Link from 'next/link'
import { Download } from 'lucide-react'
import { getFinanceClaims } from '@/app/actions/finance'
import { getCategories } from '@/app/actions/categories'
import { getDepartments } from '@/app/actions/departments'
import { FinanceClaimsTable } from '@/components/finance/claims-table'
import { FinancePageHeader, FinanceTabNav } from '@/components/finance/finance-shell'

export default async function FinanceClaimsPage() {
  const [claimsResult, categoriesResult, departmentsResult] = await Promise.all([
    getFinanceClaims(),
    getCategories(),
    getDepartments(),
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
        <FinancePageHeader
          monthLabel={monthLabel}
          total={monthlyTotal}
          action={
            <Link
              href="/finance/export"
              className="flex h-[38px] items-center gap-2 rounded-[9px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-4 text-[13px] font-semibold text-text-2 hover:text-text-1"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Link>
          }
        />
        <FinanceTabNav />
      </div>

      <FinanceClaimsTable
        claims={claims}
        categories={categoriesResult.data ?? []}
        departments={departmentsResult.data ?? []}
      />
    </div>
  )
}
