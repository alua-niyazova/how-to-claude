import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { CsvImport } from '@/components/admin/csv-import'
import { AdminPageHeader, AdminTabNav } from '@/components/admin/admin-shell'

export default function UsersImportPage() {
  return (
    <div className="bg-page">
      <div className="px-4 pt-7 md:px-10">
        <AdminPageHeader
          title="Bulk Import Users"
          subtitle="Upload a CSV to invite many users at once."
          action={
            <Link
              href="/admin/users"
              className="flex h-[38px] items-center gap-2 rounded-[9px] border border-[var(--border-soft)] bg-card-soft px-3 text-[13px] font-semibold text-text-2 hover:text-text-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Users
            </Link>
          }
        />
        <AdminTabNav />
      </div>
      <div className="px-4 pb-7 md:px-10">
        <CsvImport />
      </div>
    </div>
  )
}
