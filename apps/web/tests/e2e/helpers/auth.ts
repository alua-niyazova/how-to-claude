import type { Page } from '@playwright/test'

export async function loginAs(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  // Wait for redirect away from /login
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15_000 })
}

export async function logout(page: Page) {
  // Find and click the logout button in the nav/sidebar
  await page.getByRole('button', { name: /sign out|log out/i }).click()
  await page.waitForURL('/login', { timeout: 10_000 })
}
