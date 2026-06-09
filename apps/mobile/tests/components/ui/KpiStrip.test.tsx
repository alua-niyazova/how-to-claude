import { render, screen } from '@testing-library/react-native'
import { KpiStrip } from '@/components/ui/KpiStrip'

describe('KpiStrip', () => {
  it('renders each item label + value', () => {
    render(<KpiStrip items={[{ label: 'Pending', value: '3' }, { label: 'Approved', value: '5' }]} />)
    expect(screen.getByText('Pending')).toBeOnTheScreen()
    expect(screen.getByText('3')).toBeOnTheScreen()
    expect(screen.getByText('Approved')).toBeOnTheScreen()
    expect(screen.getByText('5')).toBeOnTheScreen()
  })

  it('renders subtitles when provided', () => {
    render(<KpiStrip items={[{ label: 'Users', value: '12', sub: 'All roles' }]} />)
    expect(screen.getByText('All roles')).toBeOnTheScreen()
  })
})
