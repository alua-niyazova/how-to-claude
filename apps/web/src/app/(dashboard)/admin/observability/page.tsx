import { getObservabilityStats } from '@/app/actions/observability'
import { AdminPageHeader, AdminTabNav } from '@/components/admin/admin-shell'
import { ObservabilityCards } from '@/components/admin/observability-cards'
import { EventCountsCard } from '@/components/admin/event-counts-card'
import { ActiveUsersChart } from '@/components/admin/active-users-chart'
import { ScreenPerformanceTable } from '@/components/admin/screen-performance-table'
import { CacheHitTable } from '@/components/admin/cache-hit-table'

export default async function ObservabilityPage() {
  const { data } = await getObservabilityStats()

  return (
    <div className="bg-page">
      <div className="px-4 pt-7 md:px-10">
        <AdminPageHeader
          title="Observability"
          subtitle="PostHog analytics — screen dwell times, load performance, cache efficiency, and event trends"
        />
        <AdminTabNav />
      </div>

      <div className="px-4 pb-7 md:px-10">
        {data ? (
          <div className="flex flex-col gap-4">
            <ObservabilityCards stats={data} />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <ActiveUsersChart activeUsers={data.activeUsers} />
              <EventCountsCard eventCounts={data.eventCounts} />
            </div>

            <ScreenPerformanceTable
              dwellTimes={data.screenDwellTimes}
              loadPerformance={data.loadPerformance}
            />

            <CacheHitTable cacheHitRates={data.cacheHitRates} />
          </div>
        ) : (
          <div className="rounded-[14px] bg-card-soft px-5 py-12 text-center shadow-soft">
            <div className="mb-2 text-[15px] font-bold text-text-1">PostHog not configured</div>
            <p className="mx-auto max-w-md text-[13px] text-text-3">
              Analytics data is unavailable. Set{' '}
              <code className="rounded bg-page px-1 py-0.5 font-mono text-[12px] text-text-2">
                POSTHOG_PROJECT_API_KEY
              </code>{' '}
              and{' '}
              <code className="rounded bg-page px-1 py-0.5 font-mono text-[12px] text-text-2">
                POSTHOG_PROJECT_ID
              </code>{' '}
              environment variables to enable this dashboard.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
