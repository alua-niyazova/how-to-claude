import { type ClaimStatus, statusColorMap } from '@expense/shared/status'
import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { fontSize, fontWeight, radius, space } from '@/styles/tokens'

export function StatusPill({ status }: { status: ClaimStatus }) {
  const { bg, fg, label } = statusColorMap[status]
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text variant="meta" style={[styles.label, { color: fg }]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: space.smPlus,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: fontSize.eyebrow,
    fontWeight: fontWeight.heavy as '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
})
