import { ActionSheetIOS, Platform, Pressable, StyleSheet } from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'

export interface SelectOption<T extends string = string> {
  label: string
  value: T
}

interface SelectProps<T extends string = string> {
  value: T | undefined
  options: SelectOption<T>[]
  onChange: (value: T) => void
  placeholder?: string
}

export function Select<T extends string = string>({ value, options, onChange, placeholder }: SelectProps<T>) {
  const selected = options.find((o) => o.value === value)
  const open = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [...options.map((o) => o.label), 'Cancel'],
          cancelButtonIndex: options.length,
        },
        (idx) => {
          if (idx < options.length) onChange(options[idx].value)
        },
      )
    } else {
      if (options[0]) onChange(options[0].value)
    }
  }
  return (
    <Pressable onPress={open} style={styles.wrap}>
      <Text style={[styles.label, !selected && styles.placeholder]}>
        {selected?.label ?? placeholder ?? 'Select…'}
      </Text>
      <Text style={styles.chevron}>{'›'}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  wrap: {
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardSoft,
    borderWidth: 1,
    borderColor: colors.borderNeutral,
    borderRadius: radius.input,
    paddingHorizontal: space.md,
  },
  label: { color: colors.text1, fontSize: fontSize.bodyLg, fontWeight: fontWeight.regular as '400' },
  placeholder: { color: colors.text3 },
  chevron: { color: colors.text2, fontSize: 20 },
})
