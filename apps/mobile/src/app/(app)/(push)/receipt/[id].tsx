import { useEffect, useState } from 'react'
import { ActivityIndicator, Image, Pressable, StatusBar, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { fetchReceiptDataUri } from '@/lib/api/receipts'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'

export default function ReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const [uri, setUri] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      fetchReceiptDataUri(id).then(setUri).catch((e: unknown) => setError(String(e)))
    }
  }, [id])

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityLabel="Close receipt"
          style={styles.closeHit}
        >
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </View>

      {uri ? (
        <Image
          source={{ uri }}
          style={styles.image}
          resizeMode="contain"
          accessibilityLabel="Receipt image"
        />
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <View style={styles.center}>
          <ActivityIndicator color={colors.white} size="large" />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.black },
  header: {
    position: 'absolute',
    top: 0,
    right: 0,
    zIndex: 10,
    paddingTop: 56,
    paddingRight: space.mdPlus,
  },
  closeHit: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: space.smPlus,
    paddingVertical: space.sm,
    borderRadius: 999,
  },
  closeText: {
    color: colors.white,
    fontSize: fontSize.button,
    fontWeight: fontWeight.bold as '700',
  },
  image: { flex: 1, width: '100%' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { color: colors.white, fontSize: fontSize.body },
})
