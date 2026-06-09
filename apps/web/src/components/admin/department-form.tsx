'use client'

import { useActionState, useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Building2, Plus, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useIsMobile } from '@/lib/hooks/use-is-mobile'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
  createDepartment,
  updateDepartment,
  deactivateDepartment,
  activateDepartment,
  type Department,
} from '@/app/actions/departments'

const fieldClass =
  'h-[42px] w-full rounded-[9px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-[13px] text-[14px] text-text-1 outline-none focus:border-brand focus:shadow-[0_0_0_3px_rgba(87,26,100,0.1)] disabled:opacity-60'

interface DepartmentDialogProps {
  department?: Department
  onClose: () => void
}

function DepartmentDialog({ department, onClose }: DepartmentDialogProps) {
  const router = useRouter()
  const action = department ? updateDepartment : createDepartment
  const [state, formAction, isPending] = useActionState(action, null)
  const success = state?.success

  useEffect(() => {
    if (success) {
      toast.success(department ? 'Department updated' : 'Department created')
      router.refresh()
      onClose()
    }
  }, [success, department, router, onClose])

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-[rgba(13,5,23,0.52)] p-6 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] rounded-[18px] bg-card-soft p-9 shadow-[0_32px_80px_rgba(0,0,0,0.24)]"
      >
        <div className="mb-2 flex items-start justify-between gap-3">
          <div className="text-[18px] font-extrabold tracking-[-0.03em] text-text-1">
            {department ? 'Edit Department' : 'New Department'}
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
          Departments scope manager visibility on /team and route claims to the right approvers.
        </p>

        <form action={formAction} className="flex flex-col gap-4">
          {department && <input type="hidden" name="id" value={department.id} />}
          <div>
            <label className="mb-1.5 flex items-center gap-1 text-[12px] font-bold tracking-[0.03em] text-text-2">
              Name <span className="text-brand">*</span>
            </label>
            <input
              name="name"
              defaultValue={department?.name ?? ''}
              placeholder="e.g. Engineering"
              required
              className={fieldClass}
            />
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

interface DepartmentsManagerProps {
  departments: Department[]
}

export function DepartmentsManager({ departments }: DepartmentsManagerProps) {
  const router = useRouter()
  const isMobile = useIsMobile()
  const [createOpen, setCreateOpen] = useState(false)
  const [editDept, setEditDept] = useState<Department | null>(null)
  const [pendingToggle, setPendingToggle] = useState<Department | null>(null)
  const [isPending, startTransition] = useTransition()

  function runToggle(dept: Department) {
    setPendingToggle(null)
    startTransition(async () => {
      const result = dept.is_active
        ? await deactivateDepartment(dept.id)
        : await activateDepartment(dept.id)
      if (result?.error) toast.error(result.error)
      else {
        toast.success(dept.is_active ? 'Department deactivated' : 'Department activated')
        router.refresh()
      }
    })
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="text-[13px] text-text-3">
          {departments.length} department{departments.length === 1 ? '' : 's'}
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="bg-brand-grad flex h-9 items-center gap-1.5 rounded-[9px] px-4 text-[13px] font-bold text-white shadow-[0_3px_12px_rgba(87,26,100,0.21)]"
        >
          <Plus className="h-3.5 w-3.5" />
          New Department
        </button>
      </div>

      <div className="overflow-hidden rounded-[14px] bg-card-soft shadow-soft">
        {departments.length === 0 ? (
          <div className="flex flex-col items-center gap-3.5 px-5 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-hero">
              <Building2 className="h-5 w-5 text-brand" />
            </div>
            <div>
              <div className="text-[15px] font-bold text-text-1">No departments yet</div>
              <div className="mt-1 text-[13px] text-text-2">Add one to organize your team.</div>
            </div>
          </div>
        ) : isMobile ? (
          <div>
            {departments.map((d, i) => (
              <div
                key={d.id}
                className={cn(
                  'flex items-center justify-between gap-3 px-4 py-4',
                  i < departments.length - 1 && 'border-b border-[var(--border-soft)]',
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-bold text-text-1">{d.name}</div>
                  <div className="mt-1.5">
                    <ActiveBadge active={d.is_active} />
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditDept(d)}
                    className="text-[12px] font-bold text-brand"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingToggle(d)}
                    className={cn(
                      'text-[12px] font-semibold',
                      d.is_active ? 'text-[#B91C1C]' : 'text-[#15803D]',
                    )}
                  >
                    {d.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <table className="w-full border-collapse text-[14px]">
            <colgroup>
              <col />
              <col className="w-[140px]" />
              <col className="w-[200px]" />
            </colgroup>
            <thead>
              <tr className="border-b border-[var(--border-soft)] bg-brand-hero">
                <Th>Name</Th>
                <Th>Status</Th>
                <Th align="right">{''}</Th>
              </tr>
            </thead>
            <tbody>
              {departments.map((d, i) => (
                <tr
                  key={d.id}
                  className={cn(
                    'transition-colors hover:bg-[#FAF5FD]',
                    i < departments.length - 1 && 'border-b border-[var(--border-soft)]',
                  )}
                >
                  <td className="whitespace-nowrap px-[18px] py-3.5 text-[13px] font-bold text-text-1">
                    {d.name}
                  </td>
                  <td className="px-[18px] py-3.5">
                    <ActiveBadge active={d.is_active} />
                  </td>
                  <td className="px-[18px] py-3.5 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setEditDept(d)}
                        className="text-[13px] font-bold text-brand hover:opacity-80"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingToggle(d)}
                        disabled={isPending}
                        className={cn(
                          'text-[13px] font-semibold disabled:opacity-50',
                          d.is_active ? 'text-[#B91C1C]' : 'text-[#15803D]',
                        )}
                      >
                        {d.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {createOpen && <DepartmentDialog onClose={() => setCreateOpen(false)} />}
      {editDept && <DepartmentDialog department={editDept} onClose={() => setEditDept(null)} />}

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
              ? `New users won't be assignable to "${pendingToggle.name}". Existing users keep their assignment.`
              : `"${pendingToggle.name}" will be assignable again.`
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
