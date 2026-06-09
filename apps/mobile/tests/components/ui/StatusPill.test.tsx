import { render, screen } from '@testing-library/react-native'
import { StatusPill } from '@/components/ui/StatusPill'

describe('StatusPill', () => {
  it('renders label from status map', () => {
    render(<StatusPill status="approved" />)
    expect(screen.getByText('Approved')).toBeOnTheScreen()
  })

  it('renders Pending for pending status', () => {
    render(<StatusPill status="pending" />)
    expect(screen.getByText('Pending')).toBeOnTheScreen()
  })
})
