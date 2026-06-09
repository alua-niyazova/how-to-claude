'use client'

import { useActionState, useRef } from 'react'
import { Download, Upload } from 'lucide-react'
import { cn } from '@/lib/utils'
import { bulkImportUsers } from '@/app/actions/users'

type ImportRow = NonNullable<Awaited<ReturnType<typeof bulkImportUsers>>['results']>[number]

function csvField(value: string | number | undefined): string {
  const s = value == null ? '' : String(value)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function toCsv<T extends Record<string, unknown>>(rows: T[], columns: (keyof T)[], headers: string[]): string {
  const head = headers.join(',')
  const body = rows.map((r) => columns.map((c) => csvField(r[c] as string | number | undefined)).join(',')).join('\n')
  return `${head}\n${body}\n`
}

function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function timestamp(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`
}

export function CsvImport() {
  const [state, formAction, isPending] = useActionState(bulkImportUsers, null)
  const fileRef = useRef<HTMLInputElement>(null)

  const succeeded = state?.results?.filter((r) => r.status === 'ok').length ?? 0
  const failed = state?.results?.filter((r) => r.status === 'error').length ?? 0

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[14px] bg-card-soft p-6 shadow-soft md:p-7">
        <div className="mb-5 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-brand-light text-brand">
            <Upload className="h-4 w-4" />
          </div>
          <div>
            <div className="mb-1 text-[15px] font-extrabold tracking-[-0.02em] text-text-1">
              Bulk import users
            </div>
            <p className="text-[13px] text-text-2">
              CSV columns:{' '}
              <code className="rounded-md bg-page px-1.5 py-0.5 font-mono text-[12px] text-text-1">
                name, email, role, department
              </code>
              . Multiple roles in <code className="rounded-md bg-page px-1.5 py-0.5 font-mono text-[12px]">role</code>{' '}
              can be comma-separated. Departments must match an active department name exactly.
            </p>
          </div>
        </div>

        <form action={formAction} className="flex flex-col gap-3">
          <input
            ref={fileRef}
            type="file"
            name="file"
            accept=".csv,text/csv"
            required
            className={cn(
              'h-[42px] w-full rounded-[9px] border-[1.5px] border-dashed border-[var(--border-neutral)] bg-page',
              'text-[13px] text-text-2 outline-none focus:border-brand',
              'file:mr-3 file:h-full file:cursor-pointer file:rounded-l-[9px] file:border-0',
              'file:bg-brand-light file:px-3.5 file:text-[12px] file:font-bold file:text-brand',
              'hover:file:bg-[#EFE4F5]',
            )}
          />
          <div className="flex items-center justify-between">
            {state?.error ? (
              <p className="text-[13px] font-medium text-[#B91C1C]">{state.error}</p>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={isPending}
              className="bg-brand-grad flex h-[42px] items-center gap-2 rounded-[9px] px-5 text-[14px] font-bold tracking-[-0.01em] text-white shadow-[0_3px_12px_rgba(87,26,100,0.21)] disabled:opacity-60"
            >
              {isPending ? 'Importing…' : 'Import CSV'}
            </button>
          </div>
        </form>
      </div>

      {state?.results && (
        <div className="rounded-[14px] bg-card-soft p-5 shadow-soft md:p-6">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="text-[13px] font-bold text-text-1">Import results</div>
            <span className="rounded-full bg-[#DCFCE7] px-2.5 py-[3px] text-[11px] font-bold text-[#15803D]">
              {succeeded} OK
            </span>
            {failed > 0 && (
              <span className="rounded-full bg-[#FEF2F2] px-2.5 py-[3px] text-[11px] font-bold text-[#B91C1C]">
                {failed} failed
              </span>
            )}
            <div className="ml-auto flex flex-wrap items-center gap-2">
              {succeeded > 0 && (
                <DownloadButton
                  label="Download credentials"
                  onClick={() => {
                    const rows = (state.results as ImportRow[]).filter((r) => r.status === 'ok')
                    const csv = toCsv(
                      rows,
                      ['name', 'email', 'role', 'department', 'tempPassword'],
                      ['name', 'email', 'role', 'department', 'temp_password'],
                    )
                    downloadCsv(`bulk-import-credentials-${timestamp()}.csv`, csv)
                  }}
                />
              )}
              {failed > 0 && (
                <DownloadButton
                  label="Download failures"
                  onClick={() => {
                    const rows = (state.results as ImportRow[]).filter((r) => r.status === 'error')
                    const csv = toCsv(
                      rows,
                      ['row', 'name', 'email', 'role', 'department', 'message'],
                      ['row', 'name', 'email', 'role', 'department', 'reason'],
                    )
                    downloadCsv(`bulk-import-failures-${timestamp()}.csv`, csv)
                  }}
                />
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-[10px] border border-[var(--border-soft)]">
            <table className="w-full border-collapse text-[13px]">
              <colgroup>
                <col className="w-[60px]" />
                <col />
                <col className="w-[100px]" />
                <col />
              </colgroup>
              <thead>
                <tr className="border-b border-[var(--border-soft)] bg-brand-hero">
                  <Th>Row</Th>
                  <Th>Email</Th>
                  <Th>Status</Th>
                  <Th>Message</Th>
                </tr>
              </thead>
              <tbody>
                {state.results.map((r, i, arr) => (
                  <tr
                    key={r.row}
                    className={cn(
                      i < arr.length - 1 && 'border-b border-[var(--border-soft)]',
                      r.status === 'error' && 'bg-[#FFFBFB]',
                    )}
                  >
                    <td className="px-3 py-2.5 font-mono text-[12px] text-text-3">{r.row}</td>
                    <td className="px-3 py-2.5 text-text-1">{r.email}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2 py-[2px] text-[11px] font-bold',
                          r.status === 'ok'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEF2F2] text-[#B91C1C]',
                        )}
                      >
                        {r.status === 'ok' ? 'OK' : 'Error'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-text-2">{r.message ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.07em] text-text-3">
      {children}
    </th>
  )
}

function DownloadButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-soft)] bg-page px-3',
        'text-[12px] font-semibold text-brand hover:bg-brand-light',
      )}
    >
      <Download className="h-3 w-3" />
      {label}
    </button>
  )
}
