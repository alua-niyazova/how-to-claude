import { fireEvent, render, screen } from '@testing-library/react-native'
import { ConfirmSheet } from '@/components/ui/ConfirmSheet'

jest.mock('expo-linear-gradient', () => {
  const { createElement } = require('react')
  return {
    LinearGradient: ({ children, ...props }: { children: unknown }) =>
      createElement('View', props, children),
  }
})

describe('ConfirmSheet', () => {
  const baseProps = {
    open: true,
    onClose: jest.fn(),
    onConfirm: jest.fn(),
    title: 'Approve this claim?',
    message: 'The claimant will be notified.',
    confirmLabel: 'Approve',
    cancelLabel: 'Keep',
  }

  beforeEach(() => jest.clearAllMocks())

  it('renders nothing when not open', () => {
    const { toJSON } = render(<ConfirmSheet {...baseProps} open={false} />)
    expect(toJSON()).toBeNull()
  })

  it('renders title, message, and buttons when open', () => {
    render(<ConfirmSheet {...baseProps} />)
    expect(screen.getByText('Approve this claim?')).toBeOnTheScreen()
    expect(screen.getByText('The claimant will be notified.')).toBeOnTheScreen()
    expect(screen.getByText('Approve')).toBeOnTheScreen()
    expect(screen.getByText('Keep')).toBeOnTheScreen()
  })

  it('calls onConfirm when confirm button pressed', () => {
    render(<ConfirmSheet {...baseProps} />)
    fireEvent.press(screen.getByText('Approve'))
    expect(baseProps.onConfirm).toHaveBeenCalledTimes(1)
  })

  it('calls onClose when cancel button pressed', () => {
    render(<ConfirmSheet {...baseProps} />)
    fireEvent.press(screen.getByText('Keep'))
    expect(baseProps.onClose).toHaveBeenCalledTimes(1)
  })

  it('renders summary rows when provided', () => {
    render(
      <ConfirmSheet
        {...baseProps}
        summary={[
          { label: 'Amount', value: 'HK$250.00' },
          { label: 'Category', value: 'Meals' },
        ]}
      />,
    )
    expect(screen.getByText('Amount')).toBeOnTheScreen()
    expect(screen.getByText('HK$250.00')).toBeOnTheScreen()
    expect(screen.getByText('Category')).toBeOnTheScreen()
    expect(screen.getByText('Meals')).toBeOnTheScreen()
  })
})
