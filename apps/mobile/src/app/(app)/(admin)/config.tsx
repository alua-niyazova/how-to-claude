import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native'
import { Text } from '@/components/Text'
import { formatHKD } from '@expense/shared/formatters'
import { useCurrentAppUser } from '@/lib/queries/me'
import { useAllUsers, useAllCategories, useAllDepartments, useAllPolicies } from '@/lib/queries/admin'
import { BrandBanner } from '@/components/ui/BrandBanner'
import { Avatar } from '@/components/ui/Avatar'
import { Card } from '@/components/ui/Card'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'

type ConfigView = 'users' | 'categories' | 'departments' | 'policies'

const TABS: { key: ConfigView; label: string }[] = [
  { key: 'users', label: 'Users' },
  { key: 'categories', label: 'Categories' },
  { key: 'departments', label: 'Depts' },
  { key: 'policies', label: 'Policies' },
]

export default function Config() {
  const { data: me } = useCurrentAppUser()
  const { data: users = [] } = useAllUsers()
  const { data: categories = [] } = useAllCategories()
  const { data: departments = [] } = useAllDepartments()
  const { data: policies = [] } = useAllPolicies()
  const [view, setView] = useState<ConfigView>('users')

  const meta = useMemo(() => {
    const activeInactive = (items: { is_active: boolean }[]) => {
      const a = items.filter((i) => i.is_active).length
      const ia = items.filter((i) => !i.is_active).length
      return `${a} active · ${ia} inactive`
    }
    switch (view) {
      case 'users': return activeInactive(users as { is_active: boolean }[])
      case 'categories': return activeInactive(categories as { is_active: boolean }[])
      case 'departments': return activeInactive(departments as { is_active: boolean }[])
      case 'policies': return `${policies.length} rules · all active`
    }
  }, [view, users, categories, departments, policies])

  return (
    <View style={styles.root}>
      <BrandBanner eyebrow="System Administration" title="Config" userName={me?.name ?? '?'} />

      {/* Underline tabs — same style as My Claims */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <Pressable
            key={tab.key}
            onPress={() => setView(tab.key)}
            style={styles.tab}
          >
            <Text style={[styles.tabLabel, view === tab.key && styles.tabLabelActive]}>
              {tab.label}
            </Text>
            {view === tab.key ? <View style={styles.tabUnderline} /> : null}
          </Pressable>
        ))}
      </View>

      {/* Meta line + desktop notice */}
      <View style={styles.metaRow}>
        <Text style={styles.metaText}>{meta.toUpperCase()}</Text>
      </View>

      {/* Entity list */}
      <ScrollView contentContainerStyle={styles.listScroll}>
        <View style={styles.desktopNotice}>
          <Text style={styles.desktopNoticeText}>
            Read-only on mobile. To add or edit, open on desktop.
          </Text>
        </View>

        {view === 'users' && <UsersList users={users} />}
        {view === 'categories' && <CategoriesList categories={categories} />}
        {view === 'departments' && <DepartmentsList departments={departments} />}
        {view === 'policies' && <PoliciesList policies={policies} />}
      </ScrollView>
    </View>
  )
}

type StatusFilter = 'all' | 'active' | 'inactive'

function UsersList({ users }: { users: unknown[] }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const typedUsers = users as { id: string; name: string; email: string; is_active: boolean; department: { name: string } | null }[]

  const filtered = useMemo(() => {
    let result = typedUsers
    if (search) {
      const q = search.toLowerCase()
      result = result.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
    }
    if (statusFilter === 'active') result = result.filter((u) => u.is_active)
    if (statusFilter === 'inactive') result = result.filter((u) => !u.is_active)
    return result
  }, [typedUsers, search, statusFilter])

  return (
    <>
      <View style={styles.searchBar}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name or email..."
          placeholderTextColor={colors.text3}
          style={styles.searchInput}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>
      <View style={styles.filterRow}>
        {(['all', 'active', 'inactive'] as StatusFilter[]).map((f) => (
          <Pressable
            key={f}
            onPress={() => setStatusFilter(f)}
            style={[styles.filterChip, statusFilter === f && styles.filterChipActive]}
          >
            <Text style={[styles.filterChipLabel, statusFilter === f && styles.filterChipLabelActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>
      <Card>
        {filtered.map((u, i) => (
          <View key={u.id} style={[styles.row, i > 0 && styles.rowBorder]}>
            <Avatar name={u.name} size={36} />
            <View style={styles.rowContent}>
              <View style={styles.rowTitleRow}>
                <Text style={styles.rowTitle}>{u.name}</Text>
                {!u.is_active && <InactivePill />}
              </View>
              <Text style={styles.rowSub} numberOfLines={1}>
                {u.email} · {(u.department as { name: string } | null)?.name ?? '—'}
              </Text>
            </View>
          </View>
        ))}
        {filtered.length === 0 && (
          <Text style={styles.empty}>
            {search ? 'No matching users.' : 'No users.'}
          </Text>
        )}
      </Card>
    </>
  )
}

function CategoriesList({ categories }: { categories: unknown[] }) {
  return (
    <Card>
      {(categories as { id: string; name: string; description: string | null; is_active: boolean }[]).map((c, i) => (
        <View key={c.id} style={[styles.row, i > 0 && styles.rowBorder]}>
          <View style={styles.rowContent}>
            <View style={styles.rowTitleRow}>
              <Text style={styles.rowTitle}>{c.name}</Text>
              {!c.is_active && <InactivePill />}
            </View>
            {c.description && <Text style={styles.rowSub} numberOfLines={1}>{c.description}</Text>}
          </View>
        </View>
      ))}
    </Card>
  )
}

function DepartmentsList({ departments }: { departments: unknown[] }) {
  return (
    <Card>
      {(departments as { id: string; name: string; is_active: boolean }[]).map((d, i) => (
        <View key={d.id} style={[styles.row, i > 0 && styles.rowBorder]}>
          <View style={styles.rowContent}>
            <View style={styles.rowTitleRow}>
              <Text style={styles.rowTitle}>{d.name}</Text>
              {!d.is_active && <InactivePill />}
            </View>
          </View>
        </View>
      ))}
      {departments.length === 0 && <Text style={styles.empty}>No departments.</Text>}
    </Card>
  )
}

function PoliciesList({ policies }: { policies: unknown[] }) {
  return (
    <>
      <View style={styles.policyWarning}>
        <Text style={styles.policyWarningText}>
          Policy changes apply to all new submissions. Existing claims are not affected.
        </Text>
      </View>
      <Card>
        {(policies as { id: string; name: string; type: string; max_amount: number | null; category: { name: string } | null }[]).map((p, i) => (
          <View key={p.id} style={[styles.row, i > 0 && styles.rowBorder]}>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>{p.name}</Text>
              <Text style={styles.rowSub} numberOfLines={1}>
                {p.type} · {(p.category as { name: string } | null)?.name ?? 'All'}
              </Text>
            </View>
            {p.max_amount != null && (
              <Text style={styles.rowValue}>{formatHKD(p.max_amount)}</Text>
            )}
          </View>
        ))}
      </Card>
    </>
  )
}

function InactivePill() {
  return (
    <View style={styles.inactivePill}>
      <Text style={styles.inactiveText}>INACTIVE</Text>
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
  metaRow: {
    paddingHorizontal: space.mdPlus,
    paddingTop: space.smPlus,
    paddingBottom: space.xs,
  },
  metaText: {
    fontSize: 11.5,
    fontWeight: fontWeight.bold as '700',
    color: colors.text3,
    letterSpacing: 0.4,
  },
  desktopNotice: {
    backgroundColor: colors.brandLight,
    borderRadius: radius.button,
    padding: space.smPlus,
    marginBottom: space.smPlus,
  },
  desktopNoticeText: {
    fontSize: fontSize.meta,
    color: colors.brand,
    fontWeight: fontWeight.semibold as '600',
    textAlign: 'center',
  },
  listScroll: { paddingHorizontal: space.mdPlus, paddingBottom: 100, paddingTop: space.sm },
  searchBar: {
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.borderNeutral,
    paddingHorizontal: space.smPlus,
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  searchInput: {
    fontSize: fontSize.body,
    color: colors.text1,
  },
  filterRow: {
    flexDirection: 'row',
    gap: space.sm,
    marginBottom: space.smPlus,
  },
  filterChip: {
    paddingHorizontal: space.smPlus,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.brandLight,
  },
  filterChipActive: {
    backgroundColor: colors.brand,
  },
  filterChipLabel: {
    fontSize: fontSize.meta,
    fontWeight: fontWeight.semibold as '600',
    color: colors.brand,
  },
  filterChipLabelActive: {
    color: colors.white,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.smPlus,
    paddingVertical: space.smPlus,
    paddingHorizontal: space.md,
  },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSoft },
  rowContent: { flex: 1, minWidth: 0 },
  rowTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  rowTitle: { fontSize: 13.5, fontWeight: fontWeight.bold as '700', color: colors.text1 },
  rowSub: { fontSize: 11.5, color: colors.text3, marginTop: 2 },
  rowValue: { fontSize: 12.5, fontWeight: fontWeight.bold as '700', color: colors.text1, textAlign: 'right' },
  inactivePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.draftBg,
  },
  inactiveText: {
    fontSize: 9.5,
    fontWeight: fontWeight.bold as '700',
    color: colors.text3,
    letterSpacing: 0.6,
  },
  policyWarning: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    padding: space.smPlus,
    marginBottom: space.sm,
  },
  policyWarningText: { fontSize: 12, color: '#92400E', lineHeight: 18 },
  empty: { textAlign: 'center', color: colors.text3, fontSize: fontSize.body, padding: space.md },
})
