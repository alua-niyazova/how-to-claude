import { Tabs, useRouter, useSegments } from 'expo-router'
import { useCallback } from 'react'
import { Text } from '@/components/Text'
import { PERMISSIONS } from '@expense/shared/permissions'
import { TabBar } from '@/components/ui/TabBar'
import { PermissionGate } from '@/lib/auth/PermissionGate'
import { colors } from '@/styles/tokens'

const ADMIN_TABS = [
  { route: 'dashboard', label: 'Dashboard', icon: <Text style={{ color: colors.white, fontSize: 16 }}>{'◉'}</Text> },
  { route: 'config', label: 'Config', icon: <Text style={{ color: colors.white, fontSize: 16, fontWeight: '700' }}>{'☷'}</Text> },
  { route: 'observability', label: 'Analytics', icon: <Text style={{ color: colors.white, fontSize: 16 }}>{'◈'}</Text> },
]

export default function AdminLayout() {
  const router = useRouter()
  const segments = useSegments()
  const activeRoute = segments[segments.length - 1] ?? 'dashboard'

  const handleSelect = useCallback(
    (route: string) => {
      router.navigate(`/(app)/(admin)/${route}` as never)
    },
    [router],
  )

  return (
    <PermissionGate permission={PERMISSIONS.USER_MANAGE}>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={() => (
          <TabBar tabs={ADMIN_TABS} activeRoute={activeRoute} onSelect={handleSelect} />
        )}
      >
        <Tabs.Screen name="dashboard" />
        <Tabs.Screen name="config" />
        <Tabs.Screen name="observability" />
      </Tabs>
    </PermissionGate>
  )
}
