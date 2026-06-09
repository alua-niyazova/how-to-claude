import { render } from '@testing-library/react-native'
import { Sparkline } from '@/components/charts/Sparkline'

describe('Sparkline', () => {
  it('renders with empty data without crashing', () => {
    const { toJSON } = render(<Sparkline data={[]} />)
    expect(toJSON()).toMatchSnapshot()
  })

  it('renders 6 labels for 6 months', () => {
    const data = Array.from({ length: 6 }, (_, i) => ({ label: `M${i + 1}`, value: i * 10 }))
    const { toJSON } = render(<Sparkline data={data} />)
    expect(toJSON()).toMatchSnapshot()
  })
})
