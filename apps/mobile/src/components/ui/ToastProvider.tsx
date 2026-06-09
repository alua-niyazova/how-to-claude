import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Pressable, StyleSheet } from 'react-native'
import { Text } from '@/components/Text'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'
import { ToastContext, type ToastKind } from './Toast'

interface ToastState {
  kind: ToastKind
  message: string
  id: number
}

const KIND_STYLES: Record<ToastKind, { bg: string; fg: string }> = {
  success: { bg: colors.approvedBg, fg: colors.approvedFg },
  error: { bg: colors.errBg, fg: colors.errText },
  info: { bg: colors.pendingBg, fg: colors.pendingFg },
  warning: { bg: '#FEF9C3', fg: '#854D0E' },
  loading: { bg: colors.brandLight, fg: colors.brand },
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null)
  const slide = useRef(new Animated.Value(-80)).current
  const idRef = useRef(0)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const dismiss = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    Animated.timing(slide, { toValue: -80, duration: 150, useNativeDriver: true }).start(() => {
      setToast(null)
    })
  }, [slide])

  const show = useCallback(
    (kind: ToastKind, message: string) => {
      idRef.current += 1
      setToast({ kind, message, id: idRef.current })
      slide.setValue(-80)
      Animated.timing(slide, { toValue: 64, duration: 220, useNativeDriver: true }).start()
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        Animated.timing(slide, { toValue: -80, duration: 150, useNativeDriver: true }).start(() => {
          setToast(null)
        })
      }, 2800)
    },
    [slide],
  )

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  const api = useMemo(() => ({ show }), [show])
  const palette = toast ? KIND_STYLES[toast.kind] : null

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast && palette ? (
        <Animated.View
          style={[
            styles.wrap,
            { backgroundColor: palette.bg, transform: [{ translateY: slide }] },
          ]}
        >
          <Pressable onPress={dismiss} style={styles.pressable}>
            <Text style={[styles.text, { color: palette.fg }]}>{toast.message}</Text>
          </Pressable>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  )
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: space.md,
    right: space.md,
    borderRadius: radius.button,
    paddingVertical: space.smPlus,
    paddingHorizontal: space.md,
  },
  pressable: { flex: 1 },
  text: { fontSize: fontSize.body, fontWeight: fontWeight.semibold as '600' },
})
