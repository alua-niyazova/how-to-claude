import { Pressable, StatusBar, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { useSideMenu } from '@/components/SideMenuContext'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'
import { Avatar } from './Avatar'

interface PageHeaderProps {
  title: string
  eyebrow?: string
  userName: string
  trailing?: React.ReactNode
}

export function PageHeader({ title, eyebrow, userName, trailing }: PageHeaderProps) {
  const { open } = useSideMenu()
  return (
    <View style={styles.wrap}>
      <StatusBar barStyle="light-content" />
      <View style={styles.row}>
        <Pressable onPress={open} hitSlop={10} accessibilityLabel="Open menu">
          <View style={styles.avatarRing}>
            <Avatar name={userName} size={36} />
          </View>
        </Pressable>
        <View style={styles.titleStack}>
          {eyebrow ? <Text variant="eyebrow" style={styles.eyebrow}>{eyebrow}</Text> : null}
          <Text variant="header" style={styles.title}>{title}</Text>
        </View>
        <View style={styles.trailing}>{trailing}</View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.brandNav,
    paddingTop: 56,
    paddingBottom: space.md,
    paddingHorizontal: space.mdPlus,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  avatarRing: {
    padding: 2,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  titleStack: { flex: 1 },
  eyebrow: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: fontWeight.bold as '700',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
    marginBottom: 2,
  },
  title: { color: colors.white, fontSize: fontSize.sectionTitle, fontWeight: fontWeight.heavy as '800' },
  trailing: { minWidth: 36, alignItems: 'flex-end' },
})
