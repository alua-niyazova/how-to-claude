import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { Redirect, type Href } from 'expo-router'
import { useAuth } from '@/lib/auth/AuthContext'

// These route literals will be generated into expo-router's typed-routes once
// the corresponding files exist (later tasks in PR 5). Until then, cast to
// `Href` so typecheck passes against the auto-generated route union.
const MY_CLAIMS_HREF = '/(app)/(personal)/my-claims' as unknown as Href
const LOGIN_HREF = '/(auth)/login' as unknown as Href

export default function Index() {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    )
  }

  return <Redirect href={session ? MY_CLAIMS_HREF : LOGIN_HREF} />
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
