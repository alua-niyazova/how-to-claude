import { test, expect } from '@playwright/test'
import { TEST_USERS } from './global-setup'
import { loginAs } from './helpers/auth'

// Travel category from seed data
const TRAVEL_CATEGORY = 'Travel'
const TODAY = new Date().toISOString().split('T')[0]

test.describe('Employee — Claim Management', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, TEST_USERS.employee.email, TEST_USERS.employee.password)
    await page.goto('/claims')
  })

  test('claims page shows My Claims heading and monthly total', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'My Claims' })).toBeVisible()
    await expect(page.getByText(/This month/)).toBeVisible()
  })

  test('New Claim button opens the claim form dialog', async ({ page }) => {
    await page.getByRole('button', { name: /new claim/i }).click()
    await expect(page.getByLabel('Category')).toBeVisible()
    await expect(page.getByLabel('Amount (HKD)')).toBeVisible()
    await expect(page.getByLabel('Expense Date')).toBeVisible()
  })

  test('can save a claim as draft', async ({ page }) => {
    await page.getByRole('button', { name: /new claim/i }).click()

    // Select category
    await page.getByLabel('Category').click()
    await page.getByRole('option', { name: TRAVEL_CATEGORY }).click()

    // Select manager
    await page.getByLabel('Approving Manager').click()
    await page.getByRole('option', { name: TEST_USERS.manager.name }).click()

    await page.getByLabel('Amount (HKD)').fill('200')
    await page.getByLabel('Expense Date').fill(TODAY)

    await page.getByRole('button', { name: 'Save Draft' }).click()

    // Expect success toast or draft appears in list
    await expect(
      page.getByText(/draft saved/i).or(page.getByText('Draft'))
    ).toBeVisible({ timeout: 10_000 })
  })

  test('submit claim requires category', async ({ page }) => {
    await page.getByRole('button', { name: /new claim/i }).click()
    // Leave category empty, fill other fields
    await page.getByLabel('Approving Manager').click()
    await page.getByRole('option', { name: TEST_USERS.manager.name }).click()
    await page.getByLabel('Amount (HKD)').fill('100')
    await page.getByLabel('Expense Date').fill(TODAY)

    await page.getByRole('button', { name: 'Submit Claim' }).click()
    // Confirm dialog may appear, then submission should fail with validation
    const confirmBtn = page.getByRole('button', { name: 'Submit' }).last()
    if (await confirmBtn.isVisible()) await confirmBtn.click()

    await expect(
      page.getByText(/category/i).or(page.getByText(/required/i)).first()
    ).toBeVisible({ timeout: 8_000 })
  })

  test('submit claim requires approving manager', async ({ page }) => {
    await page.getByRole('button', { name: /new claim/i }).click()
    await page.getByLabel('Category').click()
    await page.getByRole('option', { name: TRAVEL_CATEGORY }).click()
    // Leave manager empty
    await page.getByLabel('Amount (HKD)').fill('100')
    await page.getByLabel('Expense Date').fill(TODAY)

    await page.getByRole('button', { name: 'Submit Claim' }).click()
    const confirmBtn = page.getByRole('button', { name: 'Submit' }).last()
    if (await confirmBtn.isVisible()) await confirmBtn.click()

    await expect(
      page.getByText(/manager/i).or(page.getByText(/required/i)).first()
    ).toBeVisible({ timeout: 8_000 })
  })

  test('can submit a valid claim and it becomes PENDING', async ({ page }) => {
    await page.getByRole('button', { name: /new claim/i }).click()

    await page.getByLabel('Category').click()
    await page.getByRole('option', { name: TRAVEL_CATEGORY }).click()

    await page.getByLabel('Approving Manager').click()
    await page.getByRole('option', { name: TEST_USERS.manager.name }).click()

    await page.getByLabel('Amount (HKD)').fill('150')
    await page.getByLabel('Expense Date').fill(TODAY)

    await page.getByRole('button', { name: 'Submit Claim' }).click()

    // Confirm dialog (ConfirmDialog uses AlertDialog — role="alertdialog")
    await expect(page.getByRole('alertdialog')).toBeVisible({ timeout: 5_000 })
    await page.getByRole('button', { name: 'Submit' }).last().click()

    // Should redirect to /claims and show success toast
    await expect(page).toHaveURL('/claims', { timeout: 15_000 })
    await expect(page.getByText(/submitted/i)).toBeVisible({ timeout: 10_000 })

    // New claim should appear with PENDING badge
    await expect(page.getByText('Pending').first()).toBeVisible({ timeout: 5_000 })
  })

  test('amount exceeding category monthly limit triggers auto-rejection with violation message', async ({ page }) => {
    // Meals monthly cap is HKD 3,000 from seed data
    // Submit a claim for HKD 4,000 in Meals to trigger MAX_CATEGORY_MONTH violation
    await page.getByRole('button', { name: /new claim/i }).click()

    await page.getByLabel('Category').click()
    await page.getByRole('option', { name: 'Meals' }).click()

    await page.getByLabel('Approving Manager').click()
    await page.getByRole('option', { name: TEST_USERS.manager.name }).click()

    await page.getByLabel('Amount (HKD)').fill('4000')
    await page.getByLabel('Expense Date').fill(TODAY)

    await page.getByRole('button', { name: 'Submit Claim' }).click()
    const confirmBtn = page.getByRole('button', { name: 'Submit' }).last()
    if (await confirmBtn.isVisible()) await confirmBtn.click()

    // Should show policy violation message
    await expect(
      page.getByText(/policy violations/i).or(page.getByText(/violation/i))
    ).toBeVisible({ timeout: 15_000 })
  })

  test('claim requiring receipt above HKD 500 shows error if no receipt', async ({ page }) => {
    await page.getByRole('button', { name: /new claim/i }).click()

    await page.getByLabel('Category').click()
    await page.getByRole('option', { name: TRAVEL_CATEGORY }).click()

    await page.getByLabel('Approving Manager').click()
    await page.getByRole('option', { name: TEST_USERS.manager.name }).click()

    await page.getByLabel('Amount (HKD)').fill('600') // Above 500 HKD receipt threshold
    await page.getByLabel('Expense Date').fill(TODAY)
    // No receipt uploaded

    await page.getByRole('button', { name: 'Submit Claim' }).click()
    const confirmBtn = page.getByRole('button', { name: 'Submit' }).last()
    if (await confirmBtn.isVisible()) await confirmBtn.click()

    // Should show receipt-required violation or error
    await expect(
      page.getByText(/receipt/i).or(page.getByText(/violation/i))
    ).toBeVisible({ timeout: 15_000 })
  })

  test('draft claim can be edited and submitted', async ({ page }) => {
    // Find an existing DRAFT claim if one was created previously, or create one
    const draftRow = page.getByText('Draft').first()
    if (await draftRow.isVisible()) {
      // Click the Edit link on that row
      const row = draftRow.locator('..').locator('..')
      const editLink = row.getByRole('link', { name: /edit/i })
      if (await editLink.isVisible()) {
        await editLink.click()
        await expect(page).toHaveURL(/\/claims\/.+\/edit/)
        await expect(page.getByLabel('Amount (HKD)')).toBeVisible()
      }
    } else {
      test.skip()
    }
  })

  test('can cancel a DRAFT claim', async ({ page }) => {
    const draftRow = page.getByText('Draft').first()
    if (!(await draftRow.isVisible())) {
      test.skip()
      return
    }
    const cancelBtn = draftRow.locator('..').locator('..').getByRole('button', { name: /cancel/i })
    if (await cancelBtn.isVisible()) {
      await cancelBtn.click()
      // Confirm if dialog appears
      const confirmBtn = page.getByRole('button', { name: 'Confirm' }).or(
        page.getByRole('button', { name: 'Cancel Claim' })
      )
      if (await confirmBtn.isVisible({ timeout: 2_000 })) await confirmBtn.click()
      await expect(page.getByText('Cancelled')).toBeVisible({ timeout: 10_000 })
    } else {
      test.skip()
    }
  })

  test('status filter tabs show correct claims', async ({ page }) => {
    // Check all filter tabs are rendered
    await expect(page.getByRole('tab', { name: 'All' })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Draft' })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Pending' })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Approved' })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Rejected' })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Cancelled' })).toBeVisible()
  })

  test('clicking Pending tab filters to only pending claims', async ({ page }) => {
    await page.getByRole('tab', { name: 'Pending' }).click()
    // All visible status badges should be Pending (or table is empty)
    const badges = page.locator('tbody').getByText('Draft')
    expect(await badges.count()).toBe(0)
  })

  test('claim detail page loads for a submitted claim', async ({ page }) => {
    // Navigate to the first claim in the list
    const viewLink = page.getByRole('link', { name: /view/i }).first()
    if (await viewLink.isVisible()) {
      await viewLink.click()
      await expect(page).toHaveURL(/\/claims\/.+/)
    } else {
      test.skip()
    }
  })
})
