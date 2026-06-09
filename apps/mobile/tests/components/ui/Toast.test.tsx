import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { Text, View } from 'react-native'
import { ToastProvider } from '@/components/ui/ToastProvider'
import { useToast } from '@/components/ui/Toast'

function ProbeButton() {
  const { show } = useToast()
  return <Text onPress={() => show('success', 'It worked!')}>fire</Text>
}

describe('Toast', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  it('renders nothing initially', () => {
    render(
      <ToastProvider>
        <View>
          <ProbeButton />
        </View>
      </ToastProvider>,
    )
    expect(screen.queryByText('It worked!')).not.toBeOnTheScreen()
  })

  it('shows on demand and auto-dismisses after 2800ms', () => {
    render(
      <ToastProvider>
        <View>
          <ProbeButton />
        </View>
      </ToastProvider>,
    )
    fireEvent.press(screen.getByText('fire'))
    expect(screen.getByText('It worked!')).toBeOnTheScreen()
    act(() => {
      jest.advanceTimersByTime(3100)
    })
    expect(screen.queryByText('It worked!')).not.toBeOnTheScreen()
  })
})
