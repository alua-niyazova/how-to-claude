import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

export const TEXT_SCALE_KEY = 'expense-claims-text-scale'
export const LEGACY_TEXT_SCALE_KEY = 'nexora-text-size'

export const MIN_SCALE = 0.85
export const MAX_SCALE = 1.3
export const DEFAULT_SCALE = 1.0

function clamp(v: number): number {
  return Math.min(Math.max(v, MIN_SCALE), MAX_SCALE)
}

function parseScale(raw: string | null): number | null {
  if (raw === null) return null
  const parsed = Number(raw)
  if (!Number.isFinite(parsed)) return null
  return clamp(parsed)
}

interface TextScaleContextValue {
  scale: number
  setScale: (next: number) => Promise<void>
}

export const TextScaleContext = createContext<TextScaleContextValue>({
  scale: DEFAULT_SCALE,
  setScale: async () => {},
})

export function TextScaleProvider({ children }: { children: ReactNode }) {
  const [scale, setScaleState] = useState<number>(DEFAULT_SCALE)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      // Read canonical key first
      const canonicalRaw = await AsyncStorage.getItem(TEXT_SCALE_KEY)
      const canonical = parseScale(canonicalRaw)
      if (canonical !== null) {
        if (mounted) setScaleState(canonical)
        return
      }
      // Canonical missing — try legacy and migrate
      const legacyRaw = await AsyncStorage.getItem(LEGACY_TEXT_SCALE_KEY)
      const legacy = parseScale(legacyRaw)
      if (legacy !== null) {
        await AsyncStorage.setItem(TEXT_SCALE_KEY, String(legacy))
        await AsyncStorage.removeItem(LEGACY_TEXT_SCALE_KEY)
        if (mounted) setScaleState(legacy)
        return
      }
      // Neither key present — stay at default
    })()
    return () => {
      mounted = false
    }
  }, [])

  const setScale = useCallback(async (next: number) => {
    const clamped = clamp(next)
    await AsyncStorage.setItem(TEXT_SCALE_KEY, String(clamped))
    setScaleState(clamped)
  }, [])

  const value = useMemo(() => ({ scale, setScale }), [scale, setScale])

  return <TextScaleContext.Provider value={value}>{children}</TextScaleContext.Provider>
}
