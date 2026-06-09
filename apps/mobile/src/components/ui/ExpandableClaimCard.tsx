import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from '@/components/Text'
import { formatHKD } from '@expense/shared/formatters'
import { type ClaimStatus } from '@expense/shared/status'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'
import { Btn } from './Btn'
import { Card } from './Card'
import { ReceiptThumb } from './ReceiptThumb'
import { StatusPill } from './StatusPill'

export interface ClaimLike {
  id: string
  status: ClaimStatus
  total_hkd: number
  description?: string | null
  created_at: string
  claimant_name?: string
  category_name?: string
  receipt_blob_id?: string | null
  rejection_reason?: string | null
}

interface ExpandableClaimCardProps {
  claim: ClaimLike
  showClaimant?: boolean
  actions?: 'none' | 'manager'
  onApprove?: (id: string) => void
  onReject?: (id: string) => void
  onPress?: () => void
  receiptUri?: string
}

export function ExpandableClaimCard({
  claim,
  showClaimant,
  actions = 'none',
  onApprove,
  onReject,
  onPress,
  receiptUri,
}: ExpandableClaimCardProps) {
  const [expanded, setExpanded] = useState(false)

  return (
    <Card padding="default" style={styles.card}>
      <Pressable
        onPress={() => {
          setExpanded((e) => !e)
          onPress?.()
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
      >
        <View style={styles.headerRow}>
          <View style={styles.headerStack}>
            {showClaimant && claim.claimant_name ? (
              <Text style={styles.claimant}>{claim.claimant_name}</Text>
            ) : null}
            <Text style={styles.amount}>{formatHKD(claim.total_hkd)}</Text>
            {claim.category_name ? <Text style={styles.meta}>{claim.category_name}</Text> : null}
          </View>
          <StatusPill status={claim.status} />
        </View>
      </Pressable>

      {expanded ? (
        <View style={styles.body}>
          {claim.description ? <Text style={styles.desc}>{claim.description}</Text> : null}
          <View style={styles.thumbRow}>
            <ReceiptThumb uri={receiptUri} />
            <View style={styles.metaGrid}>
              <Text style={styles.metaLabel}>Submitted</Text>
              <Text style={styles.metaValue}>
                {new Date(claim.created_at).toLocaleDateString()}
              </Text>
            </View>
          </View>
          {claim.status === 'rejected' && claim.rejection_reason ? (
            <Text style={styles.rejection}>Reason: {claim.rejection_reason}</Text>
          ) : null}

          {actions === 'manager' && claim.status === 'pending' ? (
            <View style={styles.actions}>
              <Btn variant="destructive" size="md" onPress={() => onReject?.(claim.id)}>
                Reject
              </Btn>
              <Btn variant="primary" size="md" onPress={() => onApprove?.(claim.id)}>
                Approve
              </Btn>
            </View>
          ) : null}
        </View>
      ) : null}
    </Card>
  )
}

const styles = StyleSheet.create({
  card: {
    marginBottom: space.smPlus,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerStack: {
    flex: 1,
    marginRight: space.sm,
  },
  claimant: {
    fontSize: fontSize.meta,
    fontWeight: fontWeight.semibold as '600',
    color: colors.text2,
    marginBottom: 2,
  },
  amount: {
    fontSize: fontSize.sectionTitle,
    fontWeight: fontWeight.bold as '700',
    color: colors.text1,
  },
  meta: {
    fontSize: fontSize.meta,
    color: colors.text2,
    marginTop: 2,
  },
  body: {
    marginTop: space.md,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  desc: {
    fontSize: fontSize.body,
    color: colors.text1,
    marginBottom: space.smPlus,
  },
  thumbRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.smPlus,
  },
  metaGrid: {
    flex: 1,
  },
  metaLabel: {
    fontSize: fontSize.eyebrow,
    fontWeight: fontWeight.semibold as '600',
    color: colors.text3,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  metaValue: {
    fontSize: fontSize.body,
    color: colors.text1,
  },
  rejection: {
    fontSize: fontSize.meta,
    color: colors.errText,
    marginTop: space.sm,
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: space.sm,
    marginTop: space.md,
  },
})
