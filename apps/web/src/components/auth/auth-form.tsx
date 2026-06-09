'use client'

import * as React from 'react'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export const authFieldClass =
  'h-[42px] w-full rounded-[9px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-[13px] text-[14px] text-text-1 outline-none transition-[border-color,box-shadow] placeholder:text-text-3 focus:border-brand focus:shadow-[0_0_0_3px_rgba(87,26,100,0.1)] disabled:opacity-60'

export function AuthHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-9">
      <h2 className="mb-1.5 text-[24px] font-extrabold tracking-[-0.04em] text-text-1 lg:text-[30px]">
        {title}
      </h2>
      <p className="text-[14px] text-text-2">{subtitle}</p>
    </div>
  )
}

export function FieldLabel({
  htmlFor,
  required,
  children,
  trailing,
}: {
  htmlFor?: string
  required?: boolean
  children: React.ReactNode
  trailing?: React.ReactNode
}) {
  return (
    <div className="mb-1.5 flex items-center justify-between">
      <label
        htmlFor={htmlFor}
        className="text-[12px] font-bold tracking-[0.03em] text-text-2"
      >
        {children}
        {required && <span className="ml-0.5 text-brand">*</span>}
      </label>
      {trailing}
    </div>
  )
}

export function AuthError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <div className="rounded-[9px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-[13px] font-medium text-[#B91C1C]">
      {message}
    </div>
  )
}

export function AuthSuccess({ message }: { message?: string }) {
  if (!message) return null
  return (
    <div className="rounded-[9px] border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2.5 text-[13px] font-medium text-[#15803D]">
      {message}
    </div>
  )
}

type SubmitProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  pending?: boolean
  pendingLabel?: string
  withArrow?: boolean
}

export function AuthSubmit({
  children,
  pending,
  pendingLabel,
  withArrow = true,
  className,
  ...rest
}: SubmitProps) {
  return (
    <button
      type="submit"
      disabled={pending || rest.disabled}
      className={cn(
        'bg-brand-grad mt-1.5 flex h-[46px] w-full items-center justify-center gap-1.5',
        'rounded-[10px] text-[14px] font-bold tracking-[-0.01em] text-white',
        'shadow-[0_4px_20px_rgba(87,26,100,0.27)] transition-opacity',
        'hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
      {...rest}
    >
      {pending ? pendingLabel ?? 'Working…' : children}
      {!pending && withArrow && <ArrowRight className="h-4 w-4" />}
    </button>
  )
}

export function AuthGhostLink({
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="text-[12px] font-bold text-brand transition-opacity hover:opacity-80"
      {...rest}
    >
      {children}
    </button>
  )
}
