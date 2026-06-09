'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Permission } from '@expense/shared/permissions'
import { getPermissionsFromUser } from '@expense/shared/permissions'

export function useHasPermission(perm: Permission): boolean {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      setOk(getPermissionsFromUser(data.user).includes(perm))
    })
  }, [perm])
  return ok
}
