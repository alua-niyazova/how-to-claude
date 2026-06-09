import { fireEvent, render, screen } from '@testing-library/react-native'
import { ExpandableClaimCard, type ClaimLike } from '@/components/ui/ExpandableClaimCard'

const baseClaim: ClaimLike = {
  id: 'c1',
  status: 'pending',
  total_hkd: 250,
  description: 'Team lunch',
  created_at: '2026-05-01T00:00:00Z',
  category_name: 'Meals',
  claimant_name: 'Alice',
}

describe('ExpandableClaimCard', () => {
  it('renders amount, status pill, and claimant when showClaimant', () => {
    render(<ExpandableClaimCard claim={baseClaim} showClaimant />)
    expect(screen.getByText('HK$250.00')).toBeOnTheScreen()
    expect(screen.getByText('Pending')).toBeOnTheScreen()
    expect(screen.getByText('Alice')).toBeOnTheScreen()
  })

  it('hides description until expanded', () => {
    render(<ExpandableClaimCard claim={baseClaim} showClaimant />)
    expect(screen.queryByText('Team lunch')).not.toBeOnTheScreen()
    fireEvent.press(screen.getByRole('button'))
    expect(screen.getByText('Team lunch')).toBeOnTheScreen()
  })

  it('manager actions call onApprove / onReject when pending', () => {
    const onApprove = jest.fn()
    const onReject = jest.fn()
    render(
      <ExpandableClaimCard
        claim={baseClaim}
        showClaimant
        actions="manager"
        onApprove={onApprove}
        onReject={onReject}
      />,
    )
    fireEvent.press(screen.getByRole('button'))
    fireEvent.press(screen.getByText('Approve'))
    expect(onApprove).toHaveBeenCalledWith('c1')
    fireEvent.press(screen.getByText('Reject'))
    expect(onReject).toHaveBeenCalledWith('c1')
  })

  it('hides manager actions when status is not pending', () => {
    render(
      <ExpandableClaimCard
        claim={{ ...baseClaim, status: 'approved' }}
        showClaimant
        actions="manager"
      />,
    )
    fireEvent.press(screen.getByRole('button'))
    expect(screen.queryByText('Approve')).not.toBeOnTheScreen()
  })
})
