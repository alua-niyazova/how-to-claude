import { render, screen } from '@testing-library/react-native'
import { useRouter } from 'expo-router'
import { SideMenuProvider } from '@/components/SideMenuContext'
import { PageHeader } from '@/components/ui/PageHeader'

jest.mock('expo-router', () => ({ useRouter: jest.fn() }))

const wrap = (node: React.ReactNode) =>
  render(<SideMenuProvider>{node}</SideMenuProvider>)

describe('PageHeader', () => {
  beforeEach(() => {
    ;(useRouter as jest.Mock).mockReturnValue({ push: jest.fn() })
  })

  it('renders title and eyebrow', () => {
    wrap(<PageHeader title="My Claims" eyebrow="Personal" userName="A N" />)
    expect(screen.getByText('My Claims')).toBeOnTheScreen()
    expect(screen.getByText('Personal')).toBeOnTheScreen()
  })

  it('renders avatar initials from userName', () => {
    wrap(<PageHeader title="My Claims" userName="Alua Niyazova" />)
    expect(screen.getByText('AN')).toBeOnTheScreen()
  })
})
