import { useState } from 'react'
import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'

interface InputProps extends Omit<TextInputProps, 'style'> {
  variant?: 'standard' | 'hero'
  leadingIcon?: React.ReactNode
}

export function Input({ variant = 'standard', leadingIcon, ...textInputProps }: InputProps) {
  const [focused, setFocused] = useState(false)
  const height = variant === 'hero' ? 54 : 42
  return (
    <View
      style={[
        styles.wrap,
        { height: textInputProps.multiline ? undefined : height, minHeight: height },
        focused && styles.wrapFocused,
      ]}
    >
      {leadingIcon ? <View style={styles.leading}>{leadingIcon}</View> : null}
      <TextInput
        {...textInputProps}
        onFocus={(e) => {
          setFocused(true)
          textInputProps.onFocus?.(e)
        }}
        onBlur={(e) => {
          setFocused(false)
          textInputProps.onBlur?.(e)
        }}
        placeholderTextColor={colors.text3}
        style={[
          styles.field,
          {
            height: textInputProps.multiline ? undefined : height,
            fontSize: variant === 'hero' ? fontSize.hero : fontSize.bodyLg,
            fontWeight: variant === 'hero' ? (fontWeight.heavy as '800') : (fontWeight.regular as '400'),
            textAlignVertical: textInputProps.multiline ? 'top' : 'center',
            paddingVertical: textInputProps.multiline ? space.sm : 0,
          },
        ]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardSoft,
    borderWidth: 1,
    borderColor: colors.borderNeutral,
    borderRadius: radius.input,
    paddingHorizontal: space.md,
    gap: space.sm,
  },
  wrapFocused: {
    borderColor: colors.brand,
  },
  leading: { width: 20, alignItems: 'center' },
  field: {
    flex: 1,
    color: colors.text1,
  },
})
