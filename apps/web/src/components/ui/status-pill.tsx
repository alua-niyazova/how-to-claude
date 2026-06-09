import { cn } from '@/lib/utils'

export type ClaimStatusValue = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'

const STATUS_CFG: Record<ClaimStatusValue, { label: string; className: string }> = {
  APPROVED:  { label: 'Approved',  className: 'bg-[#DCFCE7] text-[#15803D]' },
  PENDING:   { label: 'Pending',   className: 'bg-[#EFF6FF] text-[#1D4ED8]' },
  REJECTED:  { label: 'Rejected',  className: 'bg-[#FEF2F2] text-[#B91C1C]' },
  DRAFT:     { label: 'Draft',     className: 'bg-[#F3F4F6] text-[#6B7280]' },
  CANCELLED: { label: 'Cancelled', className: 'bg-[#F3F4F6] text-[#6B7280]' },
}

export function StatusPill({ status, className }: { status: ClaimStatusValue; className?: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.DRAFT
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-[9px] py-[3px]',
        'text-[11px] font-bold uppercase tracking-[0.05em]',
        cfg.className,
        className,
      )}
    >
      {cfg.label}
    </span>
  )
}
