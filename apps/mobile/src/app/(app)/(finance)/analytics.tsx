import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { formatHKD } from '@expense/shared/formatters'
import { useCurrentAppUser } from '@/lib/queries/me'
import { useOrgSpendStats } from '@/lib/queries/stats'
import { BrandBanner } from '@/components/ui/BrandBanner'
import { Card } from '@/components/ui/Card'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { KpiStrip } from '@/components/ui/KpiStrip'
import { Sparkline } from '@/components/charts/Sparkline'
import { StackedBar } from '@/components/charts/StackedBar'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'

export default function Analytics() {
  const { data: me } = useCurrentAppUser()
  const { data: stats, isLoading } = useOrgSpendStats({ months: 6 })
  const total6 = stats?.sparkline.reduce((s, p) => s + p.value, 0) ?? 0
  const thisMonth = stats?.sparkline[stats.sparkline.length - 1]?.value ?? 0

  const now = new Date()
  const monthLabel = now.toLocaleString('en-US', { month: 'long', year: 'numeric' })

  return (
    <View style={styles.root}>
      <BrandBanner
        eyebrow={`Finance · ${monthLabel}`}
        title={formatHKD(thisMonth)}
        subtitle="Approved this month"
        userName={me?.name ?? '?'}
      />
      <KpiStrip
        items={[
          { label: 'Categories', value: String(stats?.byCategory.length ?? 0) },
          { label: '6-mo total', value: formatHKD(total6) },
          { label: 'Top cat.', value: stats?.ranked[0]?.label ?? '—' },
        ]}
      />
      {isLoading || !stats ? (
        <ActivityIndicator style={{ marginTop: space.lg }} color={colors.brand} />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Eyebrow>Spend over time</Eyebrow>
          <Card>
            <Sparkline data={stats.sparkline} />
          </Card>
          <Eyebrow>By category</Eyebrow>
          <Card>
            <StackedBar segments={stats.byCategory} />
          </Card>
          <Eyebrow>Top categories</Eyebrow>
          <Card>
            {stats.ranked.map((r, i) => (
              <View key={r.label} style={[styles.row, i > 0 && styles.divider]}>
                <Text style={styles.label}>{r.label}</Text>
                <Text style={styles.value}>{formatHKD(r.value)}</Text>
              </View>
            ))}
            {stats.ranked.length === 0 && (
              <Text style={styles.empty}>No approved claims yet.</Text>
            )}
          </Card>
        </ScrollView>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.pageBg },
  scroll: { padding: space.md, gap: space.md, paddingBottom: 100 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: space.sm,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderSoft,
  },
  label: {
    fontSize: fontSize.body,
    color: colors.text1,
    fontWeight: fontWeight.semibold as '600',
  },
  value: { fontSize: fontSize.body, color: colors.text2 },
  empty: {
    textAlign: 'center',
    color: colors.text3,
    fontSize: fontSize.body,
    padding: space.md,
  },
})
