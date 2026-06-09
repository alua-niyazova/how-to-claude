import { Text as RNText, StyleSheet, type TextProps as RNTextProps } from 'react-native'
import { useTextScale } from '@/styles/useTextScale'

export type TextVariant =
  | 'body'
  | 'longform'
  | 'meta'
  | 'eyebrow'
  | 'button'
  | 'header'
  | 'tabLabel'

export interface TextProps extends RNTextProps {
  variant?: TextVariant
}

const MAX_FONT_MULTIPLIER: Record<TextVariant, number | undefined> = {
  body: undefined,
  longform: undefined,
  meta: 1.5,
  eyebrow: 1.5,
  button: 1.5,
  header: 1.5,
  tabLabel: 1.5,
}

export function Text({ variant = 'body', style, ...rest }: TextProps) {
  const { scale } = useTextScale()
  const flat = StyleSheet.flatten(style) ?? {}
  const scaledStyle =
    typeof flat.fontSize === 'number' ? { ...flat, fontSize: flat.fontSize * scale } : flat
  return (
    <RNText
      maxFontSizeMultiplier={MAX_FONT_MULTIPLIER[variant]}
      style={scaledStyle}
      {...rest}
    />
  )
}
