import { render, screen } from '@testing-library/react-native'
import { StatusHero } from '@/components/ui/StatusHero'

describe('StatusHero', () => {
  it('renders status label and meta line', () => {
    render(<StatusHero status="pending" metaLine="Submitted 2d ago" />)
    expect(screen.getByText('Pending')).toBeOnTheScreen()
    expect(screen.getByText('Submitted 2d ago')).toBeOnTheScreen()
  })

  it('renders age pip when ageDays provided', () => {
    render(<StatusHero status="approved" ageDays={5} />)
    expect(screen.getByText('5d')).toBeOnTheScreen()
  })

  it('renders status initial in tile', () => {
    render(<StatusHero status="rejected" />)
    expect(screen.getByText('R')).toBeOnTheScreen()
  })
})
