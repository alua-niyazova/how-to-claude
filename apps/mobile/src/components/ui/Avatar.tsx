import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { brandGradient, colors, fontWeight } from '@/styles/tokens'

interface AvatarProps {
  name: string
  size?: number
  gradient?: boolean
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function Avatar({ name, size = 36, gradient = true }: AvatarProps) {
  const initials = initialsOf(name)
  const fs = size * 0.4
  const Inner = <Text style={[styles.initials, { fontSize: fs }]}>{initials}</Text>
  const dim = { width: size, height: size, borderRadius: size / 2 }
  if (!gradient) {
    return <View style={[styles.solid, dim]}>{Inner}</View>
  }
  return (
    <LinearGradient colors={[...brandGradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.gradient, dim]}>
      {Inner}
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  gradient: { alignItems: 'center', justifyContent: 'center' },
  solid: { backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  initials: { color: colors.white, fontWeight: fontWeight.heavy as '800' },
})
