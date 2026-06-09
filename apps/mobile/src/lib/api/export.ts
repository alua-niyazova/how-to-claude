import { File, Paths, Directory } from 'expo-file-system/next'
import { supabase } from '@/lib/supabase'

export interface ExportFilters {
  dateFrom: string
  dateTo: string
  categoryId?: string
  departmentId?: string
}

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL ?? ''

export async function fetchExportPreview(filters: ExportFilters): Promise<{
  totalClaims: number
  totalAmount: number
}> {
  let query = supabase
    .from('expense_claims')
    .select('amount')
    .eq('status', 'APPROVED')
    .gte('expense_date', filters.dateFrom)
    .lte('expense_date', filters.dateTo)

  if (filters.categoryId) {
    query = query.eq('category_id', filters.categoryId)
  }

  const { data, error } = await query
  if (error) throw error
  const rows = data ?? []
  return {
    totalClaims: rows.length,
    totalAmount: rows.reduce((s, r) => s + r.amount, 0),
  }
}

export async function downloadExport(filters: ExportFilters): Promise<string> {
  const { data: session } = await supabase.auth.getSession()
  const token = session.session?.access_token
  if (!token) throw new Error('Not signed in')

  const params = new URLSearchParams({
    date_from: filters.dateFrom,
    date_to: filters.dateTo,
    status: 'APPROVED',
  })
  if (filters.categoryId) params.set('category_id', filters.categoryId)
  if (filters.departmentId) params.set('department_id', filters.departmentId)

  const url = `${API_BASE}/api/export/csv?${params.toString()}`
  const filename = `claims-export-${new Date().toISOString().slice(0, 10)}.csv`

  const exportDir = new Directory(Paths.cache, 'exports')
  if (!exportDir.exists) exportDir.create({ intermediates: true })

  const dest = new File(exportDir, filename)

  const result = await File.downloadFileAsync(url, dest, {
    headers: { Authorization: `Bearer ${token}` },
    idempotent: true,
  })

  if (!result.exists) throw new Error('Download failed')
  return result.uri
}
