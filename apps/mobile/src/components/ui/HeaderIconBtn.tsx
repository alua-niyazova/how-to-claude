import { Pressable, StyleSheet, View } from 'react-native'
import { colors } from '@/styles/tokens'

interface HeaderIconBtnProps {
  icon: React.ReactNode
  onPress: () => void
  onDark?: boolean
  accessibilityLabel: string
}

export function HeaderIconBtn({ icon, onPress, onDark = false, accessibilityLabel }: HeaderIconBtnProps) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityLabel={accessibilityLabel}
      style={[styles.btn, onDark ? styles.onDark : styles.onLight]}
    >
      <View>{icon}</View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  btn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  onDark: { backgroundColor: 'rgba(255,255,255,0.18)' },
  onLight: { backgroundColor: colors.brandLight },
})
