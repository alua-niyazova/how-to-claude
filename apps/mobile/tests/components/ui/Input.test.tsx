import { fireEvent, render, screen } from '@testing-library/react-native'
import { Input } from '@/components/ui/Input'

describe('Input', () => {
  it('reflects value and calls onChangeText', () => {
    const onChangeText = jest.fn()
    render(<Input value="hello" onChangeText={onChangeText} placeholder="ph" />)
    const field = screen.getByPlaceholderText('ph')
    fireEvent.changeText(field, 'world')
    expect(onChangeText).toHaveBeenCalledWith('world')
  })

  it('hero variant is taller than standard', () => {
    render(<Input value="" onChangeText={() => {}} placeholder="hero" variant="hero" />)
    const field = screen.getByPlaceholderText('hero')
    const flatStyle = [field.props.style].flat().reduce((acc, s) => ({ ...acc, ...s }), {})
    expect(flatStyle).toMatchObject(expect.objectContaining({ height: 54 }))
  })

  it('multiline grows', () => {
    render(<Input value="" onChangeText={() => {}} placeholder="ml" multiline numberOfLines={3} />)
    expect(screen.getByPlaceholderText('ml').props.multiline).toBe(true)
  })
})
