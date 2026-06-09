import { useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import * as ImagePicker from 'expo-image-picker'
import { useUploadReceipt } from '@/lib/queries/receipts'
import type { UploadResult } from '@/lib/api/upload'
import { Btn } from '@/components/ui/Btn'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'

type Props = { onUploaded: (result: UploadResult) => void }
type Source = 'camera' | 'library'

const CAMERA_DENIED_HINT =
  'Camera access needed. Enable it in iOS Settings → ExpenseClaims → Camera.'
const LIBRARY_DENIED_HINT =
  'Photo library access needed. Enable it in iOS Settings → ExpenseClaims → Photos.'

export function ReceiptPicker({ onUploaded }: Props) {
  const [hint, setHint] = useState<string | null>(null)
  const [uploadedFile, setUploadedFile] = useState<{ filename: string } | null>(null)
  const upload = useUploadReceipt()

  const pick = async (source: Source) => {
    setHint(null)
    const perm = source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) {
      setHint(source === 'camera' ? CAMERA_DENIED_HINT : LIBRARY_DENIED_HINT)
      return
    }
    const result = source === 'camera'
      ? await ImagePicker.launchCameraAsync({ quality: 1, allowsEditing: false })
      : await ImagePicker.launchImageLibraryAsync({
          quality: 1,
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
        })
    if (result.canceled) return
    const asset = result.assets[0]
    try {
      const uploaded = await upload.mutateAsync({
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
      })
      setUploadedFile({ filename: asset.uri.split('/').pop() ?? 'receipt.jpg' })
      onUploaded(uploaded)
    } catch (err) {
      setHint(`Upload failed: ${err instanceof Error ? err.message : 'Unknown error'}`)
    }
  }

  if (uploadedFile) {
    return (
      <View style={styles.uploaded}>
        <View style={styles.fileRow}>
          <Text style={styles.fileName} numberOfLines={1}>{uploadedFile.filename}</Text>
          <Pressable
            onPress={() => setUploadedFile(null)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={styles.remove}>Remove</Text>
          </Pressable>
        </View>
      </View>
    )
  }

  return (
    <View>
      <View style={styles.dropZone}>
        {upload.isPending ? (
          <ActivityIndicator color={colors.brand} size="large" />
        ) : (
          <>
            <Text style={styles.uploadIcon}>⬆</Text>
            <Text style={styles.addLabel}>Add receipt</Text>
            <Text style={styles.hintText}>JPEG, PNG, WebP, or PDF · max 10 MB</Text>
            <View style={styles.btnRow}>
              <Btn variant="secondary" size="sm" onPress={() => pick('camera')}>Camera</Btn>
              <Btn variant="secondary" size="sm" onPress={() => pick('library')}>Library</Btn>
            </View>
          </>
        )}
      </View>
      {hint ? <Text style={styles.permHint}>{hint}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  dropZone: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.borderSoft,
    borderRadius: 12,
    padding: 20,
    backgroundColor: colors.brandHero,
    alignItems: 'center',
    gap: 12,
  },
  uploadIcon: {
    fontSize: 28,
    color: colors.brand,
  },
  addLabel: {
    fontSize: fontSize.bodyLg,
    fontWeight: fontWeight.bold as '700',
    color: colors.text1,
  },
  hintText: {
    fontSize: fontSize.metaLg,
    color: colors.text2,
    marginTop: -8,
  },
  btnRow: {
    flexDirection: 'row',
    gap: space.sm,
    width: '100%',
  },
  permHint: {
    fontSize: fontSize.meta,
    color: colors.errText,
    marginTop: space.xs,
  },
  uploaded: {
    borderWidth: 1,
    borderColor: colors.borderNeutral,
    borderRadius: radius.input,
    padding: space.md,
    backgroundColor: colors.cardSoft,
  },
  fileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fileName: {
    fontSize: fontSize.body,
    color: colors.text1,
    fontWeight: fontWeight.semibold as '600',
    flex: 1,
    marginRight: space.sm,
  },
  remove: {
    fontSize: fontSize.body,
    color: colors.errText,
    fontWeight: fontWeight.semibold as '600',
  },
})
