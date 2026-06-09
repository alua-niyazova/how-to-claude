import { getAdminStats } from '@/app/actions/admin-stats'
import { StatsCards } from '@/components/admin/stats-cards'
import { RecentActivity } from '@/components/admin/recent-activity'
import { UsersByRole } from '@/components/dashboard/users-by-role'
import { ViolationFrequency } from '@/components/dashboard/violation-frequency'
import { AdminPageHeader, AdminTabNav } from '@/components/admin/admin-shell'

export default async function AdminDashboardPage() {
  const { data: stats } = await getAdminStats()

  return (
    <div className="bg-page">
      <div className="px-4 pt-7 md:px-10">
        <AdminPageHeader
          title="Dashboard"
          subtitle="Organisation-wide overview and configuration"
        />
        <AdminTabNav />
      </div>

      <div className="px-4 pb-7 md:px-10">
        {stats ? (
          <div className="flex flex-col gap-4">
            <StatsCards stats={stats} />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-[14px] bg-card-soft p-5 shadow-soft md:p-6">
                <div className="mb-1 text-[13px] font-bold text-text-1">Active Users by Role</div>
                <div className="mb-4 text-[12px] text-text-3">All active assignments</div>
                <UsersByRole data={stats.usersByRole} />
              </div>
              <div className="rounded-[14px] bg-card-soft p-5 shadow-soft md:p-6">
                <div className="mb-1 text-[13px] font-bold text-text-1">Top Policy Violations</div>
                <div className="mb-4 text-[12px] text-text-3">Frequency this month</div>
                <ViolationFrequency data={stats.violationsByRule} />
              </div>
            </div>

            <RecentActivity activity={stats.recentActivity} />
          </div>
        ) : (
          <div className="rounded-[14px] bg-card-soft px-5 py-12 text-center text-[14px] text-text-3 shadow-soft">
            Stats are unavailable right now.
          </div>
        )}
      </div>
    </div>
  )
}
