import { useState } from 'react'
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter, type Href } from 'expo-router'
import { AuthHeading } from '@/components/AuthFormPrimitives'
import { Btn } from '@/components/ui/Btn'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { FieldLabel } from '@/components/ui/FieldLabel'
import { Input } from '@/components/ui/Input'
import { colors } from '@/styles/tokens'
import { useAuth } from '@/lib/auth/AuthContext'

// Route literal will be generated into expo-router's typed-routes once the
// target file exists (Task 6 in PR 5). Until then, cast to `Href` so typecheck
// passes against the auto-generated route union. Remove the cast when
// (app)/(personal)/my-claims lands.
const MY_CLAIMS_HREF = '/(app)/(personal)/my-claims' as unknown as Href

export default function SetPasswordScreen() {
  const router = useRouter()
  const { setNewPassword } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [pending, setPending] = useState(false)

  const onSubmit = async () => {
    setError(undefined)
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setPending(true)
    const result = await setNewPassword(password)
    setPending(false)
    if (result.error) {
      setError(result.error)
      return
    }
    router.replace(MY_CLAIMS_HREF)
  }

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.kav}>
        <View style={styles.body}>
          <AuthHeading title="Set your password" subtitle="Choose a password to complete your account setup." />

          <View style={styles.field}>
            <FieldLabel>New password</FieldLabel>
            <Input
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
              placeholder="At least 8 characters"
            />
          </View>

          <View style={styles.field}>
            <FieldLabel>Confirm password</FieldLabel>
            <Input
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry
              autoComplete="new-password"
              placeholder="Re-enter password"
            />
          </View>

          <ErrorBanner message={error} />

          <View style={styles.spacer} />

          <Btn onPress={onSubmit} pending={pending} pendingLabel="Saving…">
            Set password
          </Btn>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.pageBg },
  kav: { flex: 1 },
  body: { padding: 24, flex: 1, justifyContent: 'center' },
  field: { marginBottom: 14 },
  spacer: { height: 8 },
})
