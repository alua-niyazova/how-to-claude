'use client'

import { useEffect } from 'react'
import posthog from 'posthog-js'

interface IdentifyUserProps {
  userId: string
  primaryRole: string
  department: string
}

export function IdentifyUser({ userId, primaryRole, department }: IdentifyUserProps) {
  useEffect(() => {
    if (posthog.__loaded) {
      posthog.identify(userId, { primary_role: primaryRole, department })
    }
    return () => {
      if (posthog.__loaded) posthog.reset()
    }
  }, [userId, primaryRole, department])

  return null
}
