'use client'

import { useState } from 'react'
import { Download } from 'lucide-react'
import { cn } from '@/lib/utils'
import { toISODateString } from '@expense/shared/formatters'
import type { Category } from '@/app/actions/categories'
import type { Department } from '@/app/actions/departments'

interface ExportFiltersProps {
  categories: Category[]
  departments: Department[]
}

const fieldClass =
  'h-[42px] w-full rounded-[9px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-[13px] text-[14px] text-text-1 outline-none focus:border-brand focus:shadow-[0_0_0_3px_rgba(87,26,100,0.1)]'

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1.5 flex items-center gap-1 text-[12px] font-bold tracking-[0.03em] text-text-2">
      {children}
    </label>
  )
}

export function ExportFilters({ categories, departments }: ExportFiltersProps) {
  const [categoryId, setCategoryId] = useState('ALL')
  const [departmentId, setDepartmentId] = useState('ALL')
  // Default to month-to-date: from = first of current month, to = today.
  // Lazy initializers so the Date() call runs once on mount, not every render.
  const [dateFrom, setDateFrom] = useState(() => {
    const now = new Date()
    return toISODateString(new Date(now.getFullYear(), now.getMonth(), 1))
  })
  const [dateTo, setDateTo] = useState(() => toISODateString())
  const [isDownloading, setIsDownloading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleExport() {
    setIsDownloading(true)
    setError(null)

    const params = new URLSearchParams()
    params.set('status', 'APPROVED')
    if (categoryId !== 'ALL') params.set('category_id', categoryId)
    if (departmentId !== 'ALL') params.set('department_id', departmentId)
    if (dateFrom) params.set('date_from', dateFrom)
    if (dateTo) params.set('date_to', dateTo)

    try {
      const response = await fetch(`/api/export/csv?${params.toString()}`)
      if (!response.ok) {
        const json = await response.json()
        setError(json.error ?? 'Export failed')
        return
      }
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `claims-export-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch {
      setError('Export failed. Please try again.')
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div className="rounded-[14px] bg-card-soft p-6 shadow-soft md:px-8 md:py-7">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <FieldLabel>Category</FieldLabel>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className={cn(fieldClass, 'cursor-pointer appearance-none')}
          >
            <option value="ALL">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <FieldLabel>Department</FieldLabel>
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className={cn(fieldClass, 'cursor-pointer appearance-none')}
          >
            <option value="ALL">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div className="hidden lg:block" />

        <div>
          <FieldLabel>Date from</FieldLabel>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className={fieldClass}
          />
        </div>

        <div>
          <FieldLabel>Date to</FieldLabel>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className={fieldClass}
          />
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-[9px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-[13px] font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <p className="text-[12px] text-text-3">
          Approved claims only · Rate-limited to 10 exports per hour
        </p>
        <button
          type="button"
          onClick={handleExport}
          disabled={isDownloading}
          className="bg-brand-grad flex h-[44px] items-center gap-2 rounded-[10px] px-5.5 text-[14px] font-bold tracking-[-0.01em] text-white shadow-[0_4px_16px_rgba(87,26,100,0.27)] disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {isDownloading ? 'Generating…' : 'Download CSV'}
        </button>
      </div>
    </div>
  )
}
