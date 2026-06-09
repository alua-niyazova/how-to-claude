import { Image, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'

export function ReceiptThumb({ uri, size = 64 }: { uri?: string; size?: number }) {
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: radius.iconTile, backgroundColor: colors.borderSoft }}
      />
    )
  }
  return (
    <View style={[styles.placeholder, { width: size, height: size }]}>
      <Text style={styles.label}>receipt.jpg</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: colors.brandLight,
    borderRadius: radius.iconTile,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.sm,
  },
  label: {
    fontSize: fontSize.eyebrow,
    color: colors.text3,
    fontWeight: fontWeight.semibold as '600',
    fontFamily: 'monospace',
  },
})
