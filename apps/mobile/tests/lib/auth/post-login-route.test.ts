import { postLoginRoute } from '@/lib/auth/post-login-route'

describe('postLoginRoute', () => {
  it('routes to set-password when flag is true', () => {
    expect(postLoginRoute(true)).toBe('/set-password')
  })

  it('routes to my-claims when flag is false', () => {
    expect(postLoginRoute(false)).toBe('/(app)/(personal)/my-claims')
  })
})
