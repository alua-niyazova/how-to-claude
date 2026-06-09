import { useEffect, useRef } from 'react'
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { useRouter } from 'expo-router'
import { PERMISSIONS, type Permission } from '@expense/shared/permissions'
import { useAuth } from '@/lib/auth/AuthContext'
import { usePermissions } from '@/lib/auth/usePermissions'
import { useCurrentAppUser } from '@/lib/queries/me'
import { useSideMenu } from '@/components/SideMenuContext'
import { Avatar } from '@/components/ui/Avatar'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'

interface RoleRow {
  label: string
  permission: Permission
  href: string
}

const ROLE_ROWS: RoleRow[] = [
  { label: 'Manager', permission: PERMISSIONS.CLAIM_APPROVE, href: '/(app)/(manager)/approvals' },
  { label: 'Finance', permission: PERMISSIONS.FINANCE_EXPORT, href: '/(app)/(finance)/analytics' },
  { label: 'Admin', permission: PERMISSIONS.USER_MANAGE, href: '/(app)/(admin)/dashboard' },
]

const PERSONAL_ROWS: { label: string; href: string }[] = [
  { label: 'My Claims', href: '/(app)/(personal)/my-claims' },
  { label: 'Profile', href: '/(app)/(personal)/profile' },
  { label: 'Settings', href: '/(app)/(personal)/settings' },
]

const PANEL_WIDTH = 300
const SLIDE_DURATION = 400
const FADE_DURATION = 320

export function SideMenu() {
  const { isOpen, close } = useSideMenu()
  const { user, signOut } = useAuth()
  const { data: me } = useCurrentAppUser()
  const { has } = usePermissions()
  const router = useRouter()

  const slideAnim = useRef(new Animated.Value(-PANEL_WIDTH)).current
  const fadeAnim = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const easeOut = Easing.bezier(0.2, 0.7, 0.3, 1)
    if (isOpen) {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: 0, duration: SLIDE_DURATION, easing: easeOut, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: FADE_DURATION, useNativeDriver: true }),
      ]).start()
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: -PANEL_WIDTH, duration: SLIDE_DURATION, easing: easeOut, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start()
    }
  }, [isOpen, slideAnim, fadeAnim])

  if (!isOpen) return null

  const visibleRoles = ROLE_ROWS.filter((r) => has(r.permission))
  const showScreensEyebrow = visibleRoles.length > 0

  const go = (href: string) => {
    close()
    router.replace(href as never)
  }

  const handleSignOut = async () => {
    close()
    await signOut()
  }

  const name = me?.name ?? user?.email ?? '?'
  const email = user?.email ?? ''
  const dept = me?.department_name ?? ''

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} testID="sidemenu-backdrop" />
      </Animated.View>
      <Animated.View style={[styles.panel, { transform: [{ translateX: slideAnim }] }]}>
        <View style={styles.header}>
          <Avatar name={name} size={48} />
          <View style={styles.headerInfo}>
            <Text style={styles.headerName} numberOfLines={1}>{name}</Text>
            <Text style={styles.headerEmail} numberOfLines={1}>{email}</Text>
            {dept ? <Text style={styles.headerDept} numberOfLines={1}>{dept}</Text> : null}
          </View>
          <Pressable onPress={close} accessibilityLabel="Close side menu" hitSlop={8}>
            <Text style={styles.close}>×</Text>
          </Pressable>
        </View>

        <ScrollView style={styles.list}>
          {PERSONAL_ROWS.map((row) => (
            <Pressable key={row.href} onPress={() => go(row.href)} style={styles.row}>
              <Text style={styles.rowLabel}>{row.label}</Text>
            </Pressable>
          ))}

          {showScreensEyebrow && <Text style={styles.eyebrow}>SCREENS</Text>}

          {visibleRoles.map((role) => (
            <Pressable key={role.href} onPress={() => go(role.href)} style={styles.row}>
              <Text style={styles.rowLabel}>{role.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.footer}>
          <Pressable onPress={handleSignOut} style={styles.signOut}>
            <Text style={styles.signOutLabel}>Sign out</Text>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: 'row',
  },
  backdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(13, 5, 23, 0.48)',
  },
  panel: {
    width: PANEL_WIDTH, backgroundColor: '#fff', height: '100%',
    paddingTop: 56,
    shadowColor: '#000', shadowOpacity: 0.2, shadowOffset: { width: 4, height: 0 }, shadowRadius: 16,
  },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: space.mdPlus, paddingVertical: space.md,
    borderBottomWidth: 1, borderBottomColor: colors.borderSoft,
    gap: space.smPlus,
  },
  headerInfo: { flex: 1 },
  headerName: {
    fontSize: fontSize.bodyLg,
    fontWeight: fontWeight.heavy as '800',
    color: colors.text1,
  },
  headerEmail: {
    fontSize: fontSize.meta,
    color: colors.text2,
    marginTop: 2,
  },
  headerDept: {
    fontSize: fontSize.meta,
    color: colors.text3,
    marginTop: 1,
  },
  close: { fontSize: 24, color: colors.text3, paddingHorizontal: 4 },
  list: { flex: 1, paddingTop: space.sm },
  row: { paddingHorizontal: 20, paddingVertical: 14 },
  rowLabel: { fontSize: 15, fontWeight: fontWeight.semibold as '600', color: colors.text1 },
  eyebrow: {
    fontSize: 10, fontWeight: fontWeight.bold as '700', color: colors.text3, letterSpacing: 1.4,
    paddingHorizontal: 20, paddingTop: space.mdPlus, paddingBottom: 6,
  },
  footer: { padding: space.mdPlus, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  signOut: { paddingVertical: space.smPlus, alignItems: 'flex-start' },
  signOutLabel: { color: colors.errText, fontSize: fontSize.bodyLg, fontWeight: fontWeight.semibold as '600' },
})
