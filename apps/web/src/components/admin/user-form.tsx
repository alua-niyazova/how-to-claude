'use client'

import { useActionState, useEffect, useMemo, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Check, Copy, Plus, Search, Upload, Users, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useIsMobile } from '@/lib/hooks/use-is-mobile'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
  createUser,
  updateUser,
  deactivateUser,
  activateUser,
  type UserRow,
  type AssignableRole,
} from '@/app/actions/users'
import type { Department } from '@/app/actions/departments'

const fieldClass =
  'h-[42px] w-full rounded-[9px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-[13px] text-[14px] text-text-1 outline-none focus:border-brand focus:shadow-[0_0_0_3px_rgba(87,26,100,0.1)] disabled:opacity-60'

const ROLE_TONE: Record<string, string> = {
  admin:           'bg-[#FEF3C7] text-[#92400E]',
  finance_operator:'bg-[#ECFDF5] text-[#065F46]',
  claim_approver:  'bg-brand-light text-brand',
  claim_submitter: 'bg-[#F3F4F6] text-[#374151]',
}

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="mb-1.5 flex items-center gap-1 text-[12px] font-bold tracking-[0.03em] text-text-2">
      {children}
      {required && <span className="text-brand">*</span>}
    </label>
  )
}

function TempPasswordReveal({ password }: { password: string }) {
  const [copied, setCopied] = useState(false)
  function handleCopy() {
    navigator.clipboard.writeText(password)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="rounded-[10px] border border-[var(--border-soft)] bg-page p-4">
      <div className="mb-1 text-[13px] font-bold text-text-1">Temporary password</div>
      <div className="mb-3 text-[12px] text-text-2">
        Share this with the user. It won&apos;t be shown again.
      </div>
      <div className="flex items-center gap-2">
        <code className="flex-1 truncate rounded-md border border-[var(--border-soft)] bg-card-soft px-3 py-2 font-mono text-[13px] text-text-1">
          {password}
        </code>
        <button
          type="button"
          onClick={handleCopy}
          className="flex h-9 items-center gap-1.5 rounded-md border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-3 text-[12px] font-semibold text-text-2 hover:text-text-1"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  )
}

interface UserDialogProps {
  user?: UserRow
  departments: Department[]
  roles: AssignableRole[]
  onClose: () => void
}

function UserDialog({ user, departments, roles, onClose }: UserDialogProps) {
  const router = useRouter()
  const action = user ? updateUser : createUser
  const [state, formAction, isPending] = useActionState(action, null)
  const success = state?.success
  const tempPassword = state?.tempPassword
  const isEdit = !!user
  const currentRoleIds = useMemo(
    () => new Set((user?.user_roles ?? []).map((ur) => ur.role_id)),
    [user],
  )

  useEffect(() => {
    if (success && !tempPassword) {
      toast.success(isEdit ? 'User updated' : 'User created')
      router.refresh()
      onClose()
    }
  }, [success, tempPassword, isEdit, router, onClose])

  function handleClose() {
    if (tempPassword) router.refresh()
    onClose()
  }

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-[rgba(13,5,23,0.52)] p-6 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[480px] rounded-[18px] bg-card-soft p-9 shadow-[0_32px_80px_rgba(0,0,0,0.24)]"
      >
        <div className="mb-2 flex items-start justify-between gap-3">
          <div className="text-[18px] font-extrabold tracking-[-0.03em] text-text-1">
            {isEdit ? 'Edit user' : 'New user'}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={handleClose}
            className="-mr-2 -mt-2 rounded-md p-1 text-text-3 hover:text-text-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {tempPassword ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-[9px] border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2.5 text-[13px] font-medium text-[#15803D]">
              User created successfully.
            </div>
            <TempPasswordReveal password={tempPassword} />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleClose}
                className="bg-brand-grad flex h-11 items-center rounded-[10px] px-5 text-[14px] font-bold tracking-[-0.01em] text-white shadow-[0_4px_16px_rgba(87,26,100,0.27)]"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form action={formAction} className="flex flex-col gap-4">
            {user && <input type="hidden" name="id" value={user.id} />}

            <p className="text-[13px] text-text-2">
              {isEdit
                ? "Update name, role assignments, or department. Email isn't editable."
                : "They'll receive an email to set their password."}
            </p>

            <div>
              <FieldLabel required>Full name</FieldLabel>
              <input
                name="name"
                defaultValue={user?.name ?? ''}
                placeholder="e.g. Jane Smith"
                required
                className={fieldClass}
              />
            </div>

            {!user && (
              <div>
                <FieldLabel required>Email address</FieldLabel>
                <input
                  name="email"
                  type="email"
                  placeholder="jane@company.hk"
                  required
                  className={fieldClass}
                />
              </div>
            )}

            <div>
              <FieldLabel required>Roles</FieldLabel>
              <div className="flex flex-col gap-2 rounded-[9px] border-[1.5px] border-[var(--border-neutral)] bg-page p-3">
                {roles.map((r) => {
                  const checked = isEdit
                    ? currentRoleIds.has(r.id)
                    : r.name === 'claim_submitter'
                  return (
                    <label
                      key={r.id}
                      className="flex cursor-pointer items-center gap-2.5 text-[13px] text-text-1"
                    >
                      <input
                        type="checkbox"
                        name="roleIds"
                        value={r.id}
                        defaultChecked={checked}
                        className="h-4 w-4 cursor-pointer accent-[var(--brand)]"
                      />
                      <span className="font-semibold">{r.display_label}</span>
                    </label>
                  )
                })}
              </div>
            </div>

            <div>
              <FieldLabel required>Department</FieldLabel>
              <select
                name="departmentId"
                defaultValue={user?.department_id ?? ''}
                required
                className={cn(fieldClass, 'cursor-pointer appearance-none')}
              >
                <option value="" disabled>
                  Select department…
                </option>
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
                onClick={handleClose}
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
        )}
      </div>
    </div>
  )
}

interface UsersManagerProps {
  users: UserRow[]
  departments: Department[]
  roles: AssignableRole[]
}

export function UsersManager({ users, departments, roles }: UsersManagerProps) {
  const router = useRouter()
  const isMobile = useIsMobile()
  const [createOpen, setCreateOpen] = useState(false)
  const [editUser, setEditUser] = useState<UserRow | null>(null)
  const [pendingToggle, setPendingToggle] = useState<UserRow | null>(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [deptFilter, setDeptFilter] = useState('ALL')
  const [isPending, startTransition] = useTransition()

  function runToggle(user: UserRow) {
    setPendingToggle(null)
    startTransition(async () => {
      const result = user.is_active
        ? await deactivateUser(user.id)
        : await activateUser(user.id)
      if (result?.error) toast.error(result.error)
      else {
        toast.success(user.is_active ? 'User deactivated' : 'User activated')
        router.refresh()
      }
    })
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return users.filter((u) => {
      if (q && !u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false
      if (roleFilter !== 'ALL') {
        const hasRole = (u.user_roles ?? []).some((ur) => ur.role_id === roleFilter)
        if (!hasRole) return false
      }
      if (deptFilter !== 'ALL' && u.department_id !== deptFilter) return false
      return true
    })
  }, [users, search, roleFilter, deptFilter])

  return (
    <>
      {/* Filter bar */}
      {isMobile ? (
        <div className="mb-3 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search…"
              className="h-9 w-full rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft pl-8 pr-3 text-[13px] outline-none focus:border-brand"
            />
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="bg-brand-grad flex h-9 items-center rounded-lg px-3.5 text-[13px] font-bold text-white shadow-[0_3px_12px_rgba(87,26,100,0.21)]"
          >
            + New
          </button>
        </div>
      ) : (
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-text-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users…"
              className="h-[38px] w-[240px] rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft pl-9 pr-3 text-[13px] text-text-1 outline-none focus:border-brand focus:shadow-[0_0_0_3px_rgba(87,26,100,0.1)]"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className={cn(
              'h-[38px] cursor-pointer rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-2.5 text-[13px] outline-none focus:border-brand',
              roleFilter === 'ALL' ? 'text-text-3' : 'text-text-1',
            )}
          >
            <option value="ALL">All roles</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.display_label}
              </option>
            ))}
          </select>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className={cn(
              'h-[38px] cursor-pointer rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-2.5 text-[13px] outline-none focus:border-brand',
              deptFilter === 'ALL' ? 'text-text-3' : 'text-text-1',
            )}
          >
            <option value="ALL">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <span className="text-[12px] text-text-3">
            {filtered.length} user{filtered.length !== 1 ? 's' : ''}
          </span>
          <div className="ml-auto flex gap-2">
            <Link
              href="/admin/users/import"
              className="flex h-[38px] items-center gap-1.5 rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-3.5 text-[13px] font-semibold text-text-2 hover:text-text-1"
            >
              <Upload className="h-3.5 w-3.5" />
              Bulk Import
            </Link>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="bg-brand-grad flex h-[38px] items-center gap-1.5 rounded-[9px] px-4 text-[13px] font-bold text-white shadow-[0_3px_12px_rgba(87,26,100,0.21)]"
            >
              <Plus className="h-3.5 w-3.5" />
              New User
            </button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-[14px] bg-card-soft shadow-soft">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3.5 px-5 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-hero">
              <Users className="h-5 w-5 text-brand" />
            </div>
            <div>
              <div className="text-[15px] font-bold text-text-1">No users match</div>
              <div className="mt-1 text-[13px] text-text-2">
                Try clearing filters or invite someone new.
              </div>
            </div>
          </div>
        ) : isMobile ? (
          <div>
            {filtered.map((u, i) => (
              <div
                key={u.id}
                className={cn(
                  'px-4 py-4',
                  i < filtered.length - 1 && 'border-b border-[var(--border-soft)]',
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <Avatar name={u.name} active={u.is_active} />
                    <div className="min-w-0">
                      <div className="text-[14px] font-bold text-text-1">{u.name}</div>
                      <div className="truncate text-[12px] text-text-3">{u.email}</div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {(u.user_roles ?? []).length === 0 ? (
                          <span className="text-[11px] text-text-3">No roles</span>
                        ) : (
                          (u.user_roles ?? []).map((ur) => (
                            <RolePill
                              key={ur.role_id}
                              roleName={resolveRoleName(roles, ur.role_id)}
                              label={ur.roles?.display_label ?? '—'}
                            />
                          ))
                        )}
                      </div>
                      <div className="mt-1.5 text-[12px] text-text-2">
                        {u.departments?.name ?? '—'}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <ActiveBadge active={u.is_active} />
                    <button
                      type="button"
                      onClick={() => setEditUser(u)}
                      className="text-[12px] font-bold text-brand"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingToggle(u)}
                      className={cn(
                        'text-[12px] font-semibold',
                        u.is_active ? 'text-[#B91C1C]' : 'text-[#15803D]',
                      )}
                    >
                      {u.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <table className="w-full border-collapse text-[14px]">
            <colgroup>
              <col />
              <col className="w-[220px]" />
              <col className="w-[180px]" />
              <col className="w-[120px]" />
              <col className="w-[200px]" />
            </colgroup>
            <thead>
              <tr className="border-b border-[var(--border-soft)] bg-brand-hero">
                <Th>User</Th>
                <Th>Roles</Th>
                <Th>Department</Th>
                <Th>Status</Th>
                <Th align="right">{''}</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u, i) => (
                <tr
                  key={u.id}
                  className={cn(
                    'transition-colors hover:bg-[#FAF5FD]',
                    i < filtered.length - 1 && 'border-b border-[var(--border-soft)]',
                  )}
                >
                  <td className="px-[18px] py-3.5">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={u.name} active={u.is_active} />
                      <div>
                        <div className="text-[13px] font-bold text-text-1">{u.name}</div>
                        <div className="text-[12px] text-text-3">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-[18px] py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {(u.user_roles ?? []).length === 0 ? (
                        <span className="text-[12px] text-text-3">—</span>
                      ) : (
                        (u.user_roles ?? []).map((ur) => (
                          <RolePill
                            key={ur.role_id}
                            roleName={resolveRoleName(roles, ur.role_id)}
                            label={ur.roles?.display_label ?? '—'}
                          />
                        ))
                      )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-[18px] py-3.5 text-[13px] text-text-2">
                    {u.departments?.name ?? '—'}
                  </td>
                  <td className="px-[18px] py-3.5">
                    <ActiveBadge active={u.is_active} />
                  </td>
                  <td className="px-[18px] py-3.5 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setEditUser(u)}
                        className="text-[13px] font-bold text-brand hover:opacity-80"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingToggle(u)}
                        disabled={isPending}
                        className={cn(
                          'text-[13px] font-semibold disabled:opacity-50',
                          u.is_active ? 'text-[#B91C1C]' : 'text-[#15803D]',
                        )}
                      >
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {createOpen && (
        <UserDialog
          departments={departments}
          roles={roles}
          onClose={() => setCreateOpen(false)}
        />
      )}
      {editUser && (
        <UserDialog
          key={editUser.id}
          user={editUser}
          departments={departments}
          roles={roles}
          onClose={() => setEditUser(null)}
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
              ? `${pendingToggle.name} will lose access immediately and any open sessions will be revoked.`
              : `${pendingToggle.name} will regain access on their next sign-in.`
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

function resolveRoleName(roles: AssignableRole[], id: string): string {
  return roles.find((r) => r.id === id)?.name ?? ''
}

function RolePill({ roleName, label }: { roleName: string; label: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-[3px] text-[11px] font-bold tracking-[0.04em]',
        ROLE_TONE[roleName] ?? 'bg-[#F3F4F6] text-[#374151]',
      )}
    >
      {label}
    </span>
  )
}

function Avatar({ name, active }: { name: string; active: boolean }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('')
  return (
    <div
      className={cn(
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-white',
        active ? 'bg-brand-grad' : 'bg-[#E5E7EB]',
      )}
    >
      {initials || '·'}
    </div>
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
