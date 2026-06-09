import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'
import type { Permission } from '@expense/shared/permissions'
import { getPermissionsFromUser } from '@expense/shared/permissions'
import { defaultRouteFor } from '@/lib/auth/route-priority'

const PUBLIC_ROUTES = [
  /^\/login$/,
  /^\/set-password$/,
  /^\/reset-password$/,
  /^\/api\/auth\//,
  /^\/api\/health$/,
  /^\/api\/load-test\//,
]

const PERMISSION_ROUTES: { pattern: RegExp; permission: Permission }[] = [
  { pattern: /^\/api\/upload$/,         permission: 'CLAIM_SUBMIT' },
  { pattern: /^\/api\/export\/csv$/,    permission: 'FINANCE_EXPORT' },
  { pattern: /^\/claims\/[^/]+\/edit$/, permission: 'CLAIM_SUBMIT' },
  { pattern: /^\/claims/,               permission: 'CLAIM_SUBMIT' },
  { pattern: /^\/approvals/,            permission: 'CLAIM_APPROVE' },
  { pattern: /^\/team/,                 permission: 'CLAIM_APPROVE' },
  { pattern: /^\/finance/,              permission: 'CLAIM_VIEW_APPROVED_ALL' },
  { pattern: /^\/admin/,                permission: 'USER_MANAGE' },
]

const RECEIPT_ROUTE = /^\/api\/receipts\//
const RECEIPT_PERMISSIONS: Permission[] = ['CLAIM_SUBMIT', 'CLAIM_APPROVE', 'CLAIM_VIEW_APPROVED_ALL']

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isPublic = PUBLIC_ROUTES.some((r) => r.test(pathname))

  const { supabaseResponse, user } = await updateSession(request)
  if (isPublic) return supabaseResponse

  if (!user) {
    const hasBearer = request.headers.get('authorization')?.startsWith('Bearer ')
    const hasQueryToken = request.nextUrl.searchParams.has('token')
    if ((hasBearer || hasQueryToken) && pathname.startsWith('/api/')) {
      return supabaseResponse
    }
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    loginUrl.searchParams.set('redirectTo', pathname)
    return NextResponse.redirect(loginUrl)
  }

  const permissions = getPermissionsFromUser(user)
  const requiresPasswordChange = user.app_metadata?.requiresPasswordChange === true

  if (requiresPasswordChange && pathname !== '/set-password') {
    const setPasswordUrl = request.nextUrl.clone()
    setPasswordUrl.pathname = '/set-password'
    return NextResponse.redirect(setPasswordUrl)
  }

  if (RECEIPT_ROUTE.test(pathname)) {
    if (!RECEIPT_PERMISSIONS.some((p) => permissions.includes(p))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return supabaseResponse
  }

  for (const { pattern, permission } of PERMISSION_ROUTES) {
    if (pattern.test(pathname)) {
      if (!permissions.includes(permission)) {
        if (pathname.startsWith('/api/')) {
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }
        const homeUrl = request.nextUrl.clone()
        homeUrl.pathname = defaultRouteFor(permissions)
        return NextResponse.redirect(homeUrl)
      }
      break
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
