import { useContext } from 'react'
import {
  TextScaleContext,
  TEXT_SCALE_KEY,
  LEGACY_TEXT_SCALE_KEY,
  MIN_SCALE,
  MAX_SCALE,
  DEFAULT_SCALE,
} from './TextScaleProvider'

export { TEXT_SCALE_KEY, LEGACY_TEXT_SCALE_KEY, MIN_SCALE, MAX_SCALE, DEFAULT_SCALE }

export function useTextScale() {
  return useContext(TextScaleContext)
}

export function scaleFont(size: number, scale: number) {
  return size * scale
}
