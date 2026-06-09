import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { colors, radius, shadowCard, space } from '@/styles/tokens'

interface CardProps {
  children: React.ReactNode
  padding?: keyof typeof PADDINGS
  style?: StyleProp<ViewStyle>
}

const PADDINGS = { tight: space.md, default: space.mdPlus, loose: space.lg, xloose: space.lgPlus }

export function Card({ children, padding = 'default', style }: CardProps) {
  return <View style={[styles.card, { padding: PADDINGS[padding] }, style]}>{children}</View>
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardSoft,
    borderRadius: radius.card,
    ...shadowCard,
  },
})
