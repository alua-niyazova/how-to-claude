import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontSize, fontWeight, radius } from '@/styles/tokens'

interface TabSpec {
  route: string
  label: string
  icon?: React.ReactNode
}

interface TabBarProps {
  tabs: TabSpec[]
  activeRoute: string
  onSelect: (route: string) => void
}

export function TabBar({ tabs, activeRoute, onSelect }: TabBarProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {tabs.map((t) => {
          const active = t.route === activeRoute
          return (
            <Pressable key={t.route} onPress={() => onSelect(t.route)} style={styles.tab}>
              <View style={[styles.pill, active && styles.pillActive]}>
                <View style={styles.iconWrap}>{t.icon}</View>
                <Text variant="tabLabel" style={[styles.label, active && styles.labelActive]}>{t.label}</Text>
              </View>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { height: 88, backgroundColor: colors.brandNav, paddingBottom: 28 },
  row: { flexDirection: 'row', flex: 1, alignItems: 'center', justifyContent: 'space-around' },
  tab: { alignItems: 'center', justifyContent: 'center', flex: 1 },
  pill: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  pillActive: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  iconWrap: { marginBottom: 2 },
  label: {
    color: colors.whiteAlpha60,
    fontSize: fontSize.eyebrow,
    fontWeight: fontWeight.bold as '700',
  },
  labelActive: { color: colors.white },
})
