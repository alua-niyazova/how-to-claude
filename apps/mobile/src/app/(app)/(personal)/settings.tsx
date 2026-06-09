import { useState } from 'react'
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native'
import { Text } from '@/components/Text'
import { Card } from '@/components/ui/Card'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { PageHeader } from '@/components/ui/PageHeader'
import { useCurrentAppUser } from '@/lib/queries/me'
import { useTextScale } from '@/styles/useTextScale'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'

interface TextSizeOption {
  label: string
  value: number
}

const TEXT_SIZES: TextSizeOption[] = [
  { label: 'S', value: 0.85 },
  { label: 'M', value: 1.0 },
  { label: 'L', value: 1.15 },
  { label: 'XL', value: 1.3 },
]

export default function SettingsScreen() {
  const { data: me } = useCurrentAppUser()
  const { scale, setScale } = useTextScale()

  // Notifications — UI-only toggles
  const [pushEnabled, setPushEnabled] = useState(true)
  const [emailEnabled, setEmailEnabled] = useState(false)

  const closestIndex = TEXT_SIZES.reduce(
    (best, opt, i) =>
      Math.abs(opt.value - scale) < Math.abs(TEXT_SIZES[best].value - scale) ? i : best,
    0,
  )

  return (
    <View style={styles.root}>
      <PageHeader title="Settings" eyebrow="Personal" userName={me?.name ?? ''} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* TEXT SIZE */}
        <Eyebrow>TEXT SIZE</Eyebrow>
        <Card padding="default" style={styles.sectionCard}>
          <View style={styles.chipRow}>
            {TEXT_SIZES.map((opt, i) => {
              const active = i === closestIndex
              return (
                <Pressable
                  key={opt.label}
                  onPress={() => setScale(opt.value)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipLabel, active && styles.chipLabelActive]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              )
            })}
          </View>
          <Text style={styles.previewText}>
            Preview text at current size
          </Text>
        </Card>

        {/* NOTIFICATIONS */}
        <Eyebrow>NOTIFICATIONS</Eyebrow>
        <Card padding="tight" style={styles.sectionCard}>
          <View style={styles.toggleRow}>
            <Text style={styles.rowLabel}>Push notifications</Text>
            <Switch
              value={pushEnabled}
              onValueChange={setPushEnabled}
              trackColor={{ false: colors.borderNeutral, true: colors.brand }}
              thumbColor={colors.white}
            />
          </View>
          <View style={[styles.toggleRow, styles.rowBorder]}>
            <Text style={styles.rowLabel}>Email notifications</Text>
            <Switch
              value={emailEnabled}
              onValueChange={setEmailEnabled}
              trackColor={{ false: colors.borderNeutral, true: colors.brand }}
              thumbColor={colors.white}
            />
          </View>
        </Card>

        {/* SECURITY */}
        <Eyebrow>SECURITY</Eyebrow>
        <Card padding="tight" style={styles.sectionCard}>
          <Pressable
            onPress={() => Linking.openURL('https://example.com/change-password')}
            style={styles.securityRow}
          >
            <Text style={styles.rowLabel}>Change password</Text>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        </Card>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.pageBg },
  scroll: {
    padding: space.mdPlus,
    paddingBottom: space.xxl,
  },
  sectionCard: {
    marginBottom: space.lgPlus,
  },
  chipRow: {
    flexDirection: 'row',
    gap: space.sm,
    marginBottom: space.smPlus,
  },
  chip: {
    flex: 1,
    height: 38,
    borderRadius: radius.button,
    backgroundColor: colors.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: colors.brand,
  },
  chipLabel: {
    fontSize: fontSize.button,
    fontWeight: fontWeight.bold as '700',
    color: colors.text2,
  },
  chipLabelActive: {
    color: colors.white,
  },
  previewText: {
    fontSize: fontSize.body,
    color: colors.text2,
    textAlign: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: space.smPlus,
    paddingHorizontal: space.md,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  rowLabel: {
    fontSize: fontSize.body,
    fontWeight: fontWeight.medium as '500',
    color: colors.text1,
  },
  securityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: space.smPlus,
    paddingHorizontal: space.md,
  },
  chevron: {
    fontSize: fontSize.sectionTitle,
    color: colors.text3,
    fontWeight: fontWeight.bold as '700',
  },
})
