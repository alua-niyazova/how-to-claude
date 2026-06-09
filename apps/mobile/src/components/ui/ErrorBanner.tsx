import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontSize, radius, space } from '@/styles/tokens'

export function ErrorBanner({ message }: { message?: string }) {
  if (!message) return null
  return (
    <View style={styles.wrap} accessibilityRole="alert">
      <Text style={styles.text}>{message}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.errBg,
    borderWidth: 1,
    borderColor: colors.errBorder,
    borderRadius: radius.button,
    padding: space.smPlus,
  },
  text: { color: colors.errText, fontSize: fontSize.body, fontWeight: '500' },
})
