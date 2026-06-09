import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

interface SideMenuContextValue {
  isOpen: boolean
  open: () => void
  close: () => void
}

const SideMenuContext = createContext<SideMenuContextValue | null>(null)

export function SideMenuProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const open = useCallback(() => setIsOpen(true), [])
  const close = useCallback(() => setIsOpen(false), [])
  return <SideMenuContext.Provider value={{ isOpen, open, close }}>{children}</SideMenuContext.Provider>
}

export function useSideMenu(): SideMenuContextValue {
  const ctx = useContext(SideMenuContext)
  if (!ctx) throw new Error('useSideMenu must be used within SideMenuProvider')
  return ctx
}
