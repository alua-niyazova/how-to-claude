import { useState } from 'react'
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native'
import { Text } from '@/components/Text'
import { useRouter, type Href } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import { Btn } from '@/components/ui/Btn'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { FieldLabel } from '@/components/ui/FieldLabel'
import { Input } from '@/components/ui/Input'
import { colors } from '@/styles/tokens'
import { useAuth } from '@/lib/auth/AuthContext'
import { postLoginRoute } from '@/lib/auth/post-login-route'
import { trackLoginSuccess, trackLoginFailed } from '@/lib/observability/events'

const MY_CLAIMS_HREF = '/(app)/(personal)/my-claims' as unknown as Href
const SET_PASSWORD_HREF = '/set-password' as unknown as Href

export default function LoginScreen() {
  const router = useRouter()
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [pending, setPending] = useState(false)

  const onSubmit = async () => {
    setPending(true)
    setError(undefined)
    const result = await signIn(email, password)
    setPending(false)
    if ('error' in result) {
      setError(result.error)
      trackLoginFailed(result.error)
      return
    }
    trackLoginSuccess()
    const target = postLoginRoute(result.requiresPasswordChange)
    router.replace(target === '/set-password' ? SET_PASSWORD_HREF : MY_CLAIMS_HREF)
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        {/* Brand header */}
        <LinearGradient colors={['#2D0B35', '#3C0F47']} style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.logoRow}>
              <LinearGradient
                colors={['#571A64', '#8B2BA0']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.logoTile}
              >
                <Text style={styles.logoIcon}>$</Text>
              </LinearGradient>
              <Text style={styles.logoText}>Expense Claims</Text>
            </View>
            <View style={styles.pill}>
              <Text style={styles.pillText}>INTERNAL PLATFORM</Text>
            </View>
            <Text style={styles.headline}>
              Manage expenses.{'\n'}Stay compliant.
            </Text>
            <Text style={styles.tagline}>
              Submit, track and approve expense claims with automated policy
              enforcement — built for your organisation.
            </Text>
          </View>
        </LinearGradient>

        {/* White form sheet */}
        <ScrollView
          style={styles.sheet}
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.welcomeTitle}>Welcome back</Text>
          <Text style={styles.welcomeSub}>
            Sign in with your company credentials.
          </Text>

          <View style={styles.formGap}>
            <View>
              <FieldLabel required>Email address</FieldLabel>
              <Input
                value={email}
                onChangeText={setEmail}
                autoComplete="email"
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="you@company.hk"
              />
            </View>

            <View>
              <View style={styles.passwordLabelRow}>
                <FieldLabel required>Password</FieldLabel>
                <Pressable
                  onPress={() =>
                    Alert.alert(
                      'Reset password',
                      'Use the password reset flow on the web app. After resetting, return here and sign in with your new password.',
                    )
                  }
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <Text style={styles.forgot}>Forgot?</Text>
                </Pressable>
              </View>
              <Input
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password"
                placeholder="••••••••"
              />
            </View>

            <ErrorBanner message={error} />

            <Btn
              onPress={onSubmit}
              size="lg"
              pending={pending}
              pendingLabel="Signing in…"
            >
              Sign in
            </Btn>
          </View>

          <Text style={styles.footer}>Internal tool · HKD only</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#2D0B35' },
  flex: { flex: 1 },
  header: {
    paddingTop: 56,
    paddingHorizontal: 24,
    paddingBottom: 38,
  },
  headerContent: { position: 'relative', zIndex: 1 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logoTile: {
    width: 44,
    height: 44,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoIcon: { color: '#fff', fontWeight: '800', fontSize: 20 },
  logoText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  pill: {
    alignSelf: 'flex-start',
    marginTop: 28,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  pillText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 2,
    color: 'rgba(255,255,255,0.85)',
  },
  headline: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -1.3,
    lineHeight: 34,
    marginTop: 14,
    color: '#fff',
  },
  tagline: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 12,
    lineHeight: 19.5,
  },
  sheet: {
    flex: 1,
    backgroundColor: '#fff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -20,
  },
  sheetContent: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 28,
    paddingBottom: 40,
    gap: 20,
  },
  welcomeTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text1,
    letterSpacing: -1,
    lineHeight: 29,
  },
  welcomeSub: { fontSize: 14, color: colors.text2, marginTop: -14 },
  formGap: { gap: 14 },
  passwordLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  forgot: {
    color: colors.brand,
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  footer: {
    textAlign: 'center',
    fontSize: 11,
    color: colors.text3,
    letterSpacing: 0.5,
    paddingTop: 24,
  },
})
