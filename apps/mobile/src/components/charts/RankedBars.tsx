import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'

interface Row { label: string; value: number }

export function RankedBars({
  rows,
  formatter,
  barColor = colors.brand,
}: {
  rows: Row[]
  formatter: (v: number) => string
  barColor?: string
}) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <View style={{ gap: space.smPlus }}>
      {rows.map((row, i) => (
        <View key={i} style={styles.row}>
          <Text style={styles.label} numberOfLines={1}>{row.label}</Text>
          <View style={styles.barBg}>
            <View style={[styles.barFg, { width: `${(row.value / max) * 100}%`, backgroundColor: barColor }]} />
          </View>
          <Text style={styles.value}>{formatter(row.value)}</Text>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  label: { width: 90, fontSize: fontSize.body, color: colors.text1, fontWeight: fontWeight.semibold as '600' },
  barBg: { flex: 1, height: 10, borderRadius: radius.pill, backgroundColor: colors.borderSoft, overflow: 'hidden' },
  barFg: { height: '100%', borderRadius: radius.pill },
  value: { fontSize: fontSize.meta, color: colors.text2, fontWeight: fontWeight.bold as '700', width: 60, textAlign: 'right' },
})
