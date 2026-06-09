import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'
import { Btn } from './Btn'

interface ConfirmRowData {
  label: string
  value: string
}

interface ConfirmSheetProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message?: string
  summary?: ConfirmRowData[]
  children?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  pending?: boolean
}

export function ConfirmSheet({
  open,
  onClose,
  onConfirm,
  title,
  message,
  summary,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  pending = false,
}: ConfirmSheetProps) {
  if (!open) return null
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          {summary && summary.length > 0 ? (
            <View style={styles.summaryBlock}>
              {summary.map((row) => (
                <View key={row.label} style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{row.label}</Text>
                  <Text style={styles.summaryValue}>{row.value}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {children}
          <View style={styles.btnRow}>
            <Btn variant="secondary" size="lg" onPress={onClose} style={styles.btnFlex}>
              {cancelLabel}
            </Btn>
            <Btn
              variant={destructive ? 'destructive' : 'primary'}
              size="lg"
              onPress={onConfirm}
              pending={pending}
              pendingLabel="…"
              style={styles.btnFlex}
            >
              {confirmLabel}
            </Btn>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(13,5,23,0.45)',
  },
  keyboardView: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: space.mdPlus,
    paddingBottom: 40,
    paddingTop: space.md,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderNeutral,
    alignSelf: 'center',
    marginBottom: space.smPlus,
  },
  title: {
    fontSize: 20,
    fontWeight: fontWeight.heavy as '800',
    color: colors.text1,
    letterSpacing: -0.6,
  },
  message: {
    fontSize: fontSize.body,
    color: colors.text2,
    marginTop: space.xs,
    lineHeight: 18,
  },
  summaryBlock: {
    backgroundColor: colors.pageBg,
    borderRadius: 12,
    padding: space.md,
    marginTop: space.md,
    gap: space.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  summaryLabel: {
    fontSize: fontSize.metaLg,
    fontWeight: fontWeight.bold as '700',
    letterSpacing: 0.6,
    color: colors.text3,
    textTransform: 'uppercase',
  },
  summaryValue: {
    fontSize: fontSize.body,
    fontWeight: fontWeight.bold as '700',
    color: colors.text1,
    letterSpacing: -0.1,
    textAlign: 'right',
  },
  btnRow: {
    flexDirection: 'row',
    gap: space.sm,
    marginTop: space.mdPlus,
  },
  btnFlex: { flex: 1 },
})
