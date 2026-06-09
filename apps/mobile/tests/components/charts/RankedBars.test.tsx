import { render } from '@testing-library/react-native'
import { RankedBars } from '@/components/charts/RankedBars'

it('renders one row per entry', () => {
  const { toJSON } = render(
    <RankedBars
      rows={[{ label: 'Alice', value: 500 }, { label: 'Bob', value: 250 }]}
      formatter={(v) => `HK$${v}`}
    />,
  )
  expect(toJSON()).toMatchSnapshot()
})
