import { describe, it, expect, vi, afterEach } from 'vitest'
import { createMockSupabase } from '@shared-test/test-helpers/mock-supabase'

// Hoist mocks so the module-under-test reads them
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))
vi.mock('@supabase/supabase-js', async () => {
  const actual = await vi.importActual<typeof import('@supabase/supabase-js')>(
    '@supabase/supabase-js'
  )
  return { ...actual, createClient: vi.fn() }
})

/**
 * The shared `createMockSupabase` helper doesn't ship an `.auth` shim, so we
 * attach one ourselves. This mirrors the chained-builder approach the helper
 * already uses for `.from(...)`.
 */
function withAuthGetUser(
  client: ReturnType<typeof createMockSupabase>,
  response: { data: { user: unknown }; error: unknown }
): ReturnType<typeof createMockSupabase> {
  // @ts-expect-error — extending the mock at runtime is intentional
  client.auth = { getUser: vi.fn().mockResolvedValue(response) }
  return client
}

describe('getSupabaseUserFromRequest', () => {
  afterEach(() => vi.clearAllMocks())

  it('uses the cookie session when no Authorization header is present', async () => {
    const { createClient: serverCreateClient } = await import('@/lib/supabase/server')
    const cookieClient = withAuthGetUser(createMockSupabase(), {
      data: { user: { id: 'auth-user-1', app_metadata: {} } },
      error: null,
    })
    vi.mocked(serverCreateClient).mockResolvedValue(cookieClient as never)

    const { getSupabaseUserFromRequest } = await import('@/lib/supabase/api-auth')
    const result = await getSupabaseUserFromRequest(new Request('https://x.invalid/'))

    expect(result.user.id).toBe('auth-user-1')
    expect(serverCreateClient).toHaveBeenCalledOnce()
  })

  it('uses the Bearer token when Authorization header is present', async () => {
    const { createClient: jsCreateClient } = await import('@supabase/supabase-js')
    const bearerClient = withAuthGetUser(createMockSupabase(), {
      data: { user: { id: 'auth-user-2', app_metadata: {} } },
      error: null,
    })
    vi.mocked(jsCreateClient).mockReturnValue(bearerClient as never)

    const { getSupabaseUserFromRequest } = await import('@/lib/supabase/api-auth')
    const result = await getSupabaseUserFromRequest(
      new Request('https://x.invalid/', {
        headers: { authorization: 'Bearer fake.jwt.token' },
      })
    )

    expect(result.user.id).toBe('auth-user-2')
    // The Bearer-aware client was created with the token attached
    const callArgs = vi.mocked(jsCreateClient).mock.calls[0]
    expect(
      (callArgs[2] as { global: { headers: { Authorization: string } } }).global.headers
        .Authorization
    ).toBe('Bearer fake.jwt.token')
  })

  it('throws Unauthenticated when no auth resolves a user (cookie path)', async () => {
    const { createClient: serverCreateClient } = await import('@/lib/supabase/server')
    const cookieClient = withAuthGetUser(createMockSupabase(), {
      data: { user: null },
      error: null,
    })
    vi.mocked(serverCreateClient).mockResolvedValue(cookieClient as never)

    const { getSupabaseUserFromRequest } = await import('@/lib/supabase/api-auth')

    await expect(
      getSupabaseUserFromRequest(new Request('https://x.invalid/'))
    ).rejects.toThrow('Unauthenticated')
  })

  it('throws Unauthenticated when the Bearer token is invalid', async () => {
    const { createClient: jsCreateClient } = await import('@supabase/supabase-js')
    const bearerClient = withAuthGetUser(createMockSupabase(), {
      data: { user: null },
      error: { message: 'invalid JWT', name: 'AuthError', status: 401 },
    })
    vi.mocked(jsCreateClient).mockReturnValue(bearerClient as never)

    const { getSupabaseUserFromRequest } = await import('@/lib/supabase/api-auth')

    await expect(
      getSupabaseUserFromRequest(
        new Request('https://x.invalid/', {
          headers: { authorization: 'Bearer bad.token' },
        })
      )
    ).rejects.toThrow('Unauthenticated')
  })
})

describe('requirePermissionFromRequest', () => {
  afterEach(() => vi.clearAllMocks())

  it('returns { supabase, user, actor } when the user has the permission and an actor row exists', async () => {
    const { createClient: serverCreateClient } = await import('@/lib/supabase/server')
    const cookieClient = withAuthGetUser(
      createMockSupabase({
        users: {
          data: { id: 'internal-1', supabase_auth_id: 'auth-user-1', department_id: 'dept-1' },
        },
      }),
      {
        data: { user: { id: 'auth-user-1', app_metadata: { permissions: ['CLAIM_SUBMIT'] } } },
        error: null,
      }
    )
    vi.mocked(serverCreateClient).mockResolvedValue(cookieClient as never)

    const { requirePermissionFromRequest } = await import('@/lib/auth/api-permissions')
    const result = await requirePermissionFromRequest(
      new Request('https://x.invalid/'),
      'CLAIM_SUBMIT'
    )

    expect(result.actor.id).toBe('internal-1')
    expect(result.actor.department_id).toBe('dept-1')
    expect(result.user.id).toBe('auth-user-1')
    expect(result.supabase).toBe(cookieClient)
  })

  it('throws Forbidden when the user does not have the permission', async () => {
    const { createClient: serverCreateClient } = await import('@/lib/supabase/server')
    const cookieClient = withAuthGetUser(createMockSupabase(), {
      data: { user: { id: 'auth-user-1', app_metadata: { permissions: [] } } },
      error: null,
    })
    vi.mocked(serverCreateClient).mockResolvedValue(cookieClient as never)

    const { requirePermissionFromRequest } = await import('@/lib/auth/api-permissions')

    await expect(
      requirePermissionFromRequest(new Request('https://x.invalid/'), 'CLAIM_SUBMIT')
    ).rejects.toThrow('Forbidden')
  })

  it('throws Forbidden when no actor row exists for the authenticated user', async () => {
    const { createClient: serverCreateClient } = await import('@/lib/supabase/server')
    // No `users` row in the mock — single() resolves to data:null
    const cookieClient = withAuthGetUser(
      createMockSupabase({ users: { data: null } }),
      {
        data: {
          user: { id: 'auth-user-orphan', app_metadata: { permissions: ['CLAIM_SUBMIT'] } },
        },
        error: null,
      }
    )
    vi.mocked(serverCreateClient).mockResolvedValue(cookieClient as never)

    const { requirePermissionFromRequest } = await import('@/lib/auth/api-permissions')

    await expect(
      requirePermissionFromRequest(new Request('https://x.invalid/'), 'CLAIM_SUBMIT')
    ).rejects.toThrow('Forbidden')
  })
})
