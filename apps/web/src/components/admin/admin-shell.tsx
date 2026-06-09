'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const TABS = [
  { id: 'dashboard',  label: 'Dashboard',  href: '/admin/dashboard' },
  { id: 'users',      label: 'Users',      href: '/admin/users' },
  { id: 'categories', label: 'Categories', href: '/admin/categories' },
  { id: 'departments',label: 'Departments',href: '/admin/departments' },
  { id: 'policies',   label: 'Policies',   href: '/admin/policies' },
  { id: 'audit',      label: 'Audit Log',  href: '/admin/audit-log' },
  { id: 'observability', label: 'Observability', href: '/admin/observability' },
] as const

export function AdminTabNav() {
  const pathname = usePathname()
  return (
    <div className="mb-6 flex overflow-x-auto border-b border-[var(--border-soft)] [scrollbar-width:none]">
      {TABS.map((t) => {
        const active = pathname === t.href || pathname.startsWith(t.href + '/')
        return (
          <Link
            key={t.id}
            href={t.href}
            className={cn(
              'h-[42px] shrink-0 whitespace-nowrap px-4 text-[13px] -mb-px',
              'flex items-center border-b-[2.5px] transition-colors',
              active
                ? 'border-brand font-bold text-brand'
                : 'border-transparent font-medium text-text-2 hover:text-text-1',
            )}
          >
            {t.label}
          </Link>
        )
      })}
    </div>
  )
}

export function AdminPageHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: React.ReactNode
}) {
  return (
    <div className="mb-5 flex flex-col items-start justify-between gap-3 md:flex-row md:items-end">
      <div>
        <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-text-3">
          System Administration
        </div>
        <h1 className="text-[22px] font-extrabold tracking-[-0.04em] text-text-1 md:text-[30px]">
          {title}
        </h1>
        {subtitle && <p className="mt-1.5 text-[13px] text-text-2">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
