import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

interface BackButtonProps {
  href: string
  label?: string
}

export function BackButton({ href, label = 'Back' }: BackButtonProps) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-soft)] bg-card-soft px-3 py-1.5 text-[13px] font-semibold text-text-2 shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:text-text-1"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      {label}
    </Link>
  )
}
