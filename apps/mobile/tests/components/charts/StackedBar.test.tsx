import { render } from '@testing-library/react-native'
import { StackedBar } from '@/components/charts/StackedBar'

it('renders segments + legend', () => {
  const { toJSON } = render(
    <StackedBar
      segments={[
        { label: 'Meals', value: 100, color: '#571A64' },
        { label: 'Travel', value: 250, color: '#8B2BA0' },
      ]}
    />,
  )
  expect(toJSON()).toMatchSnapshot()
})
