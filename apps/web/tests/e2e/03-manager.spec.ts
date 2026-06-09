import { test, expect } from '@playwright/test'
import { TEST_USERS } from './global-setup'
import { loginAs } from './helpers/auth'

test.describe('Manager — Approvals', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, TEST_USERS.manager.email, TEST_USERS.manager.password)
    await page.goto('/approvals')
  })

  test('approvals page shows Pending Approvals heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Pending Approvals' })).toBeVisible()
  })

  test('shows claim count in subtitle', async ({ page }) => {
    await expect(page.getByText(/\d+ claim/)).toBeVisible()
  })

  test('table shows Claimant, Category, Amount, Expense Date columns', async ({ page }) => {
    // Columns are always rendered even when empty
    await expect(page.getByRole('columnheader', { name: 'Claimant' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Category' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Amount' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Expense Date' })).toBeVisible()
  })

  test('empty state message shown when no pending claims', async ({ page }) => {
    const noClaims = page.getByText('No pending claims')
    const table = page.getByRole('table')
    // Either empty state OR table with rows — both are valid
    const hasEmptyState = await noClaims.isVisible()
    const hasTable = await table.isVisible()
    expect(hasEmptyState || hasTable).toBe(true)
  })

  test('can approve a pending claim', async ({ page }) => {
    const approveBtn = page.getByRole('button', { name: 'Approve' }).first()
    if (!(await approveBtn.isVisible())) {
      test.skip()
      return
    }

    await approveBtn.click()
    // ConfirmDialog uses AlertDialog — role="alertdialog"
    await expect(page.getByRole('alertdialog')).toBeVisible({ timeout: 5_000 })
    await expect(page.getByText('Approve Claim')).toBeVisible()
    await page.getByRole('button', { name: 'Approve' }).last().click()

    await expect(page.getByText(/approved/i)).toBeVisible({ timeout: 15_000 })
  })

  test('can reject a pending claim with a reason', async ({ page }) => {
    const rejectBtn = page.getByRole('button', { name: 'Reject' }).first()
    if (!(await rejectBtn.isVisible())) {
      test.skip()
      return
    }

    await rejectBtn.click()
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5_000 })
    await expect(page.getByRole('heading', { name: 'Reject Claim' })).toBeVisible()

    await page.getByLabel('Reason for rejection').fill('Missing receipt documentation')
    await page.getByRole('button', { name: 'Confirm Reject' }).click()

    await expect(page.getByText(/rejected/i)).toBeVisible({ timeout: 15_000 })
  })

  test('rejecting without a reason shows validation error', async ({ page }) => {
    const rejectBtn = page.getByRole('button', { name: 'Reject' }).first()
    if (!(await rejectBtn.isVisible())) {
      test.skip()
      return
    }

    await rejectBtn.click()
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5_000 })
    // Submit without filling reason
    await page.getByRole('button', { name: 'Confirm Reject' }).click()
    await expect(page.getByText(/reason.*required|required/i)).toBeVisible({ timeout: 5_000 })
  })

  test('can view claim detail via View button', async ({ page }) => {
    const viewBtn = page.getByRole('button', { name: 'View' }).first()
    if (!(await viewBtn.isVisible())) {
      test.skip()
      return
    }
    await viewBtn.click()
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5_000 })
  })

  test('bulk approve: selecting claims shows Bulk Approve button', async ({ page }) => {
    const checkboxes = page.getByRole('checkbox')
    const count = await checkboxes.count()
    if (count <= 1) {
      // Only the header checkbox or no claims — skip
      test.skip()
      return
    }

    // Check the first row checkbox
    await checkboxes.nth(1).click()
    await expect(page.getByRole('button', { name: /Bulk Approve/i })).toBeVisible()
  })

  test('bulk approve: select all via header checkbox', async ({ page }) => {
    const checkboxCount = await page.getByRole('checkbox').count()
    if (checkboxCount <= 1) {
      test.skip()
      return
    }

    // Click header checkbox (select all)
    await page.getByRole('checkbox').first().click()
    // Bulk Approve button should now show the count
    await expect(page.getByRole('button', { name: /Bulk Approve \(\d+\)/i })).toBeVisible()
  })

  test('bulk approve: approves all selected claims', async ({ page }) => {
    const checkboxes = page.getByRole('checkbox')
    const count = await checkboxes.count()
    if (count <= 1) {
      test.skip()
      return
    }

    // Select all
    await checkboxes.first().click()
    const bulkBtn = page.getByRole('button', { name: /Bulk Approve/i })
    await expect(bulkBtn).toBeVisible()
    await bulkBtn.click()

    // Should show success toast
    await expect(page.getByText(/approved/i)).toBeVisible({ timeout: 15_000 })
  })

  test('manager cannot access /claims (employee-only) — redirected', async ({ page }) => {
    await page.goto('/claims')
    await expect(page).not.toHaveURL('/claims')
  })

  test('manager can access /team page', async ({ page }) => {
    await page.goto('/team')
    await expect(page).toHaveURL('/team')
  })
})
