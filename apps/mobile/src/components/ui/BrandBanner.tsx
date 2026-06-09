import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { useSideMenu } from '@/components/SideMenuContext'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'
import { Avatar } from './Avatar'

interface BrandBannerProps {
  eyebrow?: string
  title: string
  subtitle?: string
  userName: string
  trailing?: React.ReactNode
}

export function BrandBanner({ eyebrow, title, subtitle, userName, trailing }: BrandBannerProps) {
  const { open } = useSideMenu()
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Pressable onPress={open} hitSlop={10} accessibilityLabel="Open menu">
          <View style={styles.avatarRing}>
            <Avatar name={userName} size={36} />
          </View>
        </Pressable>
        <View style={styles.titleStack}>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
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
    paddingBottom: space.lg,
    paddingHorizontal: space.mdPlus,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  avatarRing: { padding: 2, borderRadius: 999, borderWidth: 2, borderColor: 'rgba(255,255,255,0.22)' },
  titleStack: { flex: 1 },
  eyebrow: {
    fontSize: 9, color: colors.whiteAlpha60, fontWeight: fontWeight.bold as '700',
    textTransform: 'uppercase', letterSpacing: 1.4, marginBottom: 4,
  },
  title: { color: colors.white, fontSize: fontSize.bannerTitle, fontWeight: fontWeight.heavy as '800' },
  subtitle: { color: 'rgba(255,255,255,0.7)', fontSize: fontSize.body, marginTop: 2 },
  trailing: { minWidth: 36, alignItems: 'flex-end' },
})
