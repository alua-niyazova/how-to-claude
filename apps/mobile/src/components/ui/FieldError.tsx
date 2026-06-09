import { StyleSheet } from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontSize, space } from '@/styles/tokens'

export function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <Text variant="meta" style={styles.text}>{message}</Text>
}

const styles = StyleSheet.create({
  text: { color: colors.errText, fontSize: fontSize.meta, marginTop: space.xs },
})
