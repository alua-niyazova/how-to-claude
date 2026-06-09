export const meKeys = {
  all: ['me'] as const,
  current: () => [...meKeys.all, 'current'] as const,
}

export const claimKeys = {
  all: ['claims'] as const,
  mine: (claimantId: string) => [...claimKeys.all, 'mine', claimantId] as const,
  detail: (id: string) => [...claimKeys.all, 'detail', id] as const,
}

export const approvalKeys = {
  all: ['approvals'] as const,
  queue: (managerId: string) => [...approvalKeys.all, 'queue', managerId] as const,
}

export const categoryKeys = { all: ['categories'] as const }
export const policyRuleKeys = { all: ['policy-rules'] as const }

export const auditLogKeys = {
  all: ['audit-log'] as const,
  list: (limit: number) => [...auditLogKeys.all, limit] as const,
}

export const statsKeys = {
  all: ['stats'] as const,
  teamSpend: (months: number) => [...statsKeys.all, 'team-spend', months] as const,
  orgSpend: (months: number) => [...statsKeys.all, 'org-spend', months] as const,
  myMonth: (userId: string) => [...statsKeys.all, 'my-month', userId] as const,
  admin: () => [...statsKeys.all, 'admin'] as const,
}
