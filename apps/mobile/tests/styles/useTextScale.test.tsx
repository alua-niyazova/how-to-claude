import type { ReactNode } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { TextScaleProvider } from '@/styles/TextScaleProvider'
import {
  useTextScale,
  scaleFont,
  TEXT_SCALE_KEY,
} from '@/styles/useTextScale'

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest'),
)

beforeEach(async () => {
  await AsyncStorage.clear()
})

function wrapper({ children }: { children: ReactNode }) {
  return <TextScaleProvider>{children}</TextScaleProvider>
}

describe('useTextScale', () => {
  it('defaults to 1.0 when nothing stored', async () => {
    const { result } = renderHook(() => useTextScale(), { wrapper })
    await waitFor(() => expect(result.current.scale).toBe(1.0))
  })

  it('reads stored value from AsyncStorage on mount', async () => {
    await AsyncStorage.setItem(TEXT_SCALE_KEY, '1.15')
    const { result } = renderHook(() => useTextScale(), { wrapper })
    await waitFor(() => expect(result.current.scale).toBe(1.15))
  })

  it('setScale writes to AsyncStorage and updates state', async () => {
    const { result } = renderHook(() => useTextScale(), { wrapper })
    await waitFor(() => expect(result.current.scale).toBe(1.0))
    await act(async () => {
      await result.current.setScale(1.3)
    })
    expect(result.current.scale).toBe(1.3)
    expect(await AsyncStorage.getItem(TEXT_SCALE_KEY)).toBe('1.3')
  })

  it('setScale clamps out-of-range values before persisting', async () => {
    const { result } = renderHook(() => useTextScale(), { wrapper })
    await waitFor(() => expect(result.current.scale).toBe(1.0))
    await act(async () => {
      await result.current.setScale(50)
    })
    expect(result.current.scale).toBe(1.3)
    expect(await AsyncStorage.getItem(TEXT_SCALE_KEY)).toBe('1.3')
  })

  it('scaleFont multiplies size by current scale', () => {
    expect(scaleFont(13, 1.15)).toBeCloseTo(14.95)
    expect(scaleFont(13, 1.0)).toBe(13)
  })
})
