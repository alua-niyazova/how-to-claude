import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { colors } from '@/styles/tokens'

export function AuthHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.heading}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  heading: { marginBottom: 24 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text1 },
  subtitle: { fontSize: 14, color: colors.text2, marginTop: 4 },
})
