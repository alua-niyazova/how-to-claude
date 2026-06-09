import { useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { Text } from '@/components/Text'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { toISODateString } from '@expense/shared/formatters'
import { Btn } from '@/components/ui/Btn'
import { ConfirmSheet } from '@/components/ui/ConfirmSheet'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { FieldError } from '@/components/ui/FieldError'
import { FieldLabel } from '@/components/ui/FieldLabel'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { DateWheel } from '@/components/DateWheel'
import { ReceiptPicker } from '@/components/ReceiptPicker'
import { useToast } from '@/components/ui/Toast'
import { useActiveCategories } from '@/lib/queries/categories'
import { useApprovers } from '@/lib/queries/approvers'
import { useSubmitClaim, useResubmitClaim, type SubmitClaimResult } from '@/lib/queries/claims'
import { mapRpcError } from '@/lib/queries/errors'
import type { UploadResult } from '@/lib/api/upload'
import { colors, fontSize, fontWeight, space } from '@/styles/tokens'

export default function NewClaimScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{
    claimId?: string
    prefillAmount?: string
    prefillCategoryId?: string
    prefillManagerId?: string
    prefillDate?: string
    prefillDescription?: string
  }>()
  const toast = useToast()
  const submit = useSubmitClaim()
  const resubmit = useResubmitClaim()
  const { data: categories, isLoading: catsLoading } = useActiveCategories()
  const { data: approvers, isLoading: approversLoading } = useApprovers()

  const isResubmit = !!params.claimId

  // Form state — pre-filled from route params when resubmitting
  const [amount, setAmount] = useState(params.prefillAmount ?? '')
  const [categoryId, setCategoryId] = useState<string | undefined>(params.prefillCategoryId)
  const [approvingManagerId, setApprovingManagerId] = useState<string | undefined>(params.prefillManagerId)
  const [expenseDate, setExpenseDate] = useState(params.prefillDate ?? toISODateString())
  const [description, setDescription] = useState(params.prefillDescription ?? '')
  const [receipt, setReceipt] = useState<UploadResult | null>(null)

  // Confirmation sheet
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [bannerError, setBannerError] = useState<string | undefined>(undefined)

  function validate(): boolean {
    const next: Record<string, string> = {}
    const parsed = Number(amount)
    if (!amount || isNaN(parsed) || parsed <= 0) next.amount = 'Amount must be greater than 0'
    if (!categoryId) next.categoryId = 'Category is required'
    if (!approvingManagerId) next.approvingManagerId = 'Approving manager is required'
    if (!expenseDate) next.expenseDate = 'Expense date is required'
    if (expenseDate > toISODateString()) next.expenseDate = 'Date cannot be in the future'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  function trySubmit() {
    setBannerError(undefined)
    if (!validate()) return
    setShowSubmitConfirm(true)
  }

  async function handleSubmit() {
    setShowSubmitConfirm(false)
    setBannerError(undefined)

    const payload = {
      claimId: params.claimId || undefined,
      amount: Number(amount),
      categoryId,
      approvingManagerId,
      expenseDate,
      description: description.trim() || undefined,
      receiptUrl: receipt?.url,
      receiptHash: receipt?.hash,
      receiptFilename: receipt?.filename,
      receiptMimeType: receipt?.mimeType,
    }

    try {
      const mutation = isResubmit ? resubmit : submit
      const result: SubmitClaimResult = await mutation.mutateAsync(payload)

      if (result.status === 'REJECTED') {
        toast.show('warning', 'Claim auto-rejected due to policy violations')
      } else {
        toast.show('success', isResubmit ? 'Claim resubmitted successfully' : 'Claim submitted successfully')
      }
      router.back()
    } catch (err: unknown) {
      const msg = mapRpcError(err)
      setBannerError(msg)
      toast.show('error', msg)
    }
  }

  const categoryOptions = (categories ?? []).map((c) => ({
    label: c.name,
    value: c.id,
  }))

  const approverOptions = (approvers ?? []).map((a) => ({
    label: a.name,
    value: a.id,
  }))

  const loading = catsLoading || approversLoading

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{isResubmit ? 'Edit & Resubmit' : 'New Claim'}</Text>
        <View style={styles.headerRight} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} size="large" />
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <ErrorBanner message={bannerError} />

          {/* Amount */}
          <View style={styles.field}>
            <FieldLabel required>Amount (HKD)</FieldLabel>
            <Input
              variant="hero"
              placeholder="0.00"
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={(v) => {
                setAmount(v)
                if (errors.amount) setErrors((e) => ({ ...e, amount: '' }))
              }}
              accessibilityLabel="Amount"
              testID="amount-input"
              leadingIcon={<Text style={styles.dollar}>$</Text>}
            />
            <FieldError message={errors.amount} />
          </View>

          {/* Category */}
          <View style={styles.field}>
            <FieldLabel required>Category</FieldLabel>
            <Select
              value={categoryId}
              options={categoryOptions}
              onChange={(v) => {
                setCategoryId(v)
                if (errors.categoryId) setErrors((e) => ({ ...e, categoryId: '' }))
              }}
              placeholder="Select category…"
            />
            <FieldError message={errors.categoryId} />
          </View>

          {/* Approving Manager */}
          <View style={styles.field}>
            <FieldLabel required>Approving Manager</FieldLabel>
            <Select
              value={approvingManagerId}
              options={approverOptions}
              onChange={(v) => {
                setApprovingManagerId(v)
                if (errors.approvingManagerId)
                  setErrors((e) => ({ ...e, approvingManagerId: '' }))
              }}
              placeholder="Select manager…"
            />
            <FieldError message={errors.approvingManagerId} />
          </View>

          {/* Expense Date */}
          <View style={styles.field}>
            <FieldLabel required>Expense Date</FieldLabel>
            <DateWheel value={expenseDate} onChange={setExpenseDate} />
            <FieldError message={errors.expenseDate} />
          </View>

          {/* Description */}
          <View style={styles.field}>
            <FieldLabel>Description</FieldLabel>
            <Input
              placeholder="What was this expense for?"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              accessibilityLabel="Description"
              testID="description-input"
            />
          </View>

          {/* Receipt */}
          <View style={styles.field}>
            <FieldLabel>Receipt</FieldLabel>
            {receipt ? (
              <View style={styles.receiptRow}>
                <Text style={styles.receiptName} numberOfLines={1}>
                  {receipt.filename}
                </Text>
                <Pressable onPress={() => setReceipt(null)} hitSlop={8}>
                  <Text style={styles.removeReceipt}>Remove</Text>
                </Pressable>
              </View>
            ) : (
              <ReceiptPicker onUploaded={(r) => setReceipt(r)} />
            )}
          </View>

          {/* Submit */}
          <View style={styles.submitWrap}>
            <Btn
              onPress={trySubmit}
              pending={submit.isPending || resubmit.isPending}
              pendingLabel="Submitting…"
              size="lg"
            >
              {isResubmit ? 'Resubmit Claim' : 'Submit Claim'}
            </Btn>
          </View>
        </ScrollView>
      )}

      <ConfirmSheet
        open={showSubmitConfirm}
        onClose={() => setShowSubmitConfirm(false)}
        onConfirm={handleSubmit}
        title={isResubmit ? 'Resubmit this claim?' : 'Submit for approval?'}
        message={isResubmit ? 'The updated claim will be sent for review again.' : 'Your claim will be sent to the approving manager for review.'}
        confirmLabel={isResubmit ? 'Resubmit' : 'Submit'}
      />
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.pageBg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingBottom: space.smPlus,
    paddingHorizontal: space.mdPlus,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  cancelText: {
    fontSize: fontSize.bodyLg,
    color: colors.brand,
    fontWeight: fontWeight.semibold as '600',
  },
  headerTitle: {
    fontSize: fontSize.sectionTitle,
    fontWeight: fontWeight.bold as '700',
    color: colors.text1,
  },
  headerRight: { width: 50 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: {
    padding: space.mdPlus,
    paddingBottom: 40,
    gap: space.lgPlus,
  },
  field: { gap: space.xs },
  dollar: {
    fontSize: fontSize.hero,
    fontWeight: fontWeight.heavy as '800',
    color: colors.text2,
  },
  receiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardSoft,
    borderWidth: 1,
    borderColor: colors.borderNeutral,
    borderRadius: 9,
    paddingHorizontal: space.md,
    height: 42,
  },
  receiptName: {
    flex: 1,
    fontSize: fontSize.body,
    color: colors.text1,
    marginRight: space.sm,
  },
  removeReceipt: {
    fontSize: fontSize.body,
    color: colors.errText,
    fontWeight: fontWeight.semibold as '600',
  },
  submitWrap: {
    marginTop: space.sm,
  },
})
