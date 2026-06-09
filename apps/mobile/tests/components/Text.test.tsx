import type { ReactNode } from 'react'
import { render, waitFor } from '@testing-library/react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { TextScaleProvider, TEXT_SCALE_KEY } from '@/styles/TextScaleProvider'
import { Text } from '@/components/Text'

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest'),
)

beforeEach(async () => {
  await AsyncStorage.clear()
})

function wrap(children: ReactNode) {
  return render(<TextScaleProvider>{children}</TextScaleProvider>)
}

function flattenStyle(style: unknown): Record<string, unknown> {
  if (Array.isArray(style)) return Object.assign({}, ...style)
  return (style ?? {}) as Record<string, unknown>
}

describe('Text wrapper', () => {
  it('default variant body has no maxFontSizeMultiplier', () => {
    const { getByTestId } = wrap(<Text testID="t">Hello</Text>)
    expect(getByTestId('t').props.maxFontSizeMultiplier).toBeUndefined()
  })

  it('variant longform has no maxFontSizeMultiplier', () => {
    const { getByTestId } = wrap(<Text testID="t" variant="longform">Long</Text>)
    expect(getByTestId('t').props.maxFontSizeMultiplier).toBeUndefined()
  })

  it.each(['meta', 'eyebrow', 'button', 'header', 'tabLabel'] as const)(
    'variant %s caps maxFontSizeMultiplier at 1.5',
    (variant) => {
      const { getByTestId } = wrap(<Text testID="t" variant={variant}>X</Text>)
      expect(getByTestId('t').props.maxFontSizeMultiplier).toBe(1.5)
    },
  )

  it('renders children', () => {
    const { getByText } = wrap(<Text>hello world</Text>)
    expect(getByText('hello world')).toBeTruthy()
  })

  it('passes through numberOfLines and testID', () => {
    const { getByTestId } = wrap(<Text testID="t" numberOfLines={2}>Hi</Text>)
    expect(getByTestId('t').props.numberOfLines).toBe(2)
  })

  it('does not inject fontSize when style omits it', () => {
    const { getByTestId } = wrap(
      <Text testID="t" style={{ color: 'red' }}>Hi</Text>,
    )
    const flat = flattenStyle(getByTestId('t').props.style)
    expect(flat.fontSize).toBeUndefined()
    expect(flat.color).toBe('red')
  })

  it('multiplies style.fontSize by current scale', async () => {
    await AsyncStorage.setItem(TEXT_SCALE_KEY, '1.15')
    const { getByTestId } = render(
      <TextScaleProvider>
        <Text testID="t" style={{ fontSize: 14 }}>Hi</Text>
      </TextScaleProvider>,
    )
    await waitFor(() => {
      const flat = flattenStyle(getByTestId('t').props.style)
      expect(flat.fontSize).toBeCloseTo(14 * 1.15)
    })
  })

  it('flattens style arrays before scaling fontSize', async () => {
    await AsyncStorage.setItem(TEXT_SCALE_KEY, '1.3')
    const { getByTestId } = render(
      <TextScaleProvider>
        <Text testID="t" style={[{ color: 'blue' }, { fontSize: 10 }]}>Hi</Text>
      </TextScaleProvider>,
    )
    await waitFor(() => {
      const flat = flattenStyle(getByTestId('t').props.style)
      expect(flat.fontSize).toBeCloseTo(10 * 1.3)
      expect(flat.color).toBe('blue')
    })
  })
})
