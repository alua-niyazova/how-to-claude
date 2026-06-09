import { getAuditLogs, getAuditLogUsers } from '@/app/actions/audit-log'
import { AuditLogTable } from '@/components/admin/audit-log-table'
import { AdminPageHeader, AdminTabNav } from '@/components/admin/admin-shell'

export default async function AuditLogPage() {
  const [logsResult, usersResult] = await Promise.all([
    getAuditLogs({ page: 1 }),
    getAuditLogUsers(),
  ])

  return (
    <div className="bg-page">
      <div className="px-4 pt-7 md:px-10">
        <AdminPageHeader title="Audit Log" subtitle="Every system action, filterable by type and user." />
        <AdminTabNav />
      </div>
      <AuditLogTable
        initialLogs={logsResult.data ?? []}
        initialTotal={logsResult.total}
        users={usersResult.data ?? []}
      />
    </div>
  )
}
