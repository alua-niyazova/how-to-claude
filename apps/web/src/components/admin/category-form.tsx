'use client'

import { useActionState, useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Plus, Tag, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useIsMobile } from '@/lib/hooks/use-is-mobile'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
  createCategory,
  updateCategory,
  deactivateCategory,
  activateCategory,
  type Category,
} from '@/app/actions/categories'

const fieldClass =
  'h-[42px] w-full rounded-[9px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-[13px] text-[14px] text-text-1 outline-none focus:border-brand focus:shadow-[0_0_0_3px_rgba(87,26,100,0.1)] disabled:opacity-60'

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="mb-1.5 flex items-center gap-1 text-[12px] font-bold tracking-[0.03em] text-text-2">
      {children}
      {required && <span className="text-brand">*</span>}
    </label>
  )
}

interface CategoryDialogProps {
  category?: Category
  onClose: () => void
}

function CategoryDialog({ category, onClose }: CategoryDialogProps) {
  const router = useRouter()
  const action = category ? updateCategory : createCategory
  const [state, formAction, isPending] = useActionState(action, null)
  const success = state?.success

  useEffect(() => {
    if (success) {
      toast.success(category ? 'Category updated' : 'Category created')
      router.refresh()
      onClose()
    }
  }, [success, category, router, onClose])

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
            {category ? 'Edit Category' : 'New Category'}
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
          {category
            ? 'Update the category visible to all submitters.'
            : 'Create a new category visible to all submitters.'}
        </p>

        <form action={formAction} className="flex flex-col gap-4">
          {category && <input type="hidden" name="id" value={category.id} />}
          <div>
            <FieldLabel required>Name</FieldLabel>
            <input
              name="name"
              defaultValue={category?.name ?? ''}
              placeholder="e.g. Travel"
              required
              className={fieldClass}
            />
          </div>
          <div>
            <FieldLabel>Description</FieldLabel>
            <textarea
              name="description"
              defaultValue={category?.description ?? ''}
              placeholder="Optional description"
              rows={3}
              className={cn(fieldClass, 'h-auto resize-y px-3.5 py-3 leading-[1.6]')}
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

interface CategoriesManagerProps {
  categories: Category[]
}

export function CategoriesManager({ categories }: CategoriesManagerProps) {
  const router = useRouter()
  const isMobile = useIsMobile()
  const [createOpen, setCreateOpen] = useState(false)
  const [editCategory, setEditCategory] = useState<Category | null>(null)
  const [pendingToggle, setPendingToggle] = useState<Category | null>(null)
  const [isPending, startTransition] = useTransition()

  function runToggle(category: Category) {
    setPendingToggle(null)
    startTransition(async () => {
      const result = category.is_active
        ? await deactivateCategory(category.id)
        : await activateCategory(category.id)

      if (result?.error) toast.error(result.error)
      else {
        toast.success(category.is_active ? 'Category deactivated' : 'Category activated')
        router.refresh()
      }
    })
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="text-[13px] text-text-3">
          {categories.length} categor{categories.length === 1 ? 'y' : 'ies'}
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="bg-brand-grad flex h-9 items-center gap-1.5 rounded-[9px] px-4 text-[13px] font-bold text-white shadow-[0_3px_12px_rgba(87,26,100,0.21)]"
        >
          <Plus className="h-3.5 w-3.5" />
          New Category
        </button>
      </div>

      <div className="overflow-hidden rounded-[14px] bg-card-soft shadow-soft">
        {categories.length === 0 ? (
          <div className="flex flex-col items-center gap-3.5 px-5 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-hero">
              <Tag className="h-5 w-5 text-brand" />
            </div>
            <div>
              <div className="text-[15px] font-bold text-text-1">No categories yet</div>
              <div className="mt-1 text-[13px] text-text-2">Add one to start tagging claims.</div>
            </div>
          </div>
        ) : isMobile ? (
          <div>
            {categories.map((c, i) => (
              <div
                key={c.id}
                className={cn(
                  'flex items-start justify-between gap-3 px-4 py-4',
                  i < categories.length - 1 && 'border-b border-[var(--border-soft)]',
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 text-[14px] font-bold text-text-1">{c.name}</div>
                  <div className="truncate text-[12px] text-text-2">{c.description ?? '—'}</div>
                  <div className="mt-1.5">
                    <ActiveBadge active={c.is_active} />
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditCategory(c)}
                    className="text-[12px] font-bold text-brand"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingToggle(c)}
                    className={cn(
                      'text-[12px] font-semibold',
                      c.is_active ? 'text-[#B91C1C]' : 'text-[#15803D]',
                    )}
                  >
                    {c.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <table className="w-full border-collapse text-[14px]">
            <colgroup>
              <col className="w-[200px]" />
              <col />
              <col className="w-[120px]" />
              <col className="w-[200px]" />
            </colgroup>
            <thead>
              <tr className="border-b border-[var(--border-soft)] bg-brand-hero">
                <Th>Name</Th>
                <Th>Description</Th>
                <Th>Status</Th>
                <Th align="right">{''}</Th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c, i) => (
                <tr
                  key={c.id}
                  className={cn(
                    'transition-colors hover:bg-[#FAF5FD]',
                    i < categories.length - 1 && 'border-b border-[var(--border-soft)]',
                  )}
                >
                  <td className="whitespace-nowrap px-[18px] py-3.5 text-[13px] font-bold text-text-1">
                    {c.name}
                  </td>
                  <td className="max-w-[420px] truncate px-[18px] py-3.5 text-[13px] text-text-2">
                    {c.description ?? '—'}
                  </td>
                  <td className="px-[18px] py-3.5">
                    <ActiveBadge active={c.is_active} />
                  </td>
                  <td className="px-[18px] py-3.5 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setEditCategory(c)}
                        className="text-[13px] font-bold text-brand hover:opacity-80"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingToggle(c)}
                        disabled={isPending}
                        className={cn(
                          'text-[13px] font-semibold disabled:opacity-50',
                          c.is_active ? 'text-[#B91C1C]' : 'text-[#15803D]',
                        )}
                      >
                        {c.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {createOpen && <CategoryDialog onClose={() => setCreateOpen(false)} />}
      {editCategory && (
        <CategoryDialog category={editCategory} onClose={() => setEditCategory(null)} />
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
              ? `Submitters won't be able to pick "${pendingToggle.name}" on new claims. Existing claims keep their category.`
              : `"${pendingToggle.name}" will be selectable on new claims again.`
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
