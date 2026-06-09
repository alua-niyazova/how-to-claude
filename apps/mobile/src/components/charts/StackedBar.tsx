import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'

interface Segment { label: string; value: number; color: string }

export function StackedBar({ segments, height = 10 }: { segments: Segment[]; height?: number }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1
  return (
    <View>
      <View style={[styles.bar, { height }]}>
        {segments.map((s, i) => (
          <View key={i} style={{ flex: s.value / total, backgroundColor: s.color }} />
        ))}
      </View>
      <View style={styles.legend}>
        {segments.map((s, i) => (
          <View key={i} style={styles.chip}>
            <View style={[styles.swatch, { backgroundColor: s.color }]} />
            <Text style={styles.label}>{s.label}</Text>
            <Text style={styles.pct}>{Math.round((s.value / total) * 100)}%</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: colors.borderSoft,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.smPlus, marginTop: space.sm },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  label: { fontSize: fontSize.metaLg, fontWeight: fontWeight.semibold as '600', color: colors.text1 },
  pct: { fontSize: fontSize.meta, color: colors.text3 },
})
