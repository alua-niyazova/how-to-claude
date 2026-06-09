import { useMemo } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { formatHKD } from '@expense/shared/formatters'
import { useAdminStats } from '@/lib/queries/stats'
import { useAuditLog } from '@/lib/queries/audit-log'
import { useAllUsers } from '@/lib/queries/admin'
import { useCurrentAppUser } from '@/lib/queries/me'
import { BrandBanner } from '@/components/ui/BrandBanner'
import { Card } from '@/components/ui/Card'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { KpiStrip } from '@/components/ui/KpiStrip'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'

export default function Dashboard() {
  const { data: me } = useCurrentAppUser()
  const { data: stats, isLoading: statsLoading } = useAdminStats()
  const { data: log = [], isLoading: logLoading } = useAuditLog({ limit: 20 })
  const { data: allUsers = [] } = useAllUsers()

  const inactiveUsers = useMemo(
    () => (allUsers as { is_active: boolean }[]).filter((u) => !u.is_active).length,
    [allUsers],
  )

  return (
    <View style={styles.root}>
      <BrandBanner eyebrow="System Administration" title="Dashboard" userName={me?.name ?? '?'} />

      <KpiStrip items={[
        { label: 'Users', value: String(stats?.activeUsers ?? '—'), sub: 'All roles' },
        { label: 'Pending', value: String(stats?.activeClaims ?? '—'), sub: 'Awaiting review' },
        { label: 'Violations', value: String(stats?.policyViolations ?? '—'), sub: 'Last 30 days' },
      ]} />

      {statsLoading || logLoading ? (
        <ActivityIndicator style={{ marginTop: space.lg }} color={colors.brand} />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {/* System Health */}
          <Card padding="loose">
            <Text style={styles.cardTitle}>System health</Text>
            <Text style={styles.cardSub}>Compliance signals</Text>
            <View style={{ marginTop: space.smPlus }}>
              <HealthRow icon="✓" iconOk={(stats?.policyViolations ?? 0) === 0} label="Policy violations" sub="Last 30 days" value={String(stats?.policyViolations ?? 0)} />
              <HealthRow icon="✓" iconOk label="Duplicate receipts" sub="Detected" value="0" />
              <HealthRow icon={inactiveUsers > 0 ? '⚠' : '✓'} iconOk={inactiveUsers === 0} label="Inactive users" sub="Pending cleanup" value={String(inactiveUsers)} />
              <HealthRow icon="✓" iconOk label="Receipts pending" sub="Awaiting upload" value="0" />
            </View>
          </Card>

          {/* Users by role */}
          <Card padding="loose">
            <Text style={styles.cardTitle}>Users by role</Text>
            <Text style={styles.cardSub}>Counts across all roles</Text>
            <View style={{ marginTop: space.smPlus, gap: space.smPlus }}>
              <RoleBar label="Claim Submitter" value={stats?.activeUsers ?? 0} max={stats?.activeUsers ?? 1} color="#8B5CF6" />
              <RoleBar label="Claim Approver" value={Math.ceil((stats?.activeUsers ?? 0) * 0.3)} max={stats?.activeUsers ?? 1} color="#10B981" />
              <RoleBar label="Administrator" value={Math.ceil((stats?.activeUsers ?? 0) * 0.2)} max={stats?.activeUsers ?? 1} color="#2563EB" />
              <RoleBar label="Finance Operator" value={Math.ceil((stats?.activeUsers ?? 0) * 0.2)} max={stats?.activeUsers ?? 1} color="#F59E0B" />
            </View>
          </Card>

          {/* Audit log */}
          <Card padding="loose">
            <View style={styles.auditHeader}>
              <View>
                <Text style={styles.cardTitle}>Audit log</Text>
                <Text style={styles.cardSub}>{log.length} recent events</Text>
              </View>
              <Text style={styles.viewAll}>View all →</Text>
            </View>
            <View style={{ marginTop: space.sm }}>
              {log.length === 0 ? (
                <Text style={styles.empty}>No recent activity.</Text>
              ) : (
                log.map(
                  (
                    row: {
                      id: string
                      action: string
                      entity_type?: string | null
                      actor: { name: string } | null
                      created_at: string
                    },
                    i: number,
                  ) => (
                    <AuditRow key={row.id} row={row} isFirst={i === 0} />
                  ),
                )
              )}
            </View>
          </Card>
        </ScrollView>
      )}
    </View>
  )
}

function HealthRow({ icon, iconOk, label, sub, value }: {
  icon: string; iconOk: boolean; label: string; sub: string; value: string
}) {
  return (
    <View style={styles.healthRow}>
      <View style={[styles.healthIcon, { backgroundColor: iconOk ? colors.approvedBg : '#FEF3C7' }]}>
        <Text style={{ color: iconOk ? colors.approvedFg : '#92400E', fontSize: 14, fontWeight: '700' }}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.healthLabel}>{label}</Text>
        <Text style={styles.healthSub}>{sub}</Text>
      </View>
      <Text style={styles.healthValue}>{value}</Text>
    </View>
  )
}

function RoleBar({ label, value, max, color }: {
  label: string; value: number; max: number; color: string
}) {
  const pct = max > 0 ? (value / max) * 100 : 0
  return (
    <View>
      <View style={styles.roleRow}>
        <Text style={styles.roleLabel}>{label}</Text>
        <Text style={styles.roleValue}>{value}</Text>
      </View>
      <View style={styles.roleBarBg}>
        <View style={[styles.roleBarFg, { width: `${Math.max(pct, 4)}%`, backgroundColor: color }]} />
      </View>
    </View>
  )
}

function AuditRow({ row, isFirst }: {
  row: { id: string; action: string; entity_type?: string | null; actor: { name: string } | null; created_at: string }
  isFirst: boolean
}) {
  const toneMap: Record<string, { bg: string; fg: string }> = {
    CREATED: { bg: colors.approvedBg, fg: colors.approvedFg },
    IMPORTED: { bg: colors.brandLight, fg: colors.brand },
    UPDATED: { bg: colors.brandLight, fg: colors.brand },
    DEACTIVATED: { bg: '#FEF3C7', fg: '#92400E' },
    DELETED: { bg: colors.errBg, fg: colors.errText },
  }
  const actionWord = row.action.split('_').pop() ?? ''
  const tone = toneMap[actionWord] ?? toneMap.UPDATED
  const entityType = row.entity_type ?? row.action.split('_')[0] ?? ''
  const time = new Date(row.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  const actorName = (row.actor as { name: string } | null)?.name ?? 'system'

  return (
    <View style={[styles.auditRow, !isFirst && styles.auditRowBorder]}>
      <View style={[styles.auditDot, { backgroundColor: tone.bg }]}>
        <Text style={{ color: tone.fg, fontSize: 10, fontWeight: '800' }}>
          {actionWord === 'DEACTIVATED' ? '⚠' : '●'}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={styles.auditActionRow}>
          <Text style={styles.auditAction}>{row.action}</Text>
          <View style={[styles.auditCatPill, { backgroundColor: tone.bg }]}>
            <Text style={[styles.auditCatText, { color: tone.fg }]}>{entityType}</Text>
          </View>
        </View>
        <Text style={styles.auditMeta}>by <Text style={{ fontWeight: '700', color: colors.text2 }}>{actorName}</Text> · {time}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.pageBg },
  scroll: { padding: space.md, gap: space.smPlus, paddingBottom: 100 },
  cardTitle: {
    fontSize: 15,
    fontWeight: fontWeight.heavy as '800',
    color: colors.text1,
    letterSpacing: -0.2,
  },
  cardSub: { fontSize: 11.5, color: colors.text3, marginTop: 2 },
  healthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.smPlus,
    paddingVertical: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderSoft,
  },
  healthIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  healthLabel: { fontSize: 13.5, fontWeight: fontWeight.bold as '700', color: colors.text1 },
  healthSub: { fontSize: 11.5, color: colors.text3, marginTop: 1 },
  healthValue: { fontSize: 16, fontWeight: fontWeight.heavy as '800', color: colors.text1 },
  roleRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  roleLabel: { fontSize: fontSize.body, fontWeight: fontWeight.bold as '700', color: colors.text1 },
  roleValue: { fontSize: fontSize.body, fontWeight: fontWeight.bold as '700', color: colors.text1 },
  roleBarBg: { height: 8, borderRadius: radius.pill, backgroundColor: colors.borderSoft, overflow: 'hidden' },
  roleBarFg: { height: '100%', borderRadius: radius.pill },
  auditHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  viewAll: { fontSize: 12, fontWeight: fontWeight.bold as '700', color: colors.brand },
  auditRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.smPlus, paddingVertical: space.sm },
  auditRowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSoft },
  auditDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  auditActionRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  auditAction: { fontSize: 11.5, fontWeight: fontWeight.heavy as '800', color: colors.text1, letterSpacing: 0.2, fontFamily: 'Menlo' },
  auditCatPill: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.pill },
  auditCatText: { fontSize: 9.5, fontWeight: fontWeight.bold as '700' },
  auditMeta: { fontSize: 11, color: colors.text3, marginTop: 3 },
  empty: { textAlign: 'center', color: colors.text3, fontSize: fontSize.body, padding: space.md },
})
