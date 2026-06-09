import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { PERMISSIONS, type Permission } from '@expense/shared/permissions'
import { formatHKD } from '@expense/shared/formatters'
import { Avatar } from '@/components/ui/Avatar'
import { Card } from '@/components/ui/Card'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAuth } from '@/lib/auth/AuthContext'
import { useCurrentAppUser } from '@/lib/queries/me'
import { useMyMonthStats } from '@/lib/queries/stats'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'

interface RoleRow {
  label: string
  permission: Permission
}

const ROLE_ROWS: RoleRow[] = [
  { label: 'Submitter', permission: PERMISSIONS.CLAIM_SUBMIT },
  { label: 'Approver', permission: PERMISSIONS.CLAIM_APPROVE },
  { label: 'Finance', permission: PERMISSIONS.FINANCE_EXPORT },
  { label: 'Admin', permission: PERMISSIONS.USER_MANAGE },
]

interface AboutRow {
  label: string
  url: string
}

const ABOUT_ROWS: AboutRow[] = [
  { label: 'Expense policy', url: 'https://example.com/policy' },
  { label: 'Privacy notice', url: 'https://example.com/privacy' },
  { label: 'Help & support', url: 'https://example.com/support' },
]

export default function ProfileScreen() {
  const { session, permissions } = useAuth()
  const { data: me } = useCurrentAppUser()
  const { data: stats } = useMyMonthStats()

  const email = me?.email ?? session?.user?.email ?? ''
  const name = me?.name ?? ''
  const dept = me?.department_name ?? ''

  const hasPermission = (p: Permission) => permissions.includes(p)

  return (
    <View style={styles.root}>
      <PageHeader title="Profile" eyebrow="Personal" userName={name} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Identity card */}
        <Card padding="loose" style={styles.identityCard}>
          <View style={styles.identityRow}>
            <Avatar name={name} size={56} />
            <View style={styles.identityInfo}>
              <Text style={styles.identityName}>{name}</Text>
              {dept ? <Text style={styles.identityDept}>{dept}</Text> : null}
              <Text style={styles.identityEmail}>{email}</Text>
            </View>
          </View>
        </Card>

        {/* YOUR ROLES */}
        <Eyebrow>YOUR ROLES</Eyebrow>
        <Card padding="tight" style={styles.sectionCard}>
          {ROLE_ROWS.map((row, i) => {
            const active = hasPermission(row.permission)
            return (
              <View
                key={row.label}
                style={[styles.roleRow, i > 0 && styles.roleRowBorder]}
              >
                <Text style={styles.roleLabel}>{row.label}</Text>
                <View style={[styles.pill, active ? styles.pillActive : styles.pillInactive]}>
                  <Text style={[styles.pillText, active ? styles.pillTextActive : styles.pillTextInactive]}>
                    {active ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>
            )
          })}
        </Card>

        {/* THIS MONTH */}
        <Eyebrow>THIS MONTH</Eyebrow>
        <Card padding="default" style={styles.sectionCard}>
          <View style={styles.statsGrid}>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{stats?.submittedCount ?? '—'}</Text>
              <Text style={styles.statLabel}>Submitted</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>
                {stats ? formatHKD(stats.submittedTotal) : '—'}
              </Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{stats?.rejectedCount ?? '—'}</Text>
              <Text style={styles.statLabel}>Rejected</Text>
            </View>
          </View>
          {stats ? (
            <View style={styles.capBar}>
              <View style={styles.capBarTrack}>
                <View
                  style={[
                    styles.capBarFill,
                    { width: `${Math.round(stats.pctOfCap * 100)}%` },
                  ]}
                />
              </View>
              <Text style={styles.capText}>
                {Math.round(stats.pctOfCap * 100)}% of {formatHKD(stats.monthlyCap)} cap
              </Text>
            </View>
          ) : null}
        </Card>

        {/* ABOUT */}
        <Eyebrow>ABOUT</Eyebrow>
        <Card padding="tight" style={styles.sectionCard}>
          {ABOUT_ROWS.map((row, i) => (
            <Pressable
              key={row.label}
              onPress={() => Linking.openURL(row.url)}
              style={[styles.aboutRow, i > 0 && styles.roleRowBorder]}
            >
              <Text style={styles.aboutLabel}>{row.label}</Text>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          ))}
        </Card>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.pageBg },
  scroll: {
    padding: space.mdPlus,
    paddingBottom: space.xxl,
  },
  identityCard: {
    marginBottom: space.lgPlus,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.mdPlus,
  },
  identityInfo: {
    flex: 1,
  },
  identityName: {
    fontSize: fontSize.sheetTitle,
    fontWeight: fontWeight.heavy as '800',
    color: colors.text1,
  },
  identityDept: {
    fontSize: fontSize.body,
    color: colors.text2,
    marginTop: 2,
  },
  identityEmail: {
    fontSize: fontSize.meta,
    color: colors.text3,
    marginTop: 2,
  },
  sectionCard: {
    marginBottom: space.lgPlus,
  },
  roleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: space.smPlus,
    paddingHorizontal: space.md,
  },
  roleRowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  roleLabel: {
    fontSize: fontSize.body,
    fontWeight: fontWeight.medium as '500',
    color: colors.text1,
  },
  pill: {
    paddingHorizontal: space.smPlus,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  pillActive: {
    backgroundColor: colors.approvedBg,
  },
  pillInactive: {
    backgroundColor: colors.draftBg,
  },
  pillText: {
    fontSize: fontSize.eyebrow,
    fontWeight: fontWeight.bold as '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  pillTextActive: {
    color: colors.approvedFg,
  },
  pillTextInactive: {
    color: colors.draftFg,
  },
  statsGrid: {
    flexDirection: 'row',
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.sm,
  },
  statValue: {
    fontSize: fontSize.sheetTitle,
    fontWeight: fontWeight.heavy as '800',
    color: colors.text1,
  },
  statLabel: {
    fontSize: fontSize.eyebrow,
    fontWeight: fontWeight.semibold as '600',
    color: colors.text3,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  capBar: {
    marginTop: space.smPlus,
    paddingTop: space.smPlus,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  capBarTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.borderSoft,
    overflow: 'hidden',
  },
  capBarFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.brand,
  },
  capText: {
    fontSize: fontSize.meta,
    color: colors.text3,
    marginTop: space.xs,
    textAlign: 'center',
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: space.smPlus,
    paddingHorizontal: space.md,
  },
  aboutLabel: {
    fontSize: fontSize.body,
    fontWeight: fontWeight.medium as '500',
    color: colors.text1,
  },
  chevron: {
    fontSize: fontSize.sectionTitle,
    color: colors.text3,
    fontWeight: fontWeight.bold as '700',
  },
})
