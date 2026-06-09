import { useEffect } from 'react'
import { AppState } from 'react-native'
import { Slot } from 'expo-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { PostHogProvider } from 'posthog-react-native'
import { AuthProvider } from '@/lib/auth/AuthContext'
import { supabase } from '@/lib/supabase'
import { getPostHogClient } from '@/lib/observability/posthog'
import { TextScaleProvider } from '@/styles/TextScaleProvider'

const queryClient = new QueryClient()
const posthog = getPostHogClient()

function AppStateAutoRefresh() {
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        supabase.auth.startAutoRefresh()
      } else {
        supabase.auth.stopAutoRefresh()
      }
    })
    // Kick off auto-refresh only if launched into the foreground. A
    // push-launch or prewarm can mount this component while the app is
    // 'background' or 'inactive'; starting the refresh timer then would
    // contradict the listener's own state machine.
    if (AppState.currentState === 'active') {
      supabase.auth.startAutoRefresh()
    }
    return () => sub.remove()
  }, [])
  return null
}

function AppContent() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <TextScaleProvider>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <AppStateAutoRefresh />
              <Slot />
            </AuthProvider>
          </QueryClientProvider>
        </TextScaleProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

export default function RootLayout() {
  if (posthog) {
    return (
      <PostHogProvider client={posthog} autocapture>
        <AppContent />
      </PostHogProvider>
    )
  }
  return <AppContent />
}
