import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'expo-router'
import type { Permission } from '@expense/shared/permissions'
import { usePermissions } from './usePermissions'

/**
 * Renders children iff the user holds `permission`. Otherwise navigates back to
 * the personal landing screen. Used by each role workspace's _layout.tsx.
 */
export function PermissionGate({ permission, children }: { permission: Permission; children: ReactNode }) {
  const router = useRouter()
  const { has } = usePermissions()
  const allowed = has(permission)

  useEffect(() => {
    if (!allowed) router.replace('/(app)/(personal)/my-claims' as never)
  }, [allowed, router])

  if (!allowed) return null
  return <>{children}</>
}
