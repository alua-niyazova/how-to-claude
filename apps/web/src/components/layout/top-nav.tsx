'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { ReceiptText, Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { logout } from '@/app/actions/auth'
import type { Permission } from '@expense/shared/permissions'
import { NAV_ITEMS, filterNavItems } from './nav-items'
import { useIsMobile } from '@/lib/hooks/use-is-mobile'

interface TopNavProps {
  userName: string
  permissions: Permission[]
}

export function TopNav({ userName, permissions }: TopNavProps) {
  const pathname = usePathname()
  const isMobile = useIsMobile()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const visible = filterNavItems(NAV_ITEMS, permissions)
  const initials = userName
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <>
      <nav className="flex h-14 shrink-0 items-center border-b border-white/5 bg-brand-nav px-4 md:px-7">
        <Link href="/" className="mr-auto flex shrink-0 items-center gap-[10px] md:mr-11">
          <div className="bg-brand-grad flex h-[30px] w-[30px] items-center justify-center rounded-lg shadow-[0_2px_8px_rgba(87,26,100,0.3)]">
            <ReceiptText className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="text-[15px] font-extrabold tracking-tight text-white">Expense Claims</span>
        </Link>

        <div className="hidden flex-1 gap-0.5 md:flex">
          {visible.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex h-8 items-center rounded-md px-[13px] text-[13px] transition-colors',
                  active
                    ? 'bg-white/10 font-bold text-white'
                    : 'font-normal text-white/60 hover:text-white/85',
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </div>

        <div className="hidden items-center gap-2.5 md:flex">
          <div className="bg-brand-grad flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-extrabold text-white">
            {initials || 'U'}
          </div>
          <div className="leading-tight">
            <div className="text-[13px] font-bold text-white">{userName}</div>
            <form action={logout}>
              <button type="submit" className="text-[11px] text-white/40 hover:text-white/70">
                Sign out
              </button>
            </form>
          </div>
        </div>

        {isMobile && (
          <div className="flex items-center gap-3">
            <div className="bg-brand-grad flex h-[30px] w-[30px] items-center justify-center rounded-full text-[11px] font-extrabold text-white">
              {initials || 'U'}
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="rounded-md p-1.5 text-white/80 hover:text-white"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        )}
      </nav>

      {isMobile && drawerOpen && (
        <div className="fixed inset-0 z-[9000] bg-black/55" onClick={() => setDrawerOpen(false)}>
          <div
            className="absolute inset-y-0 right-0 flex w-[260px] flex-col bg-brand-nav pt-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 pb-4">
              <div className="flex items-center gap-2">
                <div className="bg-brand-grad flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-extrabold text-white">
                  {initials || 'U'}
                </div>
                <div className="leading-tight">
                  <div className="text-[13px] font-bold text-white">{userName}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="text-white/60 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 py-2">
              {visible.map((item) => {
                const active = pathname === item.href || pathname.startsWith(item.href + '/')
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={cn(
                      'flex items-center gap-3 px-5 py-3.5 text-[15px]',
                      active
                        ? 'bg-white/[0.09] font-bold text-white'
                        : 'font-normal text-white/55 hover:text-white/80',
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                    {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand" />}
                  </Link>
                )
              })}
            </div>

            <form action={logout} className="border-t border-white/[0.08] px-5 py-3">
              <button
                type="submit"
                className="text-[13px] font-medium text-white/55 hover:text-white"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
