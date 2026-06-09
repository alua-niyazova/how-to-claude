import { ReceiptText } from 'lucide-react'

const dotGrid: React.CSSProperties = {
  backgroundImage: 'radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)',
  backgroundSize: '28px 28px',
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Mobile brand banner */}
      <div className="relative overflow-hidden bg-brand-nav px-6 py-7 lg:hidden">
        <div className="pointer-events-none absolute inset-0" style={dotGrid} />
        <div className="relative flex items-center gap-2.5">
          <div className="bg-brand-grad flex h-[34px] w-[34px] items-center justify-center rounded-[9px]">
            <ReceiptText className="h-[15px] w-[15px] text-white" />
          </div>
          <span className="text-[16px] font-extrabold tracking-[-0.02em] text-white">Expense Claims</span>
          <span className="ml-auto rounded-full border border-white/[0.12] px-2.5 py-[3px] text-[11px] font-bold uppercase tracking-[0.1em] text-white/35">
            Internal
          </span>
        </div>
      </div>

      {/* Desktop brand panel */}
      <aside className="relative hidden w-[480px] shrink-0 overflow-hidden bg-brand-nav p-14 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0" style={dotGrid} />
        <div
          className="pointer-events-none absolute -bottom-20 -right-20 h-[360px] w-[360px] rounded-full"
          style={{ background: 'rgba(139,43,160,0.18)' }}
        />

        <div className="relative flex items-center gap-3">
          <div className="bg-brand-grad flex h-[38px] w-[38px] items-center justify-center rounded-[10px] shadow-[0_4px_16px_rgba(87,26,100,0.4)]">
            <ReceiptText className="h-[17px] w-[17px] text-white" />
          </div>
          <span className="text-[17px] font-extrabold tracking-[-0.03em] text-white">Expense Claims</span>
        </div>

        <div className="relative">
          <div className="mb-[18px] inline-block rounded-full border border-white/[0.14] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-white/40">
            Internal Platform
          </div>
          <h1 className="mb-4 text-[40px] font-extrabold leading-[1.1] tracking-[-0.04em] text-white">
            Manage expenses.<br />Stay compliant.
          </h1>
          <p className="max-w-[320px] text-[14px] leading-[1.75] text-white/50">
            Submit, track and approve expense claims with automated policy enforcement —
            built for your organisation.
          </p>
        </div>

        <p className="relative text-[12px] text-white/[0.22]">Internal tool · HKD only</p>
      </aside>

      {/* Form panel */}
      <main className="flex flex-1 items-start justify-center overflow-y-auto bg-page lg:items-center">
        <div className="w-full max-w-[400px] px-6 py-10 lg:px-0 lg:py-0">
          {children}
        </div>
      </main>
    </div>
  )
}
