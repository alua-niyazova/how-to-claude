import { createContext, useContext } from 'react'

export type ToastKind = 'success' | 'error' | 'info' | 'warning' | 'loading'

export interface ToastApi {
  show: (kind: ToastKind, message: string) => void
}

export const ToastContext = createContext<ToastApi | null>(null)

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
