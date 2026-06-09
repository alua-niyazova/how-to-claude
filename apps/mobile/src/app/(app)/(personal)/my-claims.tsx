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
import { HeaderIconBtn } from '@/components/ui/HeaderIconBtn'
import { KpiStrip } from '@/components/ui/KpiStrip'
import { PageHeader } from '@/components/ui/PageHeader'
import { useMyClaims } from '@/lib/queries/claims'
import { useCurrentAppUser } from '@/lib/queries/me'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'

type FilterTab = 'ALL' | 'PENDING' | 'APPROVED' | 'DRAFT' | 'REJECTED'

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'DRAFT', label: 'Drafts' },
  { key: 'REJECTED', label: 'Rejected' },
]

function PlusIcon() {
  return <Text style={styles.plus}>+</Text>
}

function toClaimLike(item: { id: string; status: string; amount: number; description?: string | null; created_at: string; categories?: { name: string } | null; receipt_url?: string | null; rejection_reason?: string | null }): ClaimLike {
  return {
    id: item.id,
    status: item.status.toLowerCase() as ClaimStatus,
    total_hkd: item.amount,
    description: item.description,
    created_at: item.created_at,
    category_name: (item.categories as { name: string } | null)?.name ?? undefined,
    receipt_blob_id: item.receipt_url,
    rejection_reason: item.rejection_reason,
  }
}

export default function MyClaimsScreen() {
  const router = useRouter()
  const { data: me } = useCurrentAppUser()
  const { data: claims, isLoading } = useMyClaims()
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL')

  const kpis = useMemo(() => {
    if (!claims) return [{ label: 'Pending', value: '0' }, { label: 'Approved', value: '0' }, { label: 'Drafts', value: '0' }]
    const pending = claims.filter((c) => c.status === 'PENDING').length
    const approved = claims.filter((c) => c.status === 'APPROVED').length
    const drafts = claims.filter((c) => c.status === 'DRAFT').length
    return [
      { label: 'Pending', value: String(pending) },
      { label: 'Approved', value: String(approved) },
      { label: 'Drafts', value: String(drafts) },
    ]
  }, [claims])

  const filtered = useMemo(() => {
    if (!claims) return []
    if (activeTab === 'ALL') return claims
    return claims.filter((c) => c.status === activeTab)
  }, [claims, activeTab])

  return (
    <View style={styles.root}>
      <PageHeader
        title="My Claims"
        eyebrow="Personal"
        userName={me?.name ?? ''}
        trailing={
          <HeaderIconBtn
            icon={<PlusIcon />}
            onPress={() => router.push('/(app)/(push)/new-claim' as never)}
            onDark
            accessibilityLabel="New claim"
          />
        }
      />
      <KpiStrip items={kpis} />

      {/* Filter tabs */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <Pressable
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            style={styles.tab}
          >
            <Text
              style={[
                styles.tabLabel,
                activeTab === tab.key && styles.tabLabelActive,
              ]}
            >
              {tab.label}
            </Text>
            {activeTab === tab.key ? <View style={styles.tabUnderline} /> : null}
          </Pressable>
        ))}
      </View>

      {/* Claims list */}
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} size="large" />
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>
            {activeTab === 'ALL' ? 'No claims yet' : `No ${activeTab.toLowerCase()} claims`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ExpandableClaimCard
              claim={toClaimLike(item)}
              showClaimant={false}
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
  plus: { color: colors.white, fontSize: fontSize.hero, fontWeight: fontWeight.bold as '700', lineHeight: 24 },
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
  list: {
    padding: space.mdPlus,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  emptyText: {
    fontSize: fontSize.body,
    color: colors.text3,
  },
})
