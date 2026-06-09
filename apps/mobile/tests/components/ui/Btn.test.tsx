import { fireEvent, render, screen } from '@testing-library/react-native'
import { View } from 'react-native'
import { Btn } from '@/components/ui/Btn'

describe('Btn', () => {
  it('renders the children as label', () => {
    render(<Btn onPress={() => {}}>Submit</Btn>)
    expect(screen.getByText('Submit')).toBeOnTheScreen()
  })

  it('calls onPress when tapped', () => {
    const onPress = jest.fn()
    render(<Btn onPress={onPress}>Tap me</Btn>)
    fireEvent.press(screen.getByText('Tap me'))
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('does not call onPress when pending', () => {
    const onPress = jest.fn()
    render(
      <Btn onPress={onPress} pending pendingLabel="Submitting...">
        Submit
      </Btn>,
    )
    fireEvent.press(screen.getByText('Submitting...'))
    expect(onPress).not.toHaveBeenCalled()
  })

  it('does not call onPress when disabled', () => {
    const onPress = jest.fn()
    render(<Btn onPress={onPress} disabled>Submit</Btn>)
    fireEvent.press(screen.getByText('Submit'))
    expect(onPress).not.toHaveBeenCalled()
  })

  it('renders leading icon when provided', () => {
    render(
      <Btn onPress={() => {}} leadingIcon={<View testID="leading" />}>
        With icon
      </Btn>,
    )
    expect(screen.getByTestId('leading')).toBeOnTheScreen()
  })
})
