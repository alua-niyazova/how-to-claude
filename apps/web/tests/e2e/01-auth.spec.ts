import { test, expect } from '@playwright/test'
import { TEST_USERS } from './global-setup'
import { loginAs } from './helpers/auth'

test.describe('Authentication', () => {
  test('login page loads with Sign in heading', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
    await expect(page.getByLabel('Email')).toBeVisible()
    await expect(page.getByLabel('Password')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
  })

  test('shows error on invalid credentials', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill('nobody@nowhere.com')
    await page.getByLabel('Password').fill('wrongpassword')
    await page.getByRole('button', { name: 'Sign in' }).click()
    // Error message should appear and URL should stay on /login
    await expect(page).toHaveURL('/login')
    await expect(page.locator('text=/invalid|incorrect|credentials/i')).toBeVisible({ timeout: 10_000 })
  })

  test('employee can log in and sees My Claims page', async ({ page }) => {
    await loginAs(page, TEST_USERS.employee.email, TEST_USERS.employee.password)
    await expect(page).toHaveURL('/claims')
    await expect(page.getByRole('heading', { name: 'My Claims' })).toBeVisible()
  })

  test('manager can log in and sees Pending Approvals page', async ({ page }) => {
    await loginAs(page, TEST_USERS.manager.email, TEST_USERS.manager.password)
    await expect(page).toHaveURL('/approvals')
    await expect(page.getByRole('heading', { name: 'Pending Approvals' })).toBeVisible()
  })

  test('finance can log in and sees Finance Claims page', async ({ page }) => {
    await loginAs(page, TEST_USERS.finance.email, TEST_USERS.finance.password)
    await expect(page).toHaveURL('/finance/claims')
  })

  test('admin can log in and sees Admin Dashboard', async ({ page }) => {
    await loginAs(page, TEST_USERS.admin.email, TEST_USERS.admin.password)
    await expect(page).toHaveURL('/admin/dashboard')
  })

  test('unauthenticated access to /claims redirects to /login', async ({ page }) => {
    await page.goto('/claims')
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated access to /approvals redirects to /login', async ({ page }) => {
    await page.goto('/approvals')
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated access to /admin/dashboard redirects to /login', async ({ page }) => {
    await page.goto('/admin/dashboard')
    await expect(page).toHaveURL(/\/login/)
  })

  test('employee cannot access /approvals (role guard redirects)', async ({ page }) => {
    await loginAs(page, TEST_USERS.employee.email, TEST_USERS.employee.password)
    await page.goto('/approvals')
    // Should be redirected away — either back to /claims or /login
    await expect(page).not.toHaveURL('/approvals')
  })

  test('employee cannot access /admin/dashboard (role guard redirects)', async ({ page }) => {
    await loginAs(page, TEST_USERS.employee.email, TEST_USERS.employee.password)
    await page.goto('/admin/dashboard')
    await expect(page).not.toHaveURL('/admin/dashboard')
  })

  test('manager cannot access /admin/dashboard (role guard redirects)', async ({ page }) => {
    await loginAs(page, TEST_USERS.manager.email, TEST_USERS.manager.password)
    await page.goto('/admin/dashboard')
    await expect(page).not.toHaveURL('/admin/dashboard')
  })

  test('finance cannot access /admin/dashboard (role guard redirects)', async ({ page }) => {
    await loginAs(page, TEST_USERS.finance.email, TEST_USERS.finance.password)
    await page.goto('/admin/dashboard')
    await expect(page).not.toHaveURL('/admin/dashboard')
  })

  test('forgot password link shows reset form', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: 'Forgot password?' }).click()
    await expect(page.getByRole('heading', { name: 'Reset password' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Send reset link' })).toBeVisible()
  })

  test('back to sign in button returns to login form', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: 'Forgot password?' }).click()
    await page.getByRole('button', { name: 'Back to sign in' }).click()
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  })
})
