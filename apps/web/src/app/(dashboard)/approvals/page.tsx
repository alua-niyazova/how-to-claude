import { getPendingClaims } from '@/app/actions/approvals'
import { ApprovalsManager } from '@/components/claims/approvals-manager'

export default async function ApprovalsPage() {
  const { data: claims } = await getPendingClaims()
  return <ApprovalsManager claims={claims ?? []} />
}
