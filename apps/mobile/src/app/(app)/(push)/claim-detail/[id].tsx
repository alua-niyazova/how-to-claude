import { useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
} from 'react-native'
import { Text } from '@/components/Text'
import { useLocalSearchParams, useRouter } from 'expo-router'
import type { ClaimStatus } from '@expense/shared/status'
import { PERMISSIONS } from '@expense/shared/permissions'
import { formatHKD, formatDate } from '@expense/shared/formatters'
import { useAuth } from '@/lib/auth/AuthContext'
import { useClaim, useCancelClaim } from '@/lib/queries/claims'
import { useCurrentAppUser } from '@/lib/queries/me'
import { useApproveClaim, useRejectClaim } from '@/lib/queries/approvals'
import { mapRpcError } from '@/lib/queries/errors'
import { useToast } from '@/components/ui/Toast'
import { StatusHero } from '@/components/ui/StatusHero'
import { Card } from '@/components/ui/Card'
import { Btn } from '@/components/ui/Btn'
import { ConfirmSheet } from '@/components/ui/ConfirmSheet'
import { HeaderIconBtn } from '@/components/ui/HeaderIconBtn'
import { colors, fontSize, fontWeight, radius, space } from '@/styles/tokens'

export default function ClaimDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const toast = useToast()
  const { permissions } = useAuth()
  const { data: me } = useCurrentAppUser()
  const { data: claim, isLoading } = useClaim(id ?? '')

  const cancelMutation = useCancelClaim()
  const approveMutation = useApproveClaim()
  const rejectMutation = useRejectClaim()

  const [rejectReason, setRejectReason] = useState('')
  const [showRejectInput, setShowRejectInput] = useState(false)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [showApproveConfirm, setShowApproveConfirm] = useState(false)


  if (isLoading || !claim) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.brand} />
      </View>
    )
  }

  const status = claim.status.toLowerCase() as ClaimStatus
  const isOwnClaim = me?.id === claim.claimant_id
  const canApprove = permissions.includes(PERMISSIONS.CLAIM_APPROVE)
  const isPending = status === 'pending'

  const ageDays = claim.created_at
    ? Math.floor((Date.now() - new Date(claim.created_at).getTime()) / (1000 * 60 * 60 * 24))
    : undefined

  async function handleCancel() {
    try {
      await cancelMutation.mutateAsync({ claimId: claim!.id })
      toast.show('success', 'Claim cancelled')
      router.back()
    } catch (err) {
      toast.show('error', mapRpcError(err))
    }
  }

  async function handleApprove() {
    try {
      await approveMutation.mutateAsync({ claimId: claim!.id })
      toast.show('success', 'Claim approved')
      router.back()
    } catch (err) {
      toast.show('error', mapRpcError(err))
    }
  }

  async function handleReject() {
    const trimmed = rejectReason.trim()
    if (!trimmed) {
      toast.show('error', 'Please enter a rejection reason')
      return
    }
    try {
      await rejectMutation.mutateAsync({ claimId: claim!.id, reason: trimmed })
      toast.show('success', 'Claim rejected')
      router.back()
    } catch (err) {
      toast.show('error', mapRpcError(err))
    }
  }

  const hasActions =
    (isOwnClaim && isPending) ||
    (canApprove && isPending && !isOwnClaim) ||
    (isOwnClaim && status === 'rejected')

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ── Dark brand header ── */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <HeaderIconBtn
            icon={<Text style={styles.chevron}>‹</Text>}
            onPress={() => router.back()}
            onDark
            accessibilityLabel="Go back"
          />
          <Text style={styles.headerTitle}>Claim detail</Text>
          <View style={{ width: 36 }} />
        </View>

        {/* Hero amount */}
        <Text style={styles.heroAmount}>{formatHKD(claim.amount ?? 0)}</Text>

        {/* Category pill + submitted date */}
        <View style={styles.heroMeta}>
          <View style={styles.categoryPill}>
            <Text style={styles.categoryPillText}>{claim.categories?.name ?? 'Uncategorised'}</Text>
          </View>
          <Text style={styles.heroDate}>· Submitted {claim.created_at ? formatDate(claim.created_at) : '—'}</Text>
        </View>

        {/* Status hero */}
        <View style={styles.statusHeroWrap}>
          <StatusHero
            status={status}
            metaLine={
              isPending && claim.approving_manager?.name
                ? `Awaiting ${claim.approving_manager.name}`
                : undefined
            }
            ageDays={isPending ? ageDays : undefined}
          />
        </View>
      </View>

      {/* ── Scrollable body ── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Detail rows */}
        <Card>
          {claim.claimant?.name ? (
            <DetailRow label="APPLICANT" value={claim.claimant.name} />
          ) : null}
          {claim.description ? (
            <DetailRow label="DESCRIPTION" value={claim.description} />
          ) : null}
          {claim.approving_manager?.name ? (
            <DetailRow label="APPROVING MANAGER" value={claim.approving_manager.name} />
          ) : null}
          {claim.expense_date ? <DetailRow label="EXPENSE DATE" value={formatDate(claim.expense_date)} /> : null}
          {claim.created_at ? <DetailRow label="SUBMITTED" value={formatDate(claim.created_at)} /> : null}
          {claim.rejection_reason ? (
            <DetailRow label="REJECTION REASON" value={claim.rejection_reason} />
          ) : null}
        </Card>

        {/* Receipt */}
        <View>
          <Text style={styles.sectionLabel}>RECEIPT</Text>
          {claim.receipt_url ? (
            <Card>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptIcon}>📎</Text>
                <Text style={styles.receiptFilename} numberOfLines={1}>
                  {claim.receipt_filename ?? 'receipt.jpg'}
                </Text>
                <Btn
                  variant="secondary"
                  size="sm"
                  onPress={() => router.push(`/receipt/${claim!.id}`)}
                >
                  View
                </Btn>
              </View>
            </Card>
          ) : (
            <Text style={styles.noReceipt}>No receipt attached</Text>
          )}
        </View>

      </ScrollView>

      {/* ── Sticky bottom action bar ── */}
      {hasActions ? (
        <View style={styles.actionBar}>
          {isOwnClaim && isPending ? (
            <>
              <Btn
                variant="destructive"
                size="lg"
                onPress={() => setShowCancelConfirm(true)}
                style={styles.actionBtn}
              >
                Cancel claim
              </Btn>
              <Btn
                variant="secondary"
                size="lg"
                onPress={() => {}}
                style={styles.actionBtnSmall}
              >
                ✎ Edit
              </Btn>
            </>
          ) : null}

          {canApprove && isPending && !isOwnClaim ? (
            <>
              <Btn
                variant="destructive"
                size="lg"
                onPress={() => setShowRejectInput(true)}
                style={styles.actionBtn}
              >
                Reject
              </Btn>
              <Btn
                variant="primary"
                size="lg"
                onPress={() => setShowApproveConfirm(true)}
                style={styles.actionBtn}
              >
                Approve
              </Btn>
            </>
          ) : null}

          {isOwnClaim && status === 'rejected' ? (
            <Btn
              variant="primary"
              size="lg"
              onPress={() =>
                router.push(
                  `/(app)/(push)/new-claim?claimId=${claim!.id}&prefillAmount=${claim!.amount}&prefillCategoryId=${claim!.category_id ?? ''}&prefillManagerId=${claim!.approving_manager_id ?? ''}&prefillDate=${claim!.expense_date ?? ''}&prefillDescription=${encodeURIComponent(claim!.description ?? '')}` as never,
                )
              }
              style={styles.actionBtn}
            >
              Edit & resubmit
            </Btn>
          ) : null}
        </View>
      ) : null}

      {/* Confirm sheets */}
      <ConfirmSheet
        open={showCancelConfirm}
        onClose={() => setShowCancelConfirm(false)}
        onConfirm={() => { setShowCancelConfirm(false); handleCancel() }}
        title="Cancel this claim?"
        message="You can resubmit later as a new claim."
        confirmLabel="Cancel claim"
        cancelLabel="Keep claim"
        destructive
        summary={[
          { label: 'Amount', value: formatHKD(claim.amount) },
          { label: 'Category', value: claim.categories?.name ?? '—' },
        ]}
      />

      <ConfirmSheet
        open={showApproveConfirm}
        onClose={() => setShowApproveConfirm(false)}
        onConfirm={() => { setShowApproveConfirm(false); handleApprove() }}
        title="Approve this claim?"
        message="The claimant will be notified and the amount moves to Approved."
        confirmLabel="Approve"
        summary={[
          { label: 'Claimant', value: claim.claimant?.name ?? '—' },
          { label: 'Amount', value: formatHKD(claim.amount) },
          { label: 'Category', value: claim.categories?.name ?? '—' },
        ]}
      />

      <ConfirmSheet
        open={showRejectInput}
        onClose={() => { setShowRejectInput(false); setRejectReason('') }}
        onConfirm={handleReject}
        title="Reject this claim?"
        confirmLabel="Confirm Reject"
        cancelLabel="Cancel"
        destructive
        pending={rejectMutation.isPending}
        summary={[
          { label: 'Claimant', value: claim.claimant?.name ?? '—' },
          { label: 'Amount', value: formatHKD(claim.amount) },
        ]}
      >
        <TextInput
          style={styles.rejectInput}
          placeholder="Enter reason for rejection..."
          placeholderTextColor={colors.text3}
          value={rejectReason}
          onChangeText={setRejectReason}
          multiline
          autoFocus
          testID="reject-reason-input"
        />
      </ConfirmSheet>
    </View>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.pageBg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.pageBg },

  // Header
  header: {
    backgroundColor: colors.brandNav,
    paddingTop: 56,
    paddingHorizontal: space.mdPlus,
    paddingBottom: space.mdPlus,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    color: colors.white,
    fontSize: fontSize.sectionTitle,
    fontWeight: fontWeight.semibold as '600',
  },
  chevron: { color: colors.white, fontSize: 24, fontWeight: '300', marginLeft: -2 },

  // Hero
  heroAmount: {
    color: colors.white,
    fontSize: 44,
    fontWeight: fontWeight.heavy as '800',
    letterSpacing: -1.8,
    lineHeight: 48,
    marginTop: space.lg,
  },
  heroMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: space.smPlus,
    opacity: 0.85,
  },
  categoryPill: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  categoryPillText: {
    color: colors.white,
    fontSize: fontSize.metaLg,
    fontWeight: fontWeight.semibold as '600',
  },
  heroDate: {
    color: colors.white,
    fontSize: fontSize.body,
  },
  statusHeroWrap: { marginTop: space.smPlus },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { padding: space.mdPlus, gap: space.md, paddingBottom: 100 },

  // Detail rows
  detailRow: { marginBottom: space.md },
  detailLabel: {
    fontSize: fontSize.meta,
    fontWeight: fontWeight.bold as '700',
    letterSpacing: 0.8,
    color: colors.text3,
    textTransform: 'uppercase',
  },
  detailValue: {
    fontSize: fontSize.bodyLg,
    fontWeight: fontWeight.semibold as '600',
    color: colors.text1,
    marginTop: 4,
    lineHeight: 20,
  },

  // Section label
  sectionLabel: {
    fontSize: fontSize.meta,
    fontWeight: fontWeight.bold as '700',
    letterSpacing: 0.8,
    color: colors.text3,
    textTransform: 'uppercase',
    marginBottom: space.sm,
  },

  // Sticky action bar
  actionBar: {
    flexDirection: 'row',
    gap: space.sm,
    paddingVertical: space.smPlus,
    paddingHorizontal: space.mdPlus,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  actionBtn: { flex: 1 },
  actionBtnSmall: { flexShrink: 0 },

  // Reject input
  rejectInput: {
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: radius.input,
    padding: space.smPlus,
    fontSize: fontSize.body,
    color: colors.text1,
    minHeight: 80,
    textAlignVertical: 'top',
    marginTop: space.md,
  },
  receiptRow: { flexDirection: 'row', alignItems: 'center', gap: space.smPlus },
  receiptIcon: { fontSize: 20 },
  receiptFilename: {
    flex: 1,
    fontSize: fontSize.body,
    fontWeight: fontWeight.semibold as '600',
    color: colors.brand,
    fontFamily: 'monospace',
  },
  noReceipt: { fontSize: fontSize.body, color: colors.text3, fontStyle: 'italic' },
})
