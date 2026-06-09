process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { fireEvent, render, waitFor } from '@testing-library/react-native'
import { Text } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { TextScaleProvider, TEXT_SCALE_KEY } from '@/styles/TextScaleProvider'
import { useTextScale } from '@/styles/useTextScale'

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest'),
)

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}))

jest.mock('@/components/SideMenuContext', () => ({
  useSideMenu: () => ({ open: jest.fn(), close: jest.fn(), isOpen: false }),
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

// Critically: NO mock of @/styles/useTextScale or @/styles/TextScaleProvider.
// We want the real chain so this test verifies the integration.

const SettingsScreen = require('@/app/(app)/(personal)/settings').default

function Probe() {
  const { scale } = useTextScale()
  return <Text testID="probe-scale">{String(scale)}</Text>
}

beforeEach(async () => {
  await AsyncStorage.clear()
})

describe('Settings ↔ TextScaleProvider integration', () => {
  it('tapping XL chip updates downstream consumer and AsyncStorage', async () => {
    const { getByText, getByTestId } = render(
      <TextScaleProvider>
        <SettingsScreen />
        <Probe />
      </TextScaleProvider>,
    )

    // Initial: default 1.0
    await waitFor(() => expect(getByTestId('probe-scale').props.children).toBe('1'))

    // Tap XL chip — scale 1.3
    fireEvent.press(getByText('XL'))

    // Probe re-renders with new scale
    await waitFor(() => expect(getByTestId('probe-scale').props.children).toBe('1.3'))

    // AsyncStorage canonical key written
    expect(await AsyncStorage.getItem(TEXT_SCALE_KEY)).toBe('1.3')
  })
})
