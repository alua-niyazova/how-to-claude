import * as ImageManipulator from 'expo-image-manipulator'
import { supabase } from '@/lib/supabase'
import { trackReceiptUploadFailed, trackApiCallDuration } from '@/lib/observability/events'

const MAX_EDGE = 2000
const JPEG_QUALITY = 0.85
const UPLOAD_TIMEOUT_MS = 30_000

export type UploadResult = {
  url: string
  hash: string
  filename: string
  mimeType: string
}

export async function uploadReceipt(
  localUri: string,
  sourceWidth: number,
  sourceHeight: number,
): Promise<UploadResult> {
  const resizeAction = sourceWidth >= sourceHeight
    ? { resize: { width: MAX_EDGE } }
    : { resize: { height: MAX_EDGE } }

  const resized = await ImageManipulator.manipulateAsync(
    localUri,
    [resizeAction],
    { compress: JPEG_QUALITY, format: ImageManipulator.SaveFormat.JPEG },
  )

  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Not authenticated')

  const form = new FormData()
  form.append(
    'file',
    { uri: resized.uri, name: 'receipt.jpg', type: 'image/jpeg' } as unknown as Blob,
  )

  const base = process.env.EXPO_PUBLIC_API_BASE_URL
  if (!base) throw new Error('EXPO_PUBLIC_API_BASE_URL is not configured')

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS)
  const fetchStart = Date.now()

  let res: Response
  try {
    res = await fetch(`${base}/api/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}` },
      body: form,
      signal: controller.signal,
    })
  } catch (err) {
    clearTimeout(timeout)
    if (err instanceof Error && err.name === 'AbortError') {
      trackReceiptUploadFailed('Upload timed out — check your network connection', undefined, 'image/jpeg')
      throw new Error('Upload timed out — check your network connection')
    }
    trackReceiptUploadFailed(err instanceof Error ? err.message : 'unknown', undefined, 'image/jpeg')
    throw err
  }
  clearTimeout(timeout)

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    trackReceiptUploadFailed(`HTTP ${res.status}: ${text || res.statusText}`, undefined, 'image/jpeg')
    throw new Error(`Upload failed (${res.status}): ${text || res.statusText}`)
  }
  trackApiCallDuration('/api/upload', Date.now() - fetchStart, res.status)
  return (await res.json()) as UploadResult
}
