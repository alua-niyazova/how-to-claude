import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontWeight, space } from '@/styles/tokens'

interface KpiStripItem {
  label: string
  value: string
  sub?: string
}

export function KpiStrip({ items }: { items: KpiStripItem[] }) {
  return (
    <View style={styles.strip}>
      {items.map((item, i) => (
        <View key={item.label} style={[styles.cell, i > 0 && styles.cellWithDivider]}>
          <Text style={styles.label} numberOfLines={1}>{item.label}</Text>
          <Text style={styles.value} numberOfLines={1}>{item.value}</Text>
          {item.sub ? <Text style={styles.sub} numberOfLines={1}>{item.sub}</Text> : null}
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  strip: {
    backgroundColor: colors.stripSolid,
    flexDirection: 'row',
    paddingVertical: space.smPlus,
    paddingHorizontal: space.md,
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellWithDivider: {
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255,255,255,0.25)',
  },
  label: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 10,
    fontWeight: fontWeight.bold as '700',
    letterSpacing: 0.3,
  },
  value: {
    color: colors.white,
    fontSize: 18,
    fontWeight: fontWeight.heavy as '800',
    letterSpacing: -0.3,
    marginTop: 2,
  },
  sub: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 9,
    marginTop: 1,
  },
})
