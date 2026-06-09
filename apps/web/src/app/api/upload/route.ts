import { createHash, randomUUID } from 'crypto'
import { NextResponse } from 'next/server'
import { put } from '@vercel/blob'
import { checkRateLimit } from '@/lib/utils/rate-limit'
import { requirePermissionFromRequest } from '@/lib/auth/api-permissions'

const MAX_SIZE = 10 * 1024 * 1024 // 10MB

const ALLOWED_TYPES: Record<string, { ext: string; magic: (b: Uint8Array) => boolean }> = {
  'image/jpeg': {
    ext: '.jpg',
    magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  'image/png': {
    ext: '.png',
    magic: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  },
  'image/webp': {
    ext: '.webp',
    magic: (b) =>
      b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
  'application/pdf': {
    ext: '.pdf',
    magic: (b) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46,
  },
}

export async function POST(request: Request) {
  let supabase: Awaited<ReturnType<typeof requirePermissionFromRequest>>['supabase']
  let actor: Awaited<ReturnType<typeof requirePermissionFromRequest>>['actor']
  try {
    ({ supabase, actor } = await requirePermissionFromRequest(request, 'CLAIM_SUBMIT'))
  } catch (e) {
    const unauthenticated = (e as Error).message === 'Unauthenticated'
    return NextResponse.json(
      { error: unauthenticated ? 'Unauthenticated' : 'Forbidden' },
      { status: unauthenticated ? 401 : 403 }
    )
  }

  const withinLimit = await checkRateLimit(supabase, actor.id, 'RECEIPT_UPLOAD', 50)
  if (!withinLimit) {
    return NextResponse.json({ error: 'Upload limit exceeded (50/hour)' }, { status: 429 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 })
  }

  const file = formData.get('file') as File | null
  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  }

  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: 'File exceeds 10MB limit' }, { status: 400 })
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const bytes = new Uint8Array(buffer)

  const mimeType = file.type
  const typeConfig = ALLOWED_TYPES[mimeType]
  if (!typeConfig || !typeConfig.magic(bytes)) {
    return NextResponse.json(
      { error: 'Invalid file type. Allowed: JPEG, PNG, WebP, PDF' },
      { status: 400 }
    )
  }

  const hash = createHash('sha256').update(buffer).digest('hex')
  const filename = randomUUID() + typeConfig.ext

  const blob = await put(filename, buffer, {
    access: 'private',
    contentType: mimeType,
  })

  return NextResponse.json({
    url: blob.url,
    hash,
    filename,
    mimeType,
  })
}
