import { redirect } from 'next/navigation'
import { getClaimById, getApprovers } from '@/app/actions/claims'
import { getCategories } from '@/app/actions/categories'
import { ClaimForm } from '@/components/claims/claim-form'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function ClaimEditPage({ params }: PageProps) {
  const { id } = await params
  const [{ data: claim }, { data: categories }, { data: approvers }] = await Promise.all([
    getClaimById(id),
    getCategories(),
    getApprovers(),
  ])

  if (!claim) redirect('/claims')
  if (claim.status !== 'DRAFT' && claim.status !== 'REJECTED') {
    redirect(`/claims/${id}`)
  }

  return (
    <ClaimForm
      claim={claim}
      categories={(categories ?? []).filter((c) => c.is_active)}
      approvers={approvers ?? []}
      cancelHref={`/claims/${id}`}
    />
  )
}
