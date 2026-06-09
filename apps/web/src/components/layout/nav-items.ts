import { ReceiptText, CheckSquare, Users, BarChart2, Settings } from 'lucide-react'
import type { Permission } from '@expense/shared/permissions'

export type NavItem = {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  permission: Permission
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'My Claims', href: '/claims',          icon: ReceiptText, permission: 'CLAIM_SUBMIT' },
  { label: 'Approvals', href: '/approvals',       icon: CheckSquare, permission: 'CLAIM_APPROVE' },
  { label: 'My Team',   href: '/team',            icon: Users,       permission: 'CLAIM_APPROVE' },
  { label: 'Finance',   href: '/finance/claims',  icon: BarChart2,   permission: 'CLAIM_VIEW_APPROVED_ALL' },
  { label: 'Admin',     href: '/admin/dashboard', icon: Settings,    permission: 'USER_MANAGE' },
]

export function filterNavItems(items: readonly NavItem[], perms: readonly string[]): NavItem[] {
  return items.filter((i) => perms.includes(i.permission))
}
