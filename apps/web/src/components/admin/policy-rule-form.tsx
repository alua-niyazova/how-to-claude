'use client'

import { useActionState, useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Plus, ShieldCheck, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useIsMobile } from '@/lib/hooks/use-is-mobile'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
  createPolicyRule,
  updatePolicyRule,
  deactivatePolicyRule,
  activatePolicyRule,
  type PolicyRule,
} from '@/app/actions/policy-rules'
import { formatHKD } from '@expense/shared/formatters'
import type { Category } from '@/app/actions/categories'
import type { Department } from '@/app/actions/departments'

const POLICY_TYPES = [
  { value: 'MAX_CATEGORY_MONTH', label: 'Category Monthly Limit' },
  { value: 'MONTHLY_LIMIT',      label: 'Overall Monthly Limit' },
  { value: 'RECEIPT_REQUIRED',   label: 'Receipt Required' },
  { value: 'DUPLICATE_CHECK',    label: 'Duplicate Detection' },
] as const

const TYPE_LABEL: Record<string, string> = Object.fromEntries(POLICY_TYPES.map((t) => [t.value, t.label]))

const LIMIT_TYPES = new Set(['MAX_CATEGORY_MONTH', 'MONTHLY_LIMIT'])

const fieldClass =
  'h-[42px] w-full rounded-[9px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-[13px] text-[14px] text-text-1 outline-none focus:border-brand focus:shadow-[0_0_0_3px_rgba(87,26,100,0.1)] disabled:opacity-60'

interface PolicyRuleDialogProps {
  rule?: PolicyRule
  categories: Category[]
  departments: Department[]
  onClose: () => void
}

function PolicyRuleDialog({ rule, categories, departments, onClose }: PolicyRuleDialogProps) {
  const router = useRouter()
  const action = rule ? updatePolicyRule : createPolicyRule
  const [state, formAction, isPending] = useActionState(action, null)
  const [selectedType, setSelectedType] = useState(rule?.type ?? 'MAX_CATEGORY_MONTH')
  const success = state?.success

  useEffect(() => {
    if (success) {
      toast.success(rule ? 'Policy rule updated' : 'Policy rule created')
      router.refresh()
      onClose()
    }
  }, [success, rule, router, onClose])

  const showAmount = LIMIT_TYPES.has(selectedType)
  const showCategory = selectedType === 'MAX_CATEGORY_MONTH'

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-[rgba(13,5,23,0.52)] p-6 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[480px] rounded-[18px] bg-card-soft p-9 shadow-[0_32px_80px_rgba(0,0,0,0.24)]"
      >
        <div className="mb-2 flex items-start justify-between gap-3">
          <div className="text-[18px] font-extrabold tracking-[-0.03em] text-text-1">
            {rule ? 'Edit Policy Rule' : 'New Policy Rule'}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="-mr-2 -mt-2 rounded-md p-1 text-text-3 hover:text-text-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-6 text-[13px] text-text-2">
          Policies apply to all new submissions. Existing claims are not affected.
        </p>

        <form action={formAction} className="flex flex-col gap-4">
          {rule && <input type="hidden" name="id" value={rule.id} />}
          <input type="hidden" name="type" value={selectedType} />

          <div>
            <Label required>Name</Label>
            <input
              name="name"
              defaultValue={rule?.name ?? ''}
              placeholder="e.g. Travel monthly cap"
              required
              className={fieldClass}
            />
          </div>

          <div>
            <Label required>Type</Label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as typeof selectedType)}
              className={cn(fieldClass, 'cursor-pointer appearance-none')}
            >
              {POLICY_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {showAmount && (
            <div>
              <Label required>Max Amount (HKD)</Label>
              <input
                name="max_amount"
                type="number"
                min="0.01"
                step="0.01"
                defaultValue={rule?.max_amount ?? ''}
                placeholder="e.g. 5000"
                required
                className={fieldClass}
              />
            </div>
          )}

          {showCategory && (
            <div>
              <Label optional>Category (blank = all)</Label>
              <select
                name="category_id"
                defaultValue={rule?.category_id ?? '__all__'}
                className={cn(fieldClass, 'cursor-pointer appearance-none')}
              >
                <option value="__all__">All categories</option>
                {categories
                  .filter((c) => c.is_active)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div>
            <Label optional>Department (blank = all)</Label>
            <select
              name="department_id"
              defaultValue={rule?.department_id ?? '__all__'}
              className={cn(fieldClass, 'cursor-pointer appearance-none')}
            >
              <option value="__all__">All departments</option>
              {departments
                .filter((d) => d.is_active)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>
          </div>

          {state?.error && (
            <div className="rounded-[9px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-[13px] font-medium text-[#B91C1C]">
              {state.error}
            </div>
          )}

          <div className="mt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex h-11 items-center rounded-[10px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-5 text-[14px] font-semibold text-text-2 hover:text-text-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="bg-brand-grad flex h-11 items-center rounded-[10px] px-5 text-[14px] font-bold tracking-[-0.01em] text-white shadow-[0_4px_16px_rgba(87,26,100,0.27)] disabled:opacity-60"
            >
              {isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Label({
  children,
  required,
  optional,
}: {
  children: React.ReactNode
  required?: boolean
  optional?: boolean
}) {
  return (
    <label className="mb-1.5 flex items-center gap-1 text-[12px] font-bold tracking-[0.03em] text-text-2">
      {children}
      {required && <span className="text-brand">*</span>}
      {optional && <span className="font-medium text-text-3">(optional)</span>}
    </label>
  )
}

interface PolicyRulesManagerProps {
  rules: PolicyRule[]
  categories: Category[]
  departments: Department[]
}

export function PolicyRulesManager({ rules, categories, departments }: PolicyRulesManagerProps) {
  const router = useRouter()
  const isMobile = useIsMobile()
  const [createOpen, setCreateOpen] = useState(false)
  const [editRule, setEditRule] = useState<PolicyRule | null>(null)
  const [pendingToggle, setPendingToggle] = useState<PolicyRule | null>(null)
  const [isPending, startTransition] = useTransition()

  function runToggle(rule: PolicyRule) {
    setPendingToggle(null)
    startTransition(async () => {
      const result = rule.is_active
        ? await deactivatePolicyRule(rule.id)
        : await activatePolicyRule(rule.id)
      if (result?.error) toast.error(result.error)
      else {
        toast.success(rule.is_active ? 'Rule deactivated' : 'Rule activated')
        router.refresh()
      }
    })
  }

  return (
    <>
      <div className="mb-3 flex items-start justify-between gap-3 rounded-[10px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
          <p className="text-[13px] font-medium text-[#92400E]">
            Policy changes apply to all new submissions. Existing claims in progress are not affected.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="bg-brand-grad flex h-9 shrink-0 items-center gap-1.5 rounded-[9px] px-4 text-[13px] font-bold text-white shadow-[0_3px_12px_rgba(87,26,100,0.21)]"
        >
          <Plus className="h-3.5 w-3.5" />
          New Rule
        </button>
      </div>

      <div className="overflow-hidden rounded-[14px] bg-card-soft shadow-soft">
        {rules.length === 0 ? (
          <div className="flex flex-col items-center gap-3.5 px-5 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-hero">
              <ShieldCheck className="h-5 w-5 text-brand" />
            </div>
            <div>
              <div className="text-[15px] font-bold text-text-1">No policy rules yet</div>
              <div className="mt-1 text-[13px] text-text-2">Add one to start enforcing limits.</div>
            </div>
          </div>
        ) : isMobile ? (
          <div>
            {rules.map((rule, i) => {
              const category = rule.category as { name: string } | null
              const department = rule.department as { name: string } | null
              return (
                <div
                  key={rule.id}
                  className={cn(
                    'px-4 py-4',
                    i < rules.length - 1 && 'border-b border-[var(--border-soft)]',
                    !rule.is_active && 'opacity-60',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 text-[14px] font-bold text-text-1">{rule.name}</div>
                      <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[12px] text-text-2">
                        <span className="rounded-md bg-brand-hero px-2 py-[2px] text-[11px] font-bold text-text-1">
                          {TYPE_LABEL[rule.type] ?? rule.type}
                        </span>
                        {rule.max_amount != null && (
                          <span className="font-bold text-text-1 tabular-nums">
                            {formatHKD(Number(rule.max_amount))}
                          </span>
                        )}
                      </div>
                      <div className="text-[12px] text-text-3">
                        {category?.name ?? 'All categories'} · {department?.name ?? 'All departments'}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <ActiveBadge active={rule.is_active} />
                      <button
                        type="button"
                        onClick={() => setEditRule(rule)}
                        className="text-[12px] font-bold text-brand"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingToggle(rule)}
                        className={cn(
                          'text-[12px] font-semibold',
                          rule.is_active ? 'text-[#B91C1C]' : 'text-[#15803D]',
                        )}
                      >
                        {rule.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <table className="w-full border-collapse text-[14px]">
            <colgroup>
              <col />
              <col className="w-[200px]" />
              <col className="w-[140px]" />
              <col className="w-[140px]" />
              <col className="w-[140px]" />
              <col className="w-[120px]" />
              <col className="w-[200px]" />
            </colgroup>
            <thead>
              <tr className="border-b border-[var(--border-soft)] bg-brand-hero">
                <Th>Name</Th>
                <Th>Type</Th>
                <Th>Category</Th>
                <Th>Department</Th>
                <Th align="right">Max</Th>
                <Th>Status</Th>
                <Th align="right">{''}</Th>
              </tr>
            </thead>
            <tbody>
              {rules.map((rule, i) => {
                const category = rule.category as { name: string } | null
                const department = rule.department as { name: string } | null
                return (
                  <tr
                    key={rule.id}
                    className={cn(
                      'transition-colors hover:bg-[#FAF5FD]',
                      i < rules.length - 1 && 'border-b border-[var(--border-soft)]',
                      !rule.is_active && 'opacity-60',
                    )}
                  >
                    <td className="px-[18px] py-3.5 text-[13px] font-bold text-text-1">{rule.name}</td>
                    <td className="px-[18px] py-3.5">
                      <span className="rounded-md bg-brand-hero px-2.5 py-1 text-[11px] font-bold text-text-1">
                        {TYPE_LABEL[rule.type] ?? rule.type}
                      </span>
                    </td>
                    <td className="px-[18px] py-3.5 text-[13px] text-text-2">
                      {category?.name ?? <span className="text-text-3">All</span>}
                    </td>
                    <td className="px-[18px] py-3.5 text-[13px] text-text-2">
                      {department?.name ?? <span className="text-text-3">All</span>}
                    </td>
                    <td className="whitespace-nowrap px-[18px] py-3.5 text-right text-[13px] font-bold text-text-1 tabular-nums">
                      {rule.max_amount != null ? (
                        formatHKD(Number(rule.max_amount))
                      ) : (
                        <span className="text-text-3">—</span>
                      )}
                    </td>
                    <td className="px-[18px] py-3.5">
                      <ActiveBadge active={rule.is_active} />
                    </td>
                    <td className="px-[18px] py-3.5 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => setEditRule(rule)}
                          className="text-[13px] font-bold text-brand hover:opacity-80"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingToggle(rule)}
                          disabled={isPending}
                          className={cn(
                            'text-[13px] font-semibold disabled:opacity-50',
                            rule.is_active ? 'text-[#B91C1C]' : 'text-[#15803D]',
                          )}
                        >
                          {rule.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {createOpen && (
        <PolicyRuleDialog
          categories={categories}
          departments={departments}
          onClose={() => setCreateOpen(false)}
        />
      )}
      {editRule && (
        <PolicyRuleDialog
          key={editRule.id}
          rule={editRule}
          categories={categories}
          departments={departments}
          onClose={() => setEditRule(null)}
        />
      )}

      {pendingToggle && (
        <ConfirmDialog
          open={!!pendingToggle}
          onOpenChange={(o) => !o && setPendingToggle(null)}
          title={
            pendingToggle.is_active
              ? `Deactivate ${pendingToggle.name}?`
              : `Reactivate ${pendingToggle.name}?`
          }
          description={
            pendingToggle.is_active
              ? `New submissions won't be checked against "${pendingToggle.name}" until it's reactivated.`
              : `"${pendingToggle.name}" will start enforcing on new submissions.`
          }
          confirmLabel={pendingToggle.is_active ? 'Deactivate' : 'Reactivate'}
          variant={pendingToggle.is_active ? 'destructive' : undefined}
          onConfirm={() => runToggle(pendingToggle)}
          disabled={isPending}
        />
      )}
    </>
  )
}

function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11px] font-bold',
        active ? 'bg-[#DCFCE7] text-[#15803D]' : 'bg-[#F3F4F6] text-[#9CA3AF]',
      )}
    >
      <span
        className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-[#15803D]' : 'bg-[#9CA3AF]')}
      />
      {active ? 'Active' : 'Inactive'}
    </span>
  )
}

function Th({
  children,
  align = 'left',
}: {
  children: React.ReactNode
  align?: 'left' | 'right'
}) {
  return (
    <th
      className={cn(
        'px-[18px] py-2.5 text-[11px] font-bold uppercase tracking-[0.07em] text-text-3',
        align === 'right' ? 'text-right' : 'text-left',
      )}
    >
      {children}
    </th>
  )
}
