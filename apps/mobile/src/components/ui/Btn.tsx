import { LinearGradient } from 'expo-linear-gradient'
import {
  ActivityIndicator,
  Pressable,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { Text } from '@/components/Text'
import { brandGradient, colors, fontSize, fontWeight, radius, shadowCta, space } from '@/styles/tokens'

type Variant = 'primary' | 'secondary' | 'destructive' | 'ghost' | 'link' | 'dark'
type Size = 'sm' | 'md' | 'lg'

interface BtnProps {
  children: React.ReactNode
  onPress: () => void
  variant?: Variant
  size?: Size
  leadingIcon?: React.ReactNode
  pending?: boolean
  pendingLabel?: string
  disabled?: boolean
  style?: StyleProp<ViewStyle>
}

const HEIGHTS: Record<Size, number> = { sm: 32, md: 38, lg: 42 }
const HORIZONTAL_PADDING: Record<Size, number> = { sm: 12, md: 16, lg: 18 }

const LABEL_COLOR: Record<Variant, string> = {
  primary: colors.white,
  destructive: colors.white,
  dark: colors.white,
  secondary: colors.brand,
  ghost: colors.brand,
  link: colors.brand,
}

const VARIANT_STYLE: Record<Variant, ViewStyle> = {
  primary: {}, // primary is rendered via the LinearGradient branch — no extra style needed
  secondary: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.borderNeutral },
  destructive: { backgroundColor: colors.errText },
  ghost: { backgroundColor: 'transparent' },
  // link removes the fixed height so the button hugs its text
  link: { backgroundColor: 'transparent', paddingHorizontal: 0, height: undefined },
  dark: { backgroundColor: colors.brandNav },
}

export function Btn({
  children,
  onPress,
  variant = 'primary',
  size = 'md',
  leadingIcon,
  pending = false,
  pendingLabel,
  disabled = false,
  style,
}: BtnProps) {
  const isDisabled = pending || disabled
  const label = pending && pendingLabel ? pendingLabel : children

  const baseStyle: ViewStyle = {
    height: HEIGHTS[size],
    paddingHorizontal: HORIZONTAL_PADDING[size],
    borderRadius: radius.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    opacity: isDisabled ? 0.5 : 1,
  }

  const labelColor = LABEL_COLOR[variant]

  const labelStyle = {
    color: labelColor,
    fontSize: fontSize.button,
    fontWeight: fontWeight.bold as '700',
    textDecorationLine: variant === 'link' ? ('underline' as const) : ('none' as const),
  }

  const content = (
    <>
      {pending ? <ActivityIndicator color={labelColor} size="small" /> : leadingIcon}
      <Text variant="button" style={labelStyle}>{label}</Text>
    </>
  )

  if (variant === 'primary') {
    return (
      <Pressable
        onPress={isDisabled ? undefined : onPress}
        disabled={isDisabled}
        hitSlop={6}
        style={[shadowCta, style]}
      >
        <LinearGradient colors={[...brandGradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={baseStyle}>
          {content}
        </LinearGradient>
      </Pressable>
    )
  }

  const variantStyle = VARIANT_STYLE[variant]

  return (
    <Pressable
      onPress={isDisabled ? undefined : onPress}
      disabled={isDisabled}
      hitSlop={6}
      style={[baseStyle, variantStyle, style]}
    >
      {content}
    </Pressable>
  )
}
