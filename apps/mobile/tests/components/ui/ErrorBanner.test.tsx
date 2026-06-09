import { render, screen } from '@testing-library/react-native'
import { ErrorBanner } from '@/components/ui/ErrorBanner'

describe('ErrorBanner', () => {
  it('renders nothing when no message', () => {
    const { toJSON } = render(<ErrorBanner />)
    expect(toJSON()).toBeNull()
  })

  it('renders message text', () => {
    const { toJSON } = render(<ErrorBanner message="Something broke" />)
    expect(screen.getByText('Something broke')).toBeOnTheScreen()
    const tree = toJSON() as { props: { accessibilityRole?: string } }
    expect(tree.props.accessibilityRole).toBe('alert')
  })
})
