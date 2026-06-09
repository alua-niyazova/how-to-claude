import { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  TextInput,
  View,
} from 'react-native'
import { Text } from '@/components/Text'
import { useRouter } from 'expo-router'
import { formatHKD } from '@expense/shared/formatters'
import { type ClaimStatus } from '@expense/shared/status'
import { Btn } from '@/components/ui/Btn'
import { ConfirmSheet } from '@/components/ui/ConfirmSheet'
import { ExpandableClaimCard, type ClaimLike } from '@/components/ui/ExpandableClaimCard'
import { KpiStrip } from '@/components/ui/KpiStrip'
import { PageHeader } from '@/components/ui/PageHeader'
import { useToast } from '@/components/ui/Toast'
import { useApprovalsQueue, useApproveClaim, useRejectClaim } from '@/lib/queries/approvals'
import { mapRpcError } from '@/lib/queries/errors'
import { useCurrentAppUser } from '@/lib/queries/me'
import { colors, fontSize, radius, space } from '@/styles/tokens'

function toClaimLike(item: {
  id: string
  status: string
  amount: number
  description?: string | null
  created_at: string
  categories?: { name: string } | null
  claimant?: { name: string; department_id: string } | null
  receipt_url?: string | null
  rejection_reason?: string | null
}): ClaimLike {
  return {
    id: item.id,
    status: item.status.toLowerCase() as ClaimStatus,
    total_hkd: item.amount,
    description: item.description,
    created_at: item.created_at,
    category_name: (item.categories as { name: string } | null)?.name ?? undefined,
    claimant_name: (item.claimant as { name: string } | null)?.name ?? undefined,
    receipt_blob_id: item.receipt_url,
    rejection_reason: item.rejection_reason,
  }
}

export default function ApprovalsScreen() {
  const router = useRouter()
  const { data: me } = useCurrentAppUser()
  const { data: queue, isLoading } = useApprovalsQueue()
  const approve = useApproveClaim()
  const reject = useRejectClaim()
  const toast = useToast()

  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [confirmApproveId, setConfirmApproveId] = useState<string | null>(null)

  const totalPending = queue?.length ?? 0
  const totalAmount = queue?.reduce((s, c) => s + c.amount, 0) ?? 0

  const handleApprove = useCallback((id: string) => {
    setConfirmApproveId(id)
  }, [])

  const doApprove = useCallback(async () => {
    if (!confirmApproveId) return
    try {
      await approve.mutateAsync({ claimId: confirmApproveId })
      toast.show('success', 'Claim approved')
    } catch (err) {
      toast.show('error', mapRpcError(err))
    } finally {
      setConfirmApproveId(null)
    }
  }, [confirmApproveId, approve, toast])

  const handleRejectStart = useCallback((id: string) => {
    setRejectingId(id)
    setRejectReason('')
  }, [])

  const handleRejectConfirm = useCallback(async () => {
    if (!rejectingId) return
    const trimmed = rejectReason.trim()
    if (!trimmed) {
      toast.show('error', 'Please enter a rejection reason')
      return
    }
    try {
      await reject.mutateAsync({ claimId: rejectingId, reason: trimmed })
      toast.show('success', 'Claim rejected')
      setRejectingId(null)
      setRejectReason('')
    } catch (err) {
      toast.show('error', mapRpcError(err))
    }
  }, [rejectingId, rejectReason, reject, toast])

  const renderItem = useCallback(
    ({ item }: { item: NonNullable<typeof queue>[0] }) => {
      const claim = toClaimLike(item as never)
      return (
        <View>
          <ExpandableClaimCard
            claim={claim}
            showClaimant
            actions="manager"
            onPress={() => router.push(`/(app)/(push)/claim-detail/${item.id}` as never)}
            onApprove={handleApprove}
            onReject={handleRejectStart}
          />
          {rejectingId === item.id ? (
            <View style={styles.rejectBox}>
              <TextInput
                style={styles.rejectInput}
                placeholder="Reason for rejection..."
                placeholderTextColor={colors.text3}
                value={rejectReason}
                onChangeText={setRejectReason}
                multiline
                testID="reject-reason-input"
              />
              <View style={styles.rejectActions}>
                <Btn variant="ghost" size="sm" onPress={() => setRejectingId(null)}>
                  Cancel
                </Btn>
                <Btn
                  variant="destructive"
                  size="sm"
                  onPress={handleRejectConfirm}
                  pending={reject.isPending}
                  pendingLabel="Rejecting..."
                >
                  Confirm Reject
                </Btn>
              </View>
            </View>
          ) : null}
        </View>
      )
    },
    [router, handleApprove, handleRejectStart, rejectingId, rejectReason, handleRejectConfirm, reject.isPending],
  )

  return (
    <View style={styles.root}>
      <PageHeader title="Approvals" eyebrow="Manager" userName={me?.name ?? ''} />
      <KpiStrip
        items={[
          { label: 'Pending', value: String(totalPending) },
          { label: 'Total', value: formatHKD(totalAmount) },
        ]}
      />

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} size="large" />
        </View>
      ) : totalPending === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No claims awaiting approval</Text>
        </View>
      ) : (
        <FlatList
          data={queue}
          keyExtractor={(item) => item.id}
          renderItem={renderItem as never}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      <ConfirmSheet
        open={!!confirmApproveId}
        onClose={() => setConfirmApproveId(null)}
        onConfirm={doApprove}
        title="Approve this claim?"
        message="The claimant will be notified and the amount moves to Approved."
        confirmLabel="Approve"
        pending={approve.isPending}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.pageBg },
  list: { padding: space.mdPlus },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  emptyText: { fontSize: fontSize.body, color: colors.text3 },
  rejectBox: {
    backgroundColor: colors.errBg,
    borderWidth: 1,
    borderColor: colors.errBorder,
    borderRadius: radius.card,
    padding: space.md,
    marginBottom: space.mdPlus,
    marginTop: -space.sm,
  },
  rejectInput: {
    backgroundColor: colors.white,
    borderRadius: radius.input,
    padding: space.smPlus,
    fontSize: fontSize.body,
    color: colors.text1,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  rejectActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: space.sm,
    marginTop: space.sm,
  },
})
