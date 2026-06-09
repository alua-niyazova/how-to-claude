import { File, Paths, Directory } from 'expo-file-system/next'
import { supabase } from '@/lib/supabase'

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL

export function getReceiptUrl(claimId: string): string {
  return `${API_BASE}/api/receipts/${claimId}`
}

export async function fetchReceiptDataUri(claimId: string): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Not authenticated')

  const cacheDir = new Directory(Paths.cache, 'receipts')
  if (!cacheDir.exists) cacheDir.create({ intermediates: true })

  const dest = new File(cacheDir, claimId)

  const downloaded = await File.downloadFileAsync(
    `${API_BASE}/api/receipts/${claimId}`,
    dest,
    {
      headers: { Authorization: `Bearer ${session.access_token}` },
      idempotent: true,
    },
  )

  return downloaded.uri
}
