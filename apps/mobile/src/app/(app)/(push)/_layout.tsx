import { Stack } from 'expo-router'

export default function PushLayout() {
  return <Stack screenOptions={{ headerShown: false, presentation: 'card' }} />
}
