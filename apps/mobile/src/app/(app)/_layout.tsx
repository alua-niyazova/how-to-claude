import { Redirect, Slot, type Href } from 'expo-router'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { useAuth } from '@/lib/auth/AuthContext'
import { SideMenuProvider } from '@/components/SideMenuContext'
import { SideMenu } from '@/components/SideMenu'
import { ToastProvider } from '@/components/ui/ToastProvider'

// Route literals for the (auth) group. Expo Router's typed-routes generator
// has not yet exposed these in the route union at the time of writing — once
// it does, the casts can be removed in favor of plain string literals.
const LOGIN_HREF = '/(auth)/login' as unknown as Href
const SET_PASSWORD_HREF = '/(auth)/set-password' as unknown as Href

export default function AppLayout() {
  const { session, loading, requiresPasswordChange } = useAuth()

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    )
  }

  if (!session) return <Redirect href={LOGIN_HREF} />
  if (requiresPasswordChange) return <Redirect href={SET_PASSWORD_HREF} />

  return (
    <SideMenuProvider>
      <ToastProvider>
        <Slot />
        <SideMenu />
      </ToastProvider>
    </SideMenuProvider>
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
