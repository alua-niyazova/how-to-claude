import { getClaims } from '@/app/actions/claims'
import { getCategories } from '@/app/actions/categories'
import { ClaimsManager } from '@/components/claims/claims-manager'

export default async function ClaimsPage() {
  const [{ data: claims }, { data: categories }] = await Promise.all([
    getClaims(),
    getCategories(),
  ])

  const categoryNames = (categories ?? []).filter((c) => c.is_active).map((c) => c.name)

  return <ClaimsManager claims={claims ?? []} categories={categoryNames} />
}
