import { Redirect, Slot, type Href } from 'expo-router'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { useAuth } from '@/lib/auth/AuthContext'

// Route literal will be generated into expo-router's typed-routes once the
// target file exists (Task 6 in PR 5). Until then, cast to `Href` so typecheck
// passes against the auto-generated route union. Remove the cast when
// (app)/(personal)/my-claims lands.
const MY_CLAIMS_HREF = '/(app)/(personal)/my-claims' as unknown as Href

export default function AuthLayout() {
  const { session, loading, requiresPasswordChange } = useAuth()

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    )
  }

  // Signed-in users with the password-change flag still belong in (auth)/set-password.
  // Signed-in users without the flag belong in the app shell.
  if (session && !requiresPasswordChange) {
    return <Redirect href={MY_CLAIMS_HREF} />
  }

  return <Slot />
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
