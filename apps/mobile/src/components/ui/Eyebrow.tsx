import { StyleSheet } from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <Text variant="eyebrow" style={styles.text}>{children}</Text>
}

const styles = StyleSheet.create({
  text: {
    fontSize: fontSize.eyebrow,
    fontWeight: fontWeight.bold as '700',
    color: colors.text3,
    textTransform: 'uppercase',
    letterSpacing: 1.4,
    marginBottom: space.sm,
  },
})
