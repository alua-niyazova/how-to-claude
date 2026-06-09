import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'

export function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{children}</Text>
      {required ? <Text style={styles.req}>*</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4, marginBottom: space.xs },
  label: {
    fontSize: fontSize.metaLg,
    fontWeight: fontWeight.semibold as '600',
    color: colors.text2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  req: { color: colors.errText, fontWeight: '700' },
})
