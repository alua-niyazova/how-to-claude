import { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { Text } from '@/components/Text'
import { useRouter } from 'expo-router'
import { type ClaimStatus } from '@expense/shared/status'
import { ExpandableClaimCard, type ClaimLike } from '@/components/ui/ExpandableClaimCard'
import { KpiStrip } from '@/components/ui/KpiStrip'
import { BrandBanner } from '@/components/ui/BrandBanner'
import { useFinanceFeed } from '@/lib/queries/claims'
import { useActiveCategories } from '@/lib/queries/categories'
import { useCurrentAppUser } from '@/lib/queries/me'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'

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
  category_id?: string | null
}): ClaimLike & { category_id?: string | null } {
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
    category_id: item.category_id,
  }
}

export default function FinanceAllClaims() {
  const router = useRouter()
  const { data: me } = useCurrentAppUser()
  const { data: claims, isLoading } = useFinanceFeed()
  const { data: categories = [] } = useActiveCategories()
  const [activeCat, setActiveCat] = useState<string | null>(null)

  const filtered = useMemo(() => {
    if (!claims) return []
    const mapped = claims.map((c) => toClaimLike(c as never))
    if (!activeCat) return mapped
    return mapped.filter((c) => c.category_id === activeCat)
  }, [claims, activeCat])

  const totalAmount = useMemo(() => {
    if (!claims) return 0
    return claims.reduce((s, c) => s + (c as { amount: number }).amount, 0)
  }, [claims])

  const kpis = useMemo(() => {
    if (!claims) return [{ label: 'Claims', value: '0' }, { label: 'Total', value: 'HK$0' }, { label: 'Showing', value: '0' }]
    return [
      { label: 'Claims', value: String(claims.length) },
      { label: 'Total', value: `HK$${totalAmount.toLocaleString()}` },
      { label: 'Showing', value: String(filtered.length) },
    ]
  }, [claims, totalAmount, filtered.length])

  return (
    <View style={styles.root}>
      <BrandBanner eyebrow="Finance" title="All Claims" userName={me?.name ?? ''} />
      <KpiStrip items={kpis} />

      <View style={styles.chipBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <Pressable
            onPress={() => setActiveCat(null)}
            style={[styles.chip, !activeCat && styles.chipActive]}
          >
            <Text style={[styles.chipLabel, !activeCat && styles.chipLabelActive]}>All</Text>
          </Pressable>
          {categories.map((cat: { id: string; name: string }) => {
            const active = cat.id === activeCat
            return (
              <Pressable
                key={cat.id}
                onPress={() => setActiveCat(active ? null : cat.id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{cat.name}</Text>
              </Pressable>
            )
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} size="large" />
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No claims found</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ExpandableClaimCard
              claim={item}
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
  chipBar: {
    height: 44,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
    justifyContent: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.mdPlus,
  },
  chip: {
    paddingHorizontal: space.smPlus,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.brandLight,
  },
  chipActive: {
    backgroundColor: colors.brand,
  },
  chipLabel: {
    fontSize: fontSize.meta,
    fontWeight: fontWeight.semibold as '600',
    color: colors.brand,
  },
  chipLabelActive: { color: colors.white },
  list: { padding: space.mdPlus },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  emptyText: { fontSize: fontSize.body, color: colors.text3 },
})
