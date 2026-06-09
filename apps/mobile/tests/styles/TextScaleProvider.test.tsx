import { render, waitFor } from '@testing-library/react-native'
import { Text } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  TextScaleProvider,
  TEXT_SCALE_KEY,
  LEGACY_TEXT_SCALE_KEY,
} from '@/styles/TextScaleProvider'
import { useTextScale } from '@/styles/useTextScale'

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest'),
)

beforeEach(async () => {
  await AsyncStorage.clear()
})

function Probe() {
  const { scale } = useTextScale()
  return <Text testID="scale">{String(scale)}</Text>
}

function renderWithProvider() {
  return render(
    <TextScaleProvider>
      <Probe />
    </TextScaleProvider>,
  )
}

describe('TextScaleProvider', () => {
  it('defaults to 1.0 when nothing stored', async () => {
    const { getByTestId } = renderWithProvider()
    await waitFor(() => expect(getByTestId('scale').props.children).toBe('1'))
  })

  it('reads stored canonical value on mount', async () => {
    await AsyncStorage.setItem(TEXT_SCALE_KEY, '1.15')
    const { getByTestId } = renderWithProvider()
    await waitFor(() => expect(getByTestId('scale').props.children).toBe('1.15'))
  })

  it('migrates from legacy nexora-text-size key on first mount', async () => {
    await AsyncStorage.setItem(LEGACY_TEXT_SCALE_KEY, '1.3')
    const { getByTestId } = renderWithProvider()
    await waitFor(() => expect(getByTestId('scale').props.children).toBe('1.3'))
    // Migration copies the value to the new key and deletes the legacy one
    expect(await AsyncStorage.getItem(TEXT_SCALE_KEY)).toBe('1.3')
    expect(await AsyncStorage.getItem(LEGACY_TEXT_SCALE_KEY)).toBeNull()
  })

  it('prefers canonical key over legacy when both exist', async () => {
    await AsyncStorage.setItem(TEXT_SCALE_KEY, '1.15')
    await AsyncStorage.setItem(LEGACY_TEXT_SCALE_KEY, '1.3')
    const { getByTestId } = renderWithProvider()
    await waitFor(() => expect(getByTestId('scale').props.children).toBe('1.15'))
    // Legacy key cleanup runs only when canonical was missing
    expect(await AsyncStorage.getItem(LEGACY_TEXT_SCALE_KEY)).toBe('1.3')
  })

  it('clamps stored value above max to 1.3', async () => {
    await AsyncStorage.setItem(TEXT_SCALE_KEY, '99')
    const { getByTestId } = renderWithProvider()
    await waitFor(() => expect(getByTestId('scale').props.children).toBe('1.3'))
  })

  it('clamps stored value below min to 0.85', async () => {
    await AsyncStorage.setItem(TEXT_SCALE_KEY, '0.1')
    const { getByTestId } = renderWithProvider()
    await waitFor(() => expect(getByTestId('scale').props.children).toBe('0.85'))
  })

  it('rejects non-finite values and falls back to default 1.0', async () => {
    await AsyncStorage.setItem(TEXT_SCALE_KEY, '1.2abc')
    const { getByTestId } = renderWithProvider()
    await new Promise((r) => setTimeout(r, 10))
    expect(getByTestId('scale').props.children).toBe('1')
  })
})
