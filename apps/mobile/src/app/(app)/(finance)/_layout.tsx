import { Tabs, useRouter, useSegments } from 'expo-router'
import { useCallback } from 'react'
import { Text } from '@/components/Text'
import { PERMISSIONS } from '@expense/shared/permissions'
import { TabBar } from '@/components/ui/TabBar'
import { PermissionGate } from '@/lib/auth/PermissionGate'
import { colors } from '@/styles/tokens'

const FINANCE_TABS = [
  { route: 'analytics', label: 'Analytics', icon: <Text style={{ color: colors.white, fontSize: 16 }}>{'◉'}</Text> },
  { route: 'all-claims', label: 'All Claims', icon: <Text style={{ color: colors.white, fontSize: 16 }}>{'☰'}</Text> },
  { route: 'export', label: 'Export', icon: <Text style={{ color: colors.white, fontSize: 16 }}>{'↓'}</Text> },
]

export default function FinanceLayout() {
  const router = useRouter()
  const segments = useSegments()
  const activeRoute = segments[segments.length - 1] ?? 'analytics'

  const handleSelect = useCallback(
    (route: string) => {
      router.navigate(`/(app)/(finance)/${route}` as never)
    },
    [router],
  )

  return (
    <PermissionGate permission={PERMISSIONS.FINANCE_EXPORT}>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={() => (
          <TabBar tabs={FINANCE_TABS} activeRoute={activeRoute} onSelect={handleSelect} />
        )}
      >
        <Tabs.Screen name="analytics" />
        <Tabs.Screen name="all-claims" />
        <Tabs.Screen name="export" />
      </Tabs>
    </PermissionGate>
  )
}
