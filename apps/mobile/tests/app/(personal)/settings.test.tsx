process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { fireEvent, render, screen } from '@testing-library/react-native'
import React from 'react'

const mockOpen = jest.fn()
const mockSetScale = jest.fn()

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}))

jest.mock('@/components/SideMenuContext', () => ({
  useSideMenu: () => ({ open: mockOpen, close: jest.fn(), isOpen: false }),
}))

jest.mock('@/lib/auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { email: 'test@example.com' } },
    permissions: ['CLAIM_SUBMIT'],
    signOut: jest.fn(),
  }),
}))

jest.mock('@/lib/queries/me', () => ({
  useCurrentAppUser: () => ({
    data: { id: 'u1', department_id: 'd1', name: 'Test User' },
  }),
}))

jest.mock('@/styles/useTextScale', () => ({
  useTextScale: () => ({ scale: 1.0, setScale: mockSetScale }),
  scaleFont: (size: number) => size,
  TEXT_SCALE_KEY: 'nexora-text-size',
}))

jest.mock('expo-linear-gradient', () => {
  const { createElement } = require('react')
  return {
    LinearGradient: ({ children, ...props }: { children: unknown }) =>
      createElement('View', props, children),
  }
})

const SettingsScreen =
  require('@/app/(app)/(personal)/settings').default as React.ComponentType

describe('SettingsScreen', () => {
  beforeEach(() => {
    mockSetScale.mockClear()
  })

  it('renders TEXT SIZE section with chip options', () => {
    render(<SettingsScreen />)
    expect(screen.getByText('TEXT SIZE')).toBeOnTheScreen()
    expect(screen.getByText('S')).toBeOnTheScreen()
    expect(screen.getByText('M')).toBeOnTheScreen()
    expect(screen.getByText('L')).toBeOnTheScreen()
    expect(screen.getByText('XL')).toBeOnTheScreen()
  })

  it('pressing a text size chip calls setScale', () => {
    render(<SettingsScreen />)
    fireEvent.press(screen.getByText('L'))
    expect(mockSetScale).toHaveBeenCalledWith(1.15)
  })

  it('renders NOTIFICATIONS section', () => {
    render(<SettingsScreen />)
    expect(screen.getByText('NOTIFICATIONS')).toBeOnTheScreen()
  })

  it('renders SECURITY section with Change password', () => {
    render(<SettingsScreen />)
    expect(screen.getByText('SECURITY')).toBeOnTheScreen()
    expect(screen.getByText('Change password')).toBeOnTheScreen()
  })
})
