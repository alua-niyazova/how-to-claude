import { type ClaimStatus, statusColorMap } from '@expense/shared/status'
import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'

interface StatusHeroProps {
  status: ClaimStatus
  metaLine?: string
  ageDays?: number
}

export function StatusHero({ status, metaLine, ageDays }: StatusHeroProps) {
  const { bg, fg, label } = statusColorMap[status]
  return (
    <View style={styles.wrap}>
      <View style={[styles.tile, { backgroundColor: bg }]}>
        <Text style={[styles.tileLabel, { color: fg }]}>{label[0]}</Text>
      </View>
      <View style={styles.stack}>
        <Text style={styles.label}>{label}</Text>
        {metaLine ? <Text style={styles.meta}>{metaLine}</Text> : null}
      </View>
      {ageDays !== undefined ? (
        <View style={styles.agePip}>
          <Text style={styles.ageText}>{ageDays}d</Text>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.smPlus,
    backgroundColor: 'rgba(255,255,255,0.08)',
    padding: space.smPlus,
    borderRadius: radius.button,
  },
  tile: { width: 36, height: 36, borderRadius: radius.iconTile, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontWeight: fontWeight.heavy as '800', fontSize: fontSize.sectionTitle },
  stack: { flex: 1 },
  label: { color: colors.white, fontSize: fontSize.bodyLg, fontWeight: fontWeight.heavy as '800' },
  meta: { color: 'rgba(255,255,255,0.7)', fontSize: fontSize.meta, marginTop: 2 },
  agePip: {
    paddingHorizontal: space.sm,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: radius.pill,
  },
  ageText: { color: colors.white, fontSize: fontSize.meta, fontWeight: fontWeight.bold as '700' },
})
