import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { formatHKD } from '@expense/shared/formatters'
import { BrandBanner } from '@/components/ui/BrandBanner'
import { Card } from '@/components/ui/Card'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { KpiStrip } from '@/components/ui/KpiStrip'
import { RankedBars } from '@/components/charts/RankedBars'
import { Sparkline } from '@/components/charts/Sparkline'
import { StackedBar } from '@/components/charts/StackedBar'
import { useCurrentAppUser } from '@/lib/queries/me'
import { useTeamSpendStats } from '@/lib/queries/stats'
import { colors, fontSize, space } from '@/styles/tokens'

const MONTHS = 6

export default function OverviewScreen() {
  const { data: me } = useCurrentAppUser()
  const { data: stats, isLoading } = useTeamSpendStats({ months: MONTHS })

  const sparkTotal = stats?.sparkline.reduce((s, p) => s + p.value, 0) ?? 0
  const categoryCount = stats?.byCategory.length ?? 0
  const topSpender = stats?.ranked[0]?.label ?? '-'

  return (
    <View style={styles.root}>
      <BrandBanner
        eyebrow="Manager"
        title="Overview"
        subtitle={`Last ${MONTHS} months`}
        userName={me?.name ?? ''}
      />
      <KpiStrip
        items={[
          { label: 'Total Approved', value: formatHKD(sparkTotal) },
          { label: 'Categories', value: String(categoryCount) },
          { label: 'Top Spender', value: topSpender },
        ]}
      />

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} size="large" />
        </View>
      ) : !stats ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No spend data available</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Spend Trend */}
          <Card padding="default" style={styles.section}>
            <Eyebrow>MONTHLY TREND</Eyebrow>
            <Sparkline data={stats.sparkline} />
          </Card>

          {/* Category Breakdown */}
          <Card padding="default" style={styles.section}>
            <Eyebrow>BY CATEGORY</Eyebrow>
            {stats.byCategory.length > 0 ? (
              <StackedBar segments={stats.byCategory} />
            ) : (
              <Text style={styles.emptyText}>No category data</Text>
            )}
          </Card>

          {/* Top Spenders */}
          <Card padding="default" style={styles.section}>
            <Eyebrow>TOP SPENDERS</Eyebrow>
            {stats.ranked.length > 0 ? (
              <RankedBars rows={stats.ranked} formatter={formatHKD} />
            ) : (
              <Text style={styles.emptyText}>No ranking data</Text>
            )}
          </Card>
        </ScrollView>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.pageBg },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  scrollContent: { padding: space.mdPlus, paddingBottom: space.xxl },
  section: { marginBottom: space.mdPlus },
  emptyText: { fontSize: fontSize.body, color: colors.text3 },
})
