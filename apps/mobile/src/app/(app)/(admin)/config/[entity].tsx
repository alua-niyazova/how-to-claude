import { router, useLocalSearchParams } from 'expo-router'
import { Linking, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { useActiveCategories } from '@/lib/queries/categories'
import { useActivePolicyRules } from '@/lib/queries/policy-rules'
import { useAuditLog } from '@/lib/queries/audit-log'
import { Btn } from '@/components/ui/Btn'
import { Card } from '@/components/ui/Card'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'

const WEB_BASE = process.env.EXPO_PUBLIC_WEB_BASE_URL ?? ''

export default function EntityList() {
  const { entity } = useLocalSearchParams<{ entity: string }>()
  const { data: categories = [] } = useActiveCategories()
  const { data: rules = [] } = useActivePolicyRules()
  const { data: auditRows = [] } = useAuditLog({ limit: 50 })

  let rows: { id: string; label: string; sub?: string }[] = []
  if (entity === 'categories') {
    rows = categories.map(
      (c: { id: string; name: string; is_active: boolean }) => ({
        id: c.id,
        label: c.name,
        sub: c.is_active ? 'Active' : 'Inactive',
      }),
    )
  } else if (entity === 'policy-rules') {
    rows = rules.map(
      (r: { id: string; name: string; rule_type: string }) => ({
        id: r.id,
        label: r.name,
        sub: r.rule_type,
      }),
    )
  } else if (entity === 'audit-log') {
    rows = auditRows.map(
      (r: { id: string; action: string; created_at: string }) => ({
        id: r.id,
        label: r.action,
        sub: new Date(r.created_at).toLocaleString(),
      }),
    )
  }

  const entityLabel =
    entity === 'policy-rules'
      ? 'Approval rules'
      : entity === 'audit-log'
        ? 'Audit log'
        : (entity ?? '').charAt(0).toUpperCase() + (entity ?? '').slice(1)

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.back} onPress={() => router.back()}>
          ‹ Back
        </Text>
        <Text style={styles.title}>{entityLabel}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Eyebrow>
          {rows.length} record{rows.length === 1 ? '' : 's'}
        </Eyebrow>
        <Card>
          {rows.length === 0 ? (
            <Text style={styles.empty}>Nothing to show.</Text>
          ) : (
            rows.map((row, i) => (
              <View key={row.id} style={[styles.row, i > 0 && styles.divider]}>
                <Text style={styles.label}>{row.label}</Text>
                {row.sub ? <Text style={styles.sub}>{row.sub}</Text> : null}
              </View>
            ))
          )}
        </Card>
        {entity !== 'audit-log' && (
          <Btn
            variant="secondary"
            onPress={() => Linking.openURL(`${WEB_BASE}/admin/${entity}`)}
          >
            Manage on web →
          </Btn>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.pageBg },
  header: {
    backgroundColor: colors.brandNav,
    paddingTop: 56,
    paddingBottom: space.md,
    paddingHorizontal: space.mdPlus,
  },
  back: { color: 'rgba(255,255,255,0.8)', fontSize: fontSize.bodyLg },
  title: {
    color: colors.white,
    fontSize: fontSize.bannerTitle,
    fontWeight: fontWeight.heavy as '800',
    marginTop: 4,
  },
  scroll: { padding: space.md, gap: space.md, paddingBottom: 100 },
  empty: {
    fontSize: fontSize.body,
    color: colors.text2,
    textAlign: 'center',
    padding: space.md,
  },
  row: { paddingVertical: space.smPlus },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderSoft,
  },
  label: {
    fontSize: fontSize.bodyLg,
    color: colors.text1,
    fontWeight: fontWeight.semibold as '600',
  },
  sub: { fontSize: fontSize.meta, color: colors.text2, marginTop: 2 },
})
