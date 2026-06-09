import { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from 'react-native'
import { Text } from '@/components/Text'
import { useRouter } from 'expo-router'
import { type ClaimStatus } from '@expense/shared/status'
import { ExpandableClaimCard, type ClaimLike } from '@/components/ui/ExpandableClaimCard'
import { KpiStrip } from '@/components/ui/KpiStrip'
import { BrandBanner } from '@/components/ui/BrandBanner'
import { useTeamClaims } from '@/lib/queries/approvals'
import { useCurrentAppUser } from '@/lib/queries/me'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'

type FilterChip = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'

const CHIPS: { key: FilterChip; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
]

function toClaimLike(item: {
  id: string
  status: string
  amount: number
  description?: string | null
  created_at: string
  categories?: { name: string } | null
  claimant?: { name: string; department_id: string } | null
  receipt_url?: string | null
  rejection_reason?: string | null
}): ClaimLike {
  return {
    id: item.id,
    status: item.status.toLowerCase() as ClaimStatus,
    total_hkd: item.amount,
    description: item.description,
    created_at: item.created_at,
    category_name: (item.categories as { name: string } | null)?.name ?? undefined,
    claimant_name: (item.claimant as { name: string } | null)?.name ?? undefined,
    receipt_blob_id: item.receipt_url,
    rejection_reason: item.rejection_reason,
  }
}

export default function AllClaimsScreen() {
  const router = useRouter()
  const { data: me } = useCurrentAppUser()
  const { data: claims, isLoading } = useTeamClaims()
  const [activeFilter, setActiveFilter] = useState<FilterChip>('ALL')

  const kpis = useMemo(() => {
    if (!claims) return [{ label: 'Total', value: '0' }, { label: 'Approved', value: '0' }, { label: 'Pending', value: '0' }]
    const total = claims.length
    const approved = claims.filter((c) => c.status === 'APPROVED').length
    const pending = claims.filter((c) => c.status === 'PENDING').length
    return [
      { label: 'Total', value: String(total) },
      { label: 'Approved', value: String(approved) },
      { label: 'Pending', value: String(pending) },
    ]
  }, [claims])

  const filtered = useMemo(() => {
    if (!claims) return []
    if (activeFilter === 'ALL') return claims
    return claims.filter((c) => c.status === activeFilter)
  }, [claims, activeFilter])

  return (
    <View style={styles.root}>
      <BrandBanner eyebrow="Manager" title="All Claims" userName={me?.name ?? ''} />
      <KpiStrip items={kpis} />

      {/* Filter tabs */}
      <View style={styles.tabBar}>
        {CHIPS.map((chip) => {
          const active = chip.key === activeFilter
          return (
            <Pressable
              key={chip.key}
              onPress={() => setActiveFilter(chip.key)}
              style={styles.tab}
            >
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{chip.label}</Text>
              {active ? <View style={styles.tabUnderline} /> : null}
            </Pressable>
          )
        })}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} size="large" />
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>
            {activeFilter === 'ALL' ? 'No team claims yet' : `No ${activeFilter.toLowerCase()} claims`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ExpandableClaimCard
              claim={toClaimLike(item as never)}
              showClaimant
              onPress={() => router.push(`/(app)/(push)/claim-detail/${item.id}` as never)}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.pageBg },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
    paddingHorizontal: space.sm,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.smPlus,
    position: 'relative',
  },
  tabLabel: {
    fontSize: fontSize.meta,
    fontWeight: fontWeight.semibold as '600',
    color: colors.text3,
  },
  tabLabelActive: {
    color: colors.brand,
    fontWeight: fontWeight.bold as '700',
  },
  tabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: space.md,
    right: space.md,
    height: 2,
    backgroundColor: colors.brand,
    borderRadius: 1,
  },
  list: { padding: space.mdPlus },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  emptyText: { fontSize: fontSize.body, color: colors.text3 },
})
