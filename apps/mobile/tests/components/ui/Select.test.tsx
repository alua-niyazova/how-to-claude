import { fireEvent, render, screen } from '@testing-library/react-native'
import { ActionSheetIOS } from 'react-native'
import { Select } from '@/components/ui/Select'

describe('Select', () => {
  it('renders placeholder when no value', () => {
    render(<Select value={undefined} options={[{ label: 'A', value: 'a' }]} onChange={() => {}} placeholder="Pick one" />)
    expect(screen.getByText('Pick one')).toBeOnTheScreen()
  })

  it('renders selected option label', () => {
    render(<Select value="b" options={[{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }]} onChange={() => {}} />)
    expect(screen.getByText('B')).toBeOnTheScreen()
  })

  it('opens action sheet and calls onChange with picked value', () => {
    const onChange = jest.fn()
    const spy = jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation(((_: unknown, cb: (i: number) => void) => cb(1)) as never)
    render(<Select value={undefined} options={[{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }]} onChange={onChange} placeholder="Pick" />)
    fireEvent.press(screen.getByText('Pick'))
    expect(onChange).toHaveBeenCalledWith('b')
    spy.mockRestore()
  })
})
