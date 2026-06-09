import { getApprovers } from '@/app/actions/claims'
import { getCategories } from '@/app/actions/categories'
import { ClaimForm } from '@/components/claims/claim-form'

export default async function NewClaimPage() {
  const [{ data: categories }, { data: approvers }] = await Promise.all([
    getCategories(),
    getApprovers(),
  ])

  return (
    <ClaimForm
      categories={(categories ?? []).filter((c) => c.is_active)}
      approvers={approvers ?? []}
      cancelHref="/claims"
    />
  )
}
