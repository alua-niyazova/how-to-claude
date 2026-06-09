import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { getPermissionsFromUser, type Permission } from '@expense/shared/permissions'
import { supabase } from '@/lib/supabase'
import { identifyPostHogUser, resetPostHogUser } from '@/lib/observability/posthog'

/**
 * AuthContext — single source of truth for mobile auth state.
 *
 * Note on `requiresPasswordChange` clearance: web clears the flag via the
 * service-role admin client (see apps/web/src/app/actions/auth.ts ::
 * completePasswordChange). Mobile cannot do this — admin client lives
 * server-only. After `setNewPassword`, we call `refreshSession()` to get a
 * fresh JWT, but the app_metadata.requiresPasswordChange flag may persist
 * until the user re-signs-in or until a web-side admin clears it.
 */
type SignInResult = { error: string } | { requiresPasswordChange: boolean }

interface AuthContextValue {
  session: Session | null
  user: User | null
  permissions: Permission[]
  loading: boolean
  requiresPasswordChange: boolean
  signIn: (email: string, password: string) => Promise<SignInResult>
  signOut: () => Promise<void>
  setNewPassword: (password: string) => Promise<{ error?: string }>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function identifyUser(user: User) {
  const perms = getPermissionsFromUser(user)
  const role = perms[0] ?? 'employee'
  identifyPostHogUser(user.id, { primary_role: role })
}

function clearUser() {
  resetPostHogUser()
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session)
      setUser(data.session?.user ?? null)
      if (data.session?.user) identifyUser(data.session.user)
      setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setUser(newSession?.user ?? null)
      if (newSession?.user) {
        identifyUser(newSession.user)
      } else {
        clearUser()
      }
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string): Promise<SignInResult> => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: error.message }
    const requiresPasswordChange = data.user?.app_metadata?.requiresPasswordChange === true
    return { requiresPasswordChange }
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const setNewPassword = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return { error: error.message }
    await supabase.auth.refreshSession()
    return {}
  }, [])

  const permissions = getPermissionsFromUser(user)
  const requiresPasswordChange = user?.app_metadata?.requiresPasswordChange === true

  return (
    <AuthContext.Provider
      value={{ session, user, permissions, loading, requiresPasswordChange, signIn, signOut, setNewPassword }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
