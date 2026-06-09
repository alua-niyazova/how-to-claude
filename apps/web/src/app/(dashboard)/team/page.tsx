import { getTeamClaims } from '@/app/actions/approvals'
import { TeamManager } from '@/components/claims/team-manager'

export default async function TeamPage() {
  const { data: claims } = await getTeamClaims()
  return <TeamManager claims={claims ?? []} />
}
