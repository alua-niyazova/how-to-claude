import { render, screen } from '@testing-library/react-native'
import { Avatar } from '@/components/ui/Avatar'

describe('Avatar', () => {
  it('renders first+last initials for two-part names', () => {
    render(<Avatar name="Alua Niyazova" />)
    expect(screen.getByText('AN')).toBeOnTheScreen()
  })

  it('renders first two chars for single-word names', () => {
    render(<Avatar name="Warren" />)
    expect(screen.getByText('WA')).toBeOnTheScreen()
  })

  it('renders ? for empty', () => {
    render(<Avatar name="   " />)
    expect(screen.getByText('?')).toBeOnTheScreen()
  })
})
