'use client'

import { useEffect, useState } from 'react'
import { Download, FileText, X } from 'lucide-react'

interface ReceiptPreviewProps {
  claimId: string
  filename: string
  mimeType: string | null
}

export function ReceiptPreview({ claimId, filename, mimeType }: ReceiptPreviewProps) {
  const [open, setOpen] = useState(false)
  const src = `/api/receipts/${claimId}`
  const isPdf = mimeType === 'application/pdf'

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div>
      <div className="mb-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-text-3">
        Receipt
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <FileText className="h-4 w-4 text-text-3" />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-[14px] font-semibold text-brand underline underline-offset-[3px] hover:opacity-80"
        >
          {filename}
        </button>
        <a
          href={src}
          download={filename}
          className="flex h-[30px] items-center gap-1.5 rounded-[7px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-3 text-[12px] font-semibold text-text-2 hover:text-text-1"
        >
          <Download className="h-3 w-3" />
          Download
        </a>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-6"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-[520px] rounded-[16px] bg-card-soft p-6 shadow-[0_24px_80px_rgba(0,0,0,0.3)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <span className="truncate text-[14px] font-bold text-text-1">{filename}</span>
              <div className="flex items-center gap-2">
                <a
                  href={src}
                  download={filename}
                  className="bg-brand-grad flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-[12px] font-bold text-white shadow-[0_2px_8px_rgba(87,26,100,0.25)]"
                >
                  <Download className="h-3 w-3" />
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close preview"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft text-text-2 hover:text-text-1"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="overflow-hidden rounded-lg border border-[var(--border-soft)] bg-page">
              {isPdf ? (
                <iframe src={src} title={filename} className="h-[560px] w-full" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt={filename} className="block w-full" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
