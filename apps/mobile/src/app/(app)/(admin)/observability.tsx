import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { BrandBanner } from '@/components/ui/BrandBanner'
import { Card } from '@/components/ui/Card'
import { Sparkline } from '@/components/charts/Sparkline'
import { useCurrentAppUser } from '@/lib/queries/me'
import { useObservabilityStats } from '@/lib/queries/observability'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'

const EVENT_LABELS: Record<string, string> = {
  login_success: 'Logins',
  login_failed: 'Failed Logins',
  claim_submitted: 'Submitted',
  claim_approved: 'Approved',
  claim_rejected: 'Rejected',
  receipt_upload_failed: 'Upload Fails',
}

export default function Observability() {
  const { data: me } = useCurrentAppUser()
  const { data, isLoading, error } = useObservabilityStats()

  return (
    <View style={styles.root}>
      <BrandBanner eyebrow="System Administration" title="Analytics" userName={me?.name ?? '?'} />

      {isLoading || data === undefined ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} />
          <Text style={styles.loadingText}>Loading analytics…</Text>
        </View>
      ) : error || data === null ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>◈</Text>
          <Text style={styles.emptyTitle}>Not configured</Text>
          <Text style={styles.emptySub}>
            {error
              ? String(error instanceof Error ? error.message : error)
              : 'PostHog analytics is not configured for this environment.'}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {/* DAU Sparkline */}
          {data.activeUsers.length > 0 && (
            <Card padding="loose">
              <Text style={styles.cardTitle}>Daily Active Users</Text>
              <Text style={styles.cardSub}>Last 7 days</Text>
              <View style={{ marginTop: space.smPlus }}>
                <Sparkline
                  data={data.activeUsers.map((row) => ({
                    label: row.date.slice(5), // MM-DD
                    value: row.unique_users,
                  }))}
                  height={80}
                  color={colors.brand}
                />
              </View>
            </Card>
          )}

          {/* Event counts */}
          {data.eventCounts.length > 0 && (
            <Card padding="loose">
              <Text style={styles.cardTitle}>Event Counts</Text>
              <Text style={styles.cardSub}>Last 7 days</Text>
              <View style={{ marginTop: space.smPlus }}>
                {data.eventCounts.map((item, i) => (
                  <EventRow
                    key={item.event}
                    label={EVENT_LABELS[item.event] ?? item.event}
                    count={item.count}
                    isFirst={i === 0}
                    maxCount={data.eventCounts[0]?.count ?? 1}
                  />
                ))}
              </View>
            </Card>
          )}

          {/* Load performance */}
          {data.loadPerformance.length > 0 && (
            <Card padding="loose">
              <Text style={styles.cardTitle}>Screen Load Times</Text>
              <Text style={styles.cardSub}>p50 / p95 ms · last 7 days</Text>
              <View style={{ marginTop: space.smPlus }}>
                {data.loadPerformance.map((item, i) => (
                  <LoadRow
                    key={item.screen_name}
                    name={item.screen_name}
                    p50={item.p50_ms}
                    p95={item.p95_ms}
                    samples={item.samples}
                    isFirst={i === 0}
                  />
                ))}
              </View>
            </Card>
          )}

          {data.eventCounts.length === 0 &&
            data.activeUsers.length === 0 &&
            data.loadPerformance.length === 0 && (
              <View style={styles.center}>
                <Text style={styles.emptyIcon}>◈</Text>
                <Text style={styles.emptyTitle}>No data yet</Text>
                <Text style={styles.emptySub}>Analytics events will appear here once users interact with the app.</Text>
              </View>
            )}
        </ScrollView>
      )}
    </View>
  )
}

function EventRow({
  label,
  count,
  isFirst,
  maxCount,
}: {
  label: string
  count: number
  isFirst: boolean
  maxCount: number
}) {
  const pct = maxCount > 0 ? (count / maxCount) * 100 : 0
  return (
    <View style={[styles.eventRow, !isFirst && styles.rowBorder]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.eventLabel}>{label}</Text>
        <View style={styles.barBg}>
          <View style={[styles.barFg, { width: `${Math.max(pct, 2)}%` }]} />
        </View>
      </View>
      <Text style={styles.eventCount}>{count.toLocaleString()}</Text>
    </View>
  )
}

function LoadRow({
  name,
  p50,
  p95,
  samples,
  isFirst,
}: {
  name: string
  p50: number
  p95: number
  samples: number
  isFirst: boolean
}) {
  const p95Color = p95 > 2000 ? colors.errText : p95 > 1000 ? '#92400E' : colors.approvedFg

  return (
    <View style={[styles.loadRow, !isFirst && styles.rowBorder]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.loadName} numberOfLines={1}>{name}</Text>
        <Text style={styles.loadSamples}>{samples} samples</Text>
      </View>
      <View style={styles.loadMetrics}>
        <Text style={styles.loadP50}>{Math.round(p50)}ms</Text>
        <Text style={[styles.loadP95, { color: p95Color }]}>{Math.round(p95)}ms</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.pageBg },
  scroll: { padding: space.md, gap: space.smPlus, paddingBottom: 100 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
    gap: space.sm,
  },
  loadingText: {
    marginTop: space.sm,
    fontSize: fontSize.body,
    color: colors.text3,
  },
  emptyIcon: {
    fontSize: 36,
    color: colors.text3,
    marginBottom: space.sm,
  },
  emptyTitle: {
    fontSize: fontSize.sectionTitle,
    fontWeight: fontWeight.bold as '700',
    color: colors.text1,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: fontSize.body,
    color: colors.text3,
    textAlign: 'center',
    lineHeight: 20,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: fontWeight.heavy as '800',
    color: colors.text1,
    letterSpacing: -0.2,
  },
  cardSub: { fontSize: 11.5, color: colors.text3, marginTop: 2 },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.smPlus,
    paddingVertical: space.sm,
  },
  rowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderSoft,
  },
  eventLabel: {
    fontSize: fontSize.body,
    fontWeight: fontWeight.semibold as '600',
    color: colors.text1,
    marginBottom: 4,
  },
  barBg: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.borderSoft,
    overflow: 'hidden',
  },
  barFg: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
  },
  eventCount: {
    fontSize: 16,
    fontWeight: fontWeight.heavy as '800',
    color: colors.text1,
    minWidth: 44,
    textAlign: 'right',
  },
  loadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.smPlus,
    paddingVertical: 10,
  },
  loadName: {
    fontSize: fontSize.body,
    fontWeight: fontWeight.semibold as '600',
    color: colors.text1,
  },
  loadSamples: {
    fontSize: 11,
    color: colors.text3,
    marginTop: 2,
  },
  loadMetrics: {
    alignItems: 'flex-end',
    gap: 2,
  },
  loadP50: {
    fontSize: fontSize.body,
    fontWeight: fontWeight.bold as '700',
    color: colors.text2,
  },
  loadP95: {
    fontSize: 11,
    fontWeight: fontWeight.semibold as '600',
  },
})
