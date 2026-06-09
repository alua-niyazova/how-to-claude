import { useCallback, useEffect, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import * as Sharing from 'expo-sharing'
import { formatHKD } from '@expense/shared/formatters'
import { useActiveCategories } from '@/lib/queries/categories'
import { useActiveDepartments } from '@/lib/queries/departments'
import { useCurrentAppUser } from '@/lib/queries/me'
import { BrandBanner } from '@/components/ui/BrandBanner'
import { Btn } from '@/components/ui/Btn'
import { Card } from '@/components/ui/Card'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { FieldLabel } from '@/components/ui/FieldLabel'
import { Input } from '@/components/ui/Input'
import { Select, type SelectOption } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { downloadExport, fetchExportPreview, type ExportFilters } from '@/lib/api/export'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'

function defaultFrom(): string {
  const d = new Date()
  d.setUTCDate(1)
  return `${String(d.getUTCDate()).padStart(2, '0')} / ${String(d.getUTCMonth() + 1).padStart(2, '0')} / ${d.getUTCFullYear()}`
}

function defaultTo(): string {
  const d = new Date()
  return `${String(d.getUTCDate()).padStart(2, '0')} / ${String(d.getUTCMonth() + 1).padStart(2, '0')} / ${d.getUTCFullYear()}`
}

function displayToIso(display: string): string {
  const parts = display.replace(/\s/g, '').split('/')
  if (parts.length !== 3) return new Date().toISOString().slice(0, 10)
  const [dd, mm, yyyy] = parts
  return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`
}

export default function ExportScreen() {
  const { data: me } = useCurrentAppUser()
  const { data: categories = [] } = useActiveCategories()
  const { data: departments = [] } = useActiveDepartments()
  const toast = useToast()

  const [dateFrom, setDateFrom] = useState(defaultFrom)
  const [dateTo, setDateTo] = useState(defaultTo)
  const [categoryId, setCategoryId] = useState<string | undefined>(undefined)
  const [departmentId, setDepartmentId] = useState<string | undefined>(undefined)
  const [pending, setPending] = useState(false)
  const [preview, setPreview] = useState<{ totalClaims: number; totalAmount: number } | null>(null)

  const filters: ExportFilters = {
    dateFrom: displayToIso(dateFrom),
    dateTo: displayToIso(dateTo),
    categoryId,
    departmentId,
  }

  const loadPreview = useCallback(async () => {
    try {
      const p = await fetchExportPreview(filters)
      setPreview(p)
    } catch {
      setPreview(null)
    }
  }, [filters.dateFrom, filters.dateTo, filters.categoryId, filters.departmentId])

  useEffect(() => {
    loadPreview()
  }, [loadPreview])

  const categoryOptions: SelectOption[] = [
    { label: 'All categories', value: '__all__' },
    ...categories.map((c: { id: string; name: string }) => ({ label: c.name, value: c.id })),
  ]

  const departmentOptions: SelectOption[] = [
    { label: 'All departments', value: '__all__' },
    ...departments.map((d: { id: string; name: string }) => ({ label: d.name, value: d.id })),
  ]

  const selectedCatLabel = categoryId
    ? categories.find((c: { id: string }) => c.id === categoryId)?.name ?? 'All categories'
    : 'All categories'
  const selectedDeptLabel = departmentId
    ? departments.find((d: { id: string }) => d.id === departmentId)?.name ?? 'All departments'
    : 'All departments'

  const onSubmit = async () => {
    setPending(true)
    try {
      const fileUri = await downloadExport(filters)
      const canShare = await Sharing.isAvailableAsync()
      if (canShare) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export claims CSV',
        })
      } else {
        toast.show('success', 'CSV saved to device')
      }
    } catch (err) {
      toast.show('error', String((err as Error).message ?? err))
    } finally {
      setPending(false)
    }
  }

  return (
    <View style={styles.root}>
      <BrandBanner eyebrow="Finance · Export" title="Export to CSV" userName={me?.name ?? '?'} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card padding="loose">
          <Text style={styles.subtitle}>Download a filtered list of approved claims.</Text>

          <View style={styles.fieldGap}>
            <FieldLabel>Category</FieldLabel>
            <Select
              value={categoryId ?? '__all__'}
              options={categoryOptions}
              onChange={(v) => setCategoryId(v === '__all__' ? undefined : v)}
              placeholder="All categories"
            />
          </View>

          <View style={styles.fieldGap}>
            <FieldLabel>Department</FieldLabel>
            <Select
              value={departmentId ?? '__all__'}
              options={departmentOptions}
              onChange={(v) => setDepartmentId(v === '__all__' ? undefined : v)}
              placeholder="All departments"
            />
          </View>

          <View style={styles.dateRow}>
            <View style={styles.dateField}>
              <FieldLabel>From</FieldLabel>
              <Input value={dateFrom} onChangeText={setDateFrom} placeholder="DD / MM / YYYY" />
            </View>
            <View style={styles.dateField}>
              <FieldLabel>To</FieldLabel>
              <Input value={dateTo} onChangeText={setDateTo} placeholder="DD / MM / YYYY" />
            </View>
          </View>
        </Card>

        <Eyebrow>Preview</Eyebrow>
        <Card>
          <PreviewRow label="Date range" value={`${dateFrom} → ${dateTo}`} />
          <PreviewRow label="Category" value={selectedCatLabel} />
          <PreviewRow label="Department" value={selectedDeptLabel} />
          <PreviewRow label="Status" value="Approved only" />
          <PreviewRow label="Total claims" value={preview ? String(preview.totalClaims) : '—'} />
          <PreviewRow label="Total amount" value={preview ? formatHKD(preview.totalAmount) : '—'} />
        </Card>

        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            ⓘ  Approved claims only · Rate-limited to 10 exports per hour
          </Text>
        </View>

        <Btn onPress={onSubmit} pending={pending} pendingLabel="Downloading...">
          ↓  Download CSV
        </Btn>
      </ScrollView>
    </View>
  )
}

function PreviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.previewRow}>
      <Text style={styles.previewLabel}>{label}</Text>
      <Text style={styles.previewValue}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.pageBg },
  scroll: { padding: space.md, gap: space.md, paddingBottom: 100 },
  subtitle: {
    fontSize: fontSize.body,
    color: colors.text2,
    marginBottom: space.mdPlus,
  },
  fieldGap: { marginBottom: space.smPlus },
  dateRow: { flexDirection: 'row', gap: space.smPlus },
  dateField: { flex: 1 },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSoft,
  },
  previewLabel: {
    fontSize: fontSize.body,
    color: colors.text2,
  },
  previewValue: {
    fontSize: fontSize.body,
    color: colors.text1,
    fontWeight: fontWeight.semibold as '600',
  },
  notice: {
    paddingVertical: space.sm,
    paddingHorizontal: space.smPlus,
  },
  noticeText: {
    fontSize: fontSize.meta,
    color: colors.text3,
  },
})
