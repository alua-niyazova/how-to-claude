'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import type { Permission } from '@expense/shared/permissions'
import { NAV_ITEMS, filterNavItems } from './nav-items'

interface MobileBottomNavProps {
  permissions: Permission[]
}

export function MobileBottomNav({ permissions }: MobileBottomNavProps) {
  const pathname = usePathname()

  const visible = filterNavItems(NAV_ITEMS, permissions)
  if (visible.length === 0) return null

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-[500] flex h-[60px] items-stretch border-t border-white/[0.08] bg-brand-nav md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {visible.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + '/')
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'relative flex flex-1 flex-col items-center justify-center gap-[3px] transition-colors',
              active ? 'text-white' : 'text-white/40 hover:text-white/70',
            )}
          >
            <Icon className="h-5 w-5" />
            <span
              className={cn(
                'text-[10px] tracking-[0.01em]',
                active ? 'font-bold' : 'font-normal',
              )}
            >
              {label}
            </span>
            {active && (
              <span className="absolute bottom-0 h-[2px] w-6 rounded-t-[2px] bg-white" />
            )}
          </Link>
        )
      })}
    </nav>
  )
}
