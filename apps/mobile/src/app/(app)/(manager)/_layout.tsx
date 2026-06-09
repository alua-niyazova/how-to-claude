import { Tabs, useRouter, useSegments } from 'expo-router'
import { useCallback } from 'react'
import { Text } from '@/components/Text'
import { PERMISSIONS } from '@expense/shared/permissions'
import { TabBar } from '@/components/ui/TabBar'
import { PermissionGate } from '@/lib/auth/PermissionGate'
import { colors } from '@/styles/tokens'

const MANAGER_TABS = [
  { route: 'approvals', label: 'Approvals', icon: <Text style={{ color: colors.white, fontSize: 16 }}>{'✓'}</Text> },
  { route: 'overview', label: 'Overview', icon: <Text style={{ color: colors.white, fontSize: 16 }}>{'◉'}</Text> },
  { route: 'all-claims', label: 'All Claims', icon: <Text style={{ color: colors.white, fontSize: 16 }}>{'☰'}</Text> },
]

export default function ManagerLayout() {
  const router = useRouter()
  const segments = useSegments()
  const activeRoute = segments[segments.length - 1] ?? 'approvals'

  const handleSelect = useCallback(
    (route: string) => {
      router.navigate(`/(app)/(manager)/${route}` as never)
    },
    [router],
  )

  return (
    <PermissionGate permission={PERMISSIONS.CLAIM_APPROVE}>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={() => (
          <TabBar tabs={MANAGER_TABS} activeRoute={activeRoute} onSelect={handleSelect} />
        )}
      >
        <Tabs.Screen name="approvals" />
        <Tabs.Screen name="overview" />
        <Tabs.Screen name="all-claims" />
      </Tabs>
    </PermissionGate>
  )
}
