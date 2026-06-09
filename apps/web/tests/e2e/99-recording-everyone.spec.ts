/**
 * Raw footage capture for enablement video — Module 1: Everyone.
 *
 * Not a real test. This spec drives the employee flow at a deliberately slow
 * pace so the resulting video can be cut against the narrator V/O in post.
 *
 * Runs against the dev Supabase project pointed at by .env.local. Creates two
 * scratch users (employee + manager) under a `recording-*@expense-recording.local`
 * namespace, then deletes them in afterAll. Does NOT depend on the main e2e
 * globalSetup, which is stale post-RBAC migration.
 *
 * Run with:
 *   pnpm --filter web exec playwright test \
 *     --config playwright.recording.config.ts \
 *     99-recording-everyone.spec.ts
 */
import { test, expect, type Page } from '@playwright/test'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// ---------------------------------------------------------------------------
// Scratch users + setup helpers
// ---------------------------------------------------------------------------

// Stable short emails so the address visible on the login screen reads cleanly
// in the recording (e.g. "emily@expense.test"), and matches the short display
// name that appears throughout the UI. Idempotent setup deletes existing rows
// first, so re-running is safe.
const EMPLOYEE = {
  email: 'emily@expense.test',
  password: 'EmilyDemo1!',
  name: 'Emily',
}

const MANAGER = {
  email: 'david@expense.test',
  password: 'DavidDemo1!',
  name: 'David',
}

type Created = { authId: string; userId: string }
type PolicyTrap = { ruleId: string; categoryName: string; happyAmount: string; overAmount: string }
const created: { employee?: Created; manager?: Created; policy?: PolicyTrap } = {}

function adminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY — required for recording setup.',
    )
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

async function provisionUser(
  admin: SupabaseClient,
  user: typeof EMPLOYEE,
  roleName: string,
  departmentId: string,
): Promise<Created> {
  // Look up role by name
  const { data: role, error: roleErr } = await admin
    .from('roles')
    .select('id, name, is_active, role_permissions(permission)')
    .eq('name', roleName)
    .single()
  if (roleErr || !role) throw new Error(`Role "${roleName}" not found: ${roleErr?.message}`)

  // Idempotent cleanup: an earlier run may have left an orphan users row
  // (auth user deleted but DB row stuck behind a FK). Delete dependents +
  // the DB row first, then drop any existing auth user with this email.
  const { data: orphan } = await admin
    .from('users')
    .select('id')
    .eq('email', user.email)
    .maybeSingle()
  if (orphan) {
    await admin.from('expense_claims').delete().eq('claimant_id', orphan.id)
    await admin.from('expense_claims').delete().eq('approving_manager_id', orphan.id)
    await admin.from('audit_logs').delete().eq('user_id', orphan.id)
    await admin.from('rate_limits').delete().eq('user_id', orphan.id)
    await admin.from('user_roles').delete().eq('user_id', orphan.id)
    await admin.from('users').delete().eq('id', orphan.id)
  }
  const { data: existingList } = await admin.auth.admin.listUsers()
  const existing = existingList?.users?.find((u) => u.email === user.email)
  if (existing) await admin.auth.admin.deleteUser(existing.id)

  const { data: authData, error: authErr } = await admin.auth.admin.createUser({
    email: user.email,
    password: user.password,
    app_metadata: { requiresPasswordChange: false },
    email_confirm: true,
  })
  if (authErr || !authData?.user) {
    throw new Error(`auth.admin.createUser failed for ${user.email}: ${authErr?.message}`)
  }

  // Insert users row (no `role` column — gone after 00007)
  const { data: userRow, error: dbErr } = await admin
    .from('users')
    .insert({
      email: user.email,
      name: user.name,
      department_id: departmentId,
      supabase_auth_id: authData.user.id,
      is_active: true,
    })
    .select('id')
    .single()
  if (dbErr || !userRow) {
    await admin.auth.admin.deleteUser(authData.user.id)
    throw new Error(`users insert failed for ${user.email}: ${dbErr?.message}`)
  }

  // Write user_roles directly (service-role bypasses RLS; the canonical
  // set_user_roles RPC requires USER_MANAGE on the caller's JWT, which the
  // service-role context does not carry).
  const { error: urErr } = await admin
    .from('user_roles')
    .insert({ user_id: userRow.id, role_id: role.id })
  if (urErr) {
    await admin.from('users').delete().eq('id', userRow.id)
    await admin.auth.admin.deleteUser(authData.user.id)
    throw new Error(`user_roles insert failed for ${user.email}: ${urErr.message}`)
  }

  // Inline equivalent of syncUserAuthMetadata — gather roles + permissions
  // and write into app_metadata so the JWT carries them.
  const { data: roleRows } = await admin
    .from('user_roles')
    .select('roles!inner(name, is_active, role_permissions(permission))')
    .eq('user_id', userRow.id)

  const roleNames: string[] = []
  const perms = new Set<string>()
  // Supabase types the inner join as an array even though !inner returns a
  // single row; cast via `unknown` to assert the actual runtime shape.
  for (const ur of (roleRows ?? []) as unknown as Array<{
    roles: { name: string; is_active: boolean; role_permissions: Array<{ permission: string }> }
  }>) {
    if (!ur.roles?.is_active) continue
    roleNames.push(ur.roles.name)
    for (const rp of ur.roles.role_permissions) perms.add(rp.permission)
  }

  const { error: metaErr } = await admin.auth.admin.updateUserById(authData.user.id, {
    app_metadata: { roles: roleNames, permissions: [...perms] },
  })
  if (metaErr) throw new Error(`app_metadata sync failed for ${user.email}: ${metaErr.message}`)

  return { authId: authData.user.id, userId: userRow.id }
}

async function cleanupUser(admin: SupabaseClient, c: Created | undefined) {
  if (!c) return
  // Best-effort cleanup; ignore errors so partial state can still be undone.
  await admin.from('expense_claims').delete().eq('claimant_id', c.userId)
  await admin.from('expense_claims').delete().eq('approving_manager_id', c.userId)
  await admin.from('audit_logs').delete().eq('user_id', c.userId)
  await admin.from('rate_limits').delete().eq('user_id', c.userId)
  await admin.from('user_roles').delete().eq('user_id', c.userId)
  await admin.from('users').delete().eq('id', c.userId)
  await admin.auth.admin.deleteUser(c.authId)
}

// ---------------------------------------------------------------------------
// Setup / teardown
// ---------------------------------------------------------------------------

test.describe.configure({ mode: 'serial' })

async function ensurePolicyTrap(
  admin: SupabaseClient,
): Promise<PolicyTrap> {
  // Look for a category with no active MAX_CATEGORY_MONTH rule already on it,
  // preferring Meals — then seed our own rule so Scene B's over-cap claim
  // reliably auto-rejects regardless of what dev has configured.
  const { data: cats } = await admin
    .from('categories')
    .select('id, name')
    .eq('is_active', true)
    .order('name')
  if (!cats?.length) throw new Error('no active categories')

  const { data: rules } = await admin
    .from('policy_rules')
    .select('category_id')
    .eq('type', 'MAX_CATEGORY_MONTH')
    .eq('is_active', true)
    .not('category_id', 'is', null)
  const taken = new Set((rules ?? []).map((r) => r.category_id))

  const meals = cats.find((c) => /meals/i.test(c.name))
  const chosen =
    (meals && !taken.has(meals.id) ? meals : null) ??
    cats.find((c) => !taken.has(c.id)) ??
    cats[0]

  const { data: rule, error } = await admin
    .from('policy_rules')
    .insert({
      name: 'Recording — demo monthly cap',
      type: 'MAX_CATEGORY_MONTH',
      category_id: chosen.id,
      max_amount: 500,
      is_active: true,
    })
    .select('id')
    .single()
  if (error || !rule) throw new Error(`policy_rules insert failed: ${error?.message}`)

  return {
    ruleId: rule.id,
    categoryName: chosen.name,
    happyAmount: '248.00',
    overAmount: '1500.00',
  }
}

test.beforeAll(async () => {
  const admin = adminClient()

  // Pick the first active department — both users share it so the manager
  // appears in the employee's approving-manager dropdown.
  const { data: dept, error: deptErr } = await admin
    .from('departments')
    .select('id, name')
    .eq('is_active', true)
    .limit(1)
    .single()
  if (deptErr || !dept) throw new Error(`no active department found: ${deptErr?.message}`)

  created.manager = await provisionUser(admin, MANAGER, 'claim_approver', dept.id)
  created.employee = await provisionUser(admin, EMPLOYEE, 'claim_submitter', dept.id)
  created.policy = await ensurePolicyTrap(admin)
})

test.afterAll(async () => {
  const admin = adminClient()
  await cleanupUser(admin, created.employee)
  await cleanupUser(admin, created.manager)
  if (created.policy) await admin.from('policy_rules').delete().eq('id', created.policy.ruleId)
})

// ---------------------------------------------------------------------------
// Pacing constants (deliberately slow for video legibility)
// ---------------------------------------------------------------------------

const BEAT = { short: 600, medium: 1200, long: 2200 }

const RECEIPT_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQI12P4//8/AwAI/wH/MO4nKAAAAABJRU5ErkJggg==',
  'base64',
)
const RECEIPT_FILENAME = 'Cafe-Bonjour-2026-05-15.png'

/**
 * Smooth scroll the actual scroll container to the bottom over `durationMs`
 * using a manual rAF loop.
 *
 * Two non-obvious reasons this can't just be `window.scrollTo({ behavior:
 * 'smooth' })`:
 *   1. Chromium headless treats CSS smooth-scroll as instant — the recording
 *      never sees the motion.
 *   2. The dashboard layout pins `<div class="h-screen overflow-hidden">` at
 *      the root and gives `overflow-y-auto` to `<main>`, so the *window*
 *      doesn't scroll at all. The scroll axis lives on `<main>`. Same applies
 *      to the auth layout for completeness.
 */
async function smoothScrollToBottom(page: Page, durationMs = 1500) {
  await page.evaluate((duration) => {
    return new Promise<void>((resolve) => {
      // Pick the first element that is actually scrollable, in priority order.
      function findScroller(): Element {
        const candidates = [
          document.querySelector('main'),
          document.scrollingElement,
          document.documentElement,
        ].filter((el): el is Element => el !== null)
        for (const el of candidates) {
          if (el.scrollHeight - el.clientHeight > 4) return el
        }
        return document.documentElement
      }
      const scroller = findScroller()
      const start = scroller.scrollTop
      const end = scroller.scrollHeight - scroller.clientHeight
      const distance = end - start
      if (distance <= 4) {
        resolve()
        return
      }
      const startTime = performance.now()
      function tick(now: number) {
        const t = Math.min((now - startTime) / duration, 1)
        // sinusoidal ease-in-out
        const eased = 0.5 - Math.cos(t * Math.PI) / 2
        scroller.scrollTop = start + distance * eased
        if (t < 1) requestAnimationFrame(tick)
        else resolve()
      }
      requestAnimationFrame(tick)
    })
  }, durationMs)
}

const BRAND_PURPLE = '#571A64'
const TITLE_CARD_ID = '__recording-title-card'
const END_CARD_ID = '__recording-end-card'

async function renderTitleCard(page: Page, title: string, subtitle: string) {
  await page.evaluate(
    ({ title, subtitle, brand, id }) => {
      const existing = document.getElementById(id)
      if (existing) existing.remove()
      const overlay = document.createElement('div')
      overlay.id = id
      overlay.style.cssText = `
        position: fixed; inset: 0; z-index: 2147483647;
        display: flex; flex-direction: column;
        align-items: center; justify-content: center;
        gap: 16px;
        background: #ffffff;
        font-family: 'Inter', system-ui, -apple-system, sans-serif;
      `
      overlay.innerHTML = `
        <div style="font-size: 56px; font-weight: 800; color: ${brand};
                    letter-spacing: -0.02em;">${title}</div>
        <div style="font-size: 20px; font-weight: 600; color: #6b7280;
                    letter-spacing: -0.01em;">${subtitle}</div>
      `
      document.body.appendChild(overlay)
    },
    { title, subtitle, brand: BRAND_PURPLE, id: TITLE_CARD_ID },
  )
}

async function removeTitleCard(page: Page) {
  await page.evaluate((id) => {
    document.getElementById(id)?.remove()
  }, TITLE_CARD_ID)
}

async function renderEndCard(page: Page, headline: string, footer: string) {
  await page.evaluate(
    ({ headline, footer, brand, id }) => {
      const existing = document.getElementById(id)
      if (existing) existing.remove()
      const overlay = document.createElement('div')
      overlay.id = id
      overlay.style.cssText = `
        position: fixed; inset: 0; z-index: 2147483647;
        display: flex; flex-direction: column;
        align-items: center; justify-content: center;
        gap: 28px;
        background: #ffffff;
        font-family: 'Inter', system-ui, -apple-system, sans-serif;
        padding: 80px;
      `
      overlay.innerHTML = `
        <div style="font-size: 44px; font-weight: 800; color: ${brand};
                    letter-spacing: -0.02em; text-align: center;
                    max-width: 900px; line-height: 1.2;">${headline}</div>
        <div style="font-size: 18px; font-weight: 600; color: #6b7280;
                    letter-spacing: -0.01em; text-align: center;">${footer}</div>
      `
      document.body.appendChild(overlay)
    },
    { headline, footer, brand: BRAND_PURPLE, id: END_CARD_ID },
  )
}

async function removeEndCard(page: Page) {
  await page.evaluate((id) => {
    document.getElementById(id)?.remove()
  }, END_CARD_ID)
}

const CAPTION_ID = '__recording-caption'

async function showCaption(page: Page, text: string) {
  await page.evaluate(
    ({ text, id }) => {
      let cap = document.getElementById(id)
      if (!cap) {
        cap = document.createElement('div')
        cap.id = id
        cap.style.cssText = `
          position: fixed;
          left: 50%; bottom: 56px;
          transform: translateX(-50%);
          z-index: 2147483646;
          background: rgba(15, 15, 20, 0.70);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          color: #ffffff;
          padding: 14px 22px;
          border-radius: 12px;
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          font-size: 18px;
          font-weight: 600;
          letter-spacing: -0.01em;
          line-height: 1.4;
          max-width: 78%;
          text-align: center;
          box-shadow: 0 12px 36px rgba(0, 0, 0, 0.28);
        `
        document.body.appendChild(cap)
      }
      cap.textContent = text
    },
    { text, id: CAPTION_ID },
  )
}

async function hideCaption(page: Page) {
  await page.evaluate((id) => {
    document.getElementById(id)?.remove()
  }, CAPTION_ID)
}

/**
 * Show a caption, hold it on screen long enough to read, then remove it.
 * Hold time is `max(minMs, wordCount * msPerWord)` so longer captions get
 * longer reads. Defaults assume the average corporate viewer reads ~200wpm.
 */
async function captionFor(
  page: Page,
  text: string,
  { minMs = 1500, msPerWord = 300 }: { minMs?: number; msPerWord?: number } = {},
) {
  await showCaption(page, text)
  const wordCount = text.trim().split(/\s+/).length
  const holdMs = Math.max(minMs, wordCount * msPerWord)
  await page.waitForTimeout(holdMs)
  await hideCaption(page)
}

// ---------------------------------------------------------------------------
// Hover highlight: draws a brand-purple pulsing ring around the target element
// so the viewer can see *which* control the caption is talking about.
// ---------------------------------------------------------------------------

const HIGHLIGHT_ID = '__recording-highlight'
const HIGHLIGHT_KEYFRAMES_ID = '__recording-highlight-keyframes'

async function showHighlight(page: Page, locator: import('@playwright/test').Locator) {
  const handle = await locator.elementHandle()
  if (!handle) return
  await handle.scrollIntoViewIfNeeded()
  const box = await handle.boundingBox()
  if (!box) return

  await page.evaluate(
    ({ box, brand, id, keyframesId }) => {
      // Inject the pulse keyframes once per page.
      if (!document.getElementById(keyframesId)) {
        const style = document.createElement('style')
        style.id = keyframesId
        style.textContent = `
          @keyframes __recordingPulse {
            0%, 100% {
              box-shadow:
                0 0 0 4px rgba(87, 26, 100, 0.30),
                0 0 28px rgba(87, 26, 100, 0.55);
            }
            50% {
              box-shadow:
                0 0 0 9px rgba(87, 26, 100, 0.42),
                0 0 40px rgba(87, 26, 100, 0.75);
            }
          }
        `
        document.head.appendChild(style)
      }
      // Remove any previous highlight before drawing a new one.
      document.getElementById(id)?.remove()
      const ring = document.createElement('div')
      ring.id = id
      const pad = 6
      ring.style.cssText = `
        position: fixed;
        left: ${box.x - pad}px;
        top: ${box.y - pad}px;
        width: ${box.width + pad * 2}px;
        height: ${box.height + pad * 2}px;
        z-index: 2147483645;
        pointer-events: none;
        border: 3px solid ${brand};
        border-radius: 12px;
        animation: __recordingPulse 1.2s ease-in-out infinite;
      `
      document.body.appendChild(ring)
    },
    { box, brand: BRAND_PURPLE, id: HIGHLIGHT_ID, keyframesId: HIGHLIGHT_KEYFRAMES_ID },
  )
}

async function hideHighlight(page: Page) {
  await page.evaluate((id) => {
    document.getElementById(id)?.remove()
  }, HIGHLIGHT_ID)
}

/**
 * Highlight a locator, hold the ring on screen for `durationMs`, then remove
 * it. Convenient wrapper for the common "show me this button" beat.
 */
async function highlightFor(
  page: Page,
  locator: import('@playwright/test').Locator,
  durationMs = 1500,
) {
  await showHighlight(page, locator)
  await page.waitForTimeout(durationMs)
  await hideHighlight(page)
}

// ---------------------------------------------------------------------------
// Section dividers: a smaller card than the full-screen title/end cards,
// shown between use-case sections so the viewer always knows where they are.
// ---------------------------------------------------------------------------

const SECTION_DIVIDER_ID = '__recording-section-divider'

async function renderSectionDivider(page: Page, sectionNumber: number, title: string) {
  await page.evaluate(
    ({ n, title, brand, id }) => {
      document.getElementById(id)?.remove()
      const overlay = document.createElement('div')
      overlay.id = id
      overlay.style.cssText = `
        position: fixed; inset: 0; z-index: 2147483647;
        display: flex; flex-direction: column;
        align-items: center; justify-content: center;
        gap: 14px;
        background: #ffffff;
        font-family: 'Inter', system-ui, -apple-system, sans-serif;
      `
      overlay.innerHTML = `
        <div style="font-size: 16px; font-weight: 700; color: #6b7280;
                    letter-spacing: 0.10em; text-transform: uppercase;">Section ${n}</div>
        <div style="font-size: 44px; font-weight: 800; color: ${brand};
                    letter-spacing: -0.02em; text-align: center;
                    max-width: 900px; line-height: 1.2;">${title}</div>
      `
      document.body.appendChild(overlay)
    },
    { n: sectionNumber, title, brand: BRAND_PURPLE, id: SECTION_DIVIDER_ID },
  )
}

async function removeSectionDivider(page: Page) {
  await page.evaluate((id) => {
    document.getElementById(id)?.remove()
  }, SECTION_DIVIDER_ID)
}

async function loginAsEmployee(page: Page) {
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible()
  await page.waitForTimeout(BEAT.medium)

  await page.locator('input#email').fill(EMPLOYEE.email)
  await page.waitForTimeout(BEAT.short)
  await page.locator('input#password').fill(EMPLOYEE.password)
  await page.waitForTimeout(BEAT.medium)

  await page.getByRole('button', { name: /^sign in$/i }).click()
  await page.waitForURL('**/claims', { timeout: 20_000 })
}

// ---------------------------------------------------------------------------
// Recording scenes
// ---------------------------------------------------------------------------

test('Module 1 — full take', async ({ page }) => {
  const policy = created.policy!

  // ── Title card
  await page.goto('/login')
  await renderTitleCard(page, 'Expense Claims', 'Module 1 of 4 — For Everyone')
  await page.waitForTimeout(2500)
  await removeTitleCard(page)

  // ── Welcome captions over the login page
  await captionFor(page, 'In this module:')
  await captionFor(page, 'Signing in and password reset.')
  await captionFor(page, 'Submitting and cancelling a claim.')
  await captionFor(page, 'Policy rejection. Editing and resubmitting.')

  // ════════════════════════════════════════════════════════════════════
  // SECTION 1 — Sign in
  // ════════════════════════════════════════════════════════════════════
  await renderSectionDivider(page, 1, 'Sign in')
  await page.waitForTimeout(1800)
  await removeSectionDivider(page)

  await captionFor(page, 'This is the sign-in screen.')
  await highlightFor(page, page.locator('input#email'))
  await page.locator('input#email').fill(EMPLOYEE.email)
  await captionFor(page, 'Enter your company email.')
  await highlightFor(page, page.locator('input#password'))
  await page.locator('input#password').fill(EMPLOYEE.password)
  await captionFor(page, 'And your password.')
  const signInButton = page.getByRole('button', { name: /^sign in$/i })
  await highlightFor(page, signInButton)
  await showCaption(page, 'Selecting Sign in.')
  await signInButton.click()
  await page.waitForURL('**/claims', { timeout: 20_000 })
  await page.waitForTimeout(1500)
  await hideCaption(page)
  await captionFor(page, "You're signed in to My Claims.")

  // ════════════════════════════════════════════════════════════════════
  // SECTION 2 — Forgot password
  // ════════════════════════════════════════════════════════════════════
  await renderSectionDivider(page, 2, 'Forgot password')
  // During the divider, sign out so /login renders cleanly.
  await page.context().clearCookies()
  await page.waitForTimeout(1800)
  await removeSectionDivider(page)

  await page.goto('/login')
  await page.waitForTimeout(800)
  await captionFor(page, 'If you forget your password,')
  const forgotLink = page.getByRole('button', { name: /forgot/i })
  await highlightFor(page, forgotLink)
  await captionFor(page, 'click the Forgot link.')
  await forgotLink.click()
  await page.waitForTimeout(800)
  await captionFor(page, 'Enter your email here.')
  await highlightFor(page, page.locator('input#email'))
  await page.locator('input#email').fill(EMPLOYEE.email)
  const sendResetBtn = page.getByRole('button', { name: /send reset link/i })
  await highlightFor(page, sendResetBtn)
  await captionFor(page, 'And click Send reset link.')
  await sendResetBtn.click()
  await page.waitForTimeout(1500)
  await captionFor(page, "You'll receive a reset link by email.")

  // ════════════════════════════════════════════════════════════════════
  // SECTION 3 — Submit a claim
  // ════════════════════════════════════════════════════════════════════
  await renderSectionDivider(page, 3, 'Submit a claim')
  // Behind the divider: sign back in so Section 3 starts on /claims.
  await loginAsEmployee(page)
  await page.waitForTimeout(1800)
  await removeSectionDivider(page)

  const newClaimLink = page.getByRole('link', { name: 'New Claim' })
  await highlightFor(page, newClaimLink)
  await captionFor(page, 'Start a new claim from here.')
  await newClaimLink.click()
  await page.waitForURL('**/claims/new')
  await page.waitForTimeout(1200)

  await highlightFor(page, page.locator('input#amount'), 1200)
  await page.locator('input#amount').fill(policy.happyAmount)
  await captionFor(page, 'Enter the amount in HK dollars.')

  await highlightFor(page, page.locator('select#categoryId'), 1200)
  await page.locator('select#categoryId').selectOption({ label: policy.categoryName })
  await captionFor(page, 'Pick the category.')

  await highlightFor(page, page.locator('input#expenseDate'), 1200)
  await captionFor(page, 'Expense date defaults to today.')

  await highlightFor(page, page.locator('select#approvingManagerIdSelect'), 1200)
  await page.locator('select#approvingManagerIdSelect').selectOption({ label: MANAGER.name })
  await captionFor(page, 'Choose your approving manager.')

  await highlightFor(page, page.locator('textarea#description'), 1200)
  await page.locator('textarea#description')
    .pressSequentially('Client lunch — Q2 planning, Café Bonjour', { delay: 25 })
  await captionFor(page, 'A short description helps the approver.')

  await captionFor(page, 'Before uploading, scroll into view.')
  await smoothScrollToBottom(page)

  await showCaption(page, 'Attach a receipt. PDF, JPG, or PNG.')
  await page.locator('input[type="file"]').setInputFiles({
    name: RECEIPT_FILENAME, mimeType: 'image/png', buffer: RECEIPT_PNG,
  })
  await expect(page.locator('input[name="receiptUrl"]')).toBeAttached({ timeout: 20_000 })
  await page.waitForTimeout(2000)
  await hideCaption(page)

  const submitButton = page.getByRole('button', { name: /submit for approval/i })
  await highlightFor(page, submitButton)
  await captionFor(page, 'Then submit for approval.')
  await submitButton.click()
  await captionFor(page, 'Confirm before submitting.')
  const confirmSubmit = page.getByRole('button', { name: /^submit claim$/i })
  await highlightFor(page, confirmSubmit)
  await showCaption(page, 'Your manager is notified automatically.')
  await confirmSubmit.click()
  await page.waitForURL('**/claims', { timeout: 15_000 })
  await page.waitForTimeout(2000)
  await hideCaption(page)
  await captionFor(page, 'The claim is now Pending.')

  // ════════════════════════════════════════════════════════════════════
  // SECTION 4 — Cancel a claim
  // ════════════════════════════════════════════════════════════════════
  await renderSectionDivider(page, 4, 'Cancel a claim')
  await page.waitForTimeout(1800)
  await removeSectionDivider(page)

  await captionFor(page, "Open the pending claim you'd like to cancel.")
  const firstViewLink = page.getByRole('link', { name: /view/i }).first()
  await highlightFor(page, firstViewLink)
  await firstViewLink.click()
  await page.waitForURL(/\/claims\/[a-f0-9-]+/, { timeout: 8_000 })
  await page.waitForTimeout(1200)
  await smoothScrollToBottom(page)

  // The detail-page Cancel Claim button is the first; the dialog's confirm
  // is appended later as the second occurrence.
  const cancelBtn = page.getByRole('button', { name: 'Cancel Claim' }).first()
  await highlightFor(page, cancelBtn)
  await captionFor(page, 'Click Cancel Claim on the detail page.')
  await cancelBtn.click()
  await page.waitForTimeout(800)
  const confirmCancel = page.getByRole('button', { name: 'Cancel Claim' }).last()
  await highlightFor(page, confirmCancel)
  await captionFor(page, 'Confirm to cancel.')
  await confirmCancel.click()
  await page.waitForTimeout(1800)
  await captionFor(page, 'The claim is now Cancelled.')

  // ════════════════════════════════════════════════════════════════════
  // SECTION 5 — Policy rejection
  // ════════════════════════════════════════════════════════════════════
  await renderSectionDivider(page, 5, 'Policy rejection')
  await page.waitForTimeout(1800)
  await removeSectionDivider(page)

  await page.goto('/claims')
  await page.waitForTimeout(800)
  await captionFor(page, 'Now a claim that breaks policy.')
  const newClaimLink2 = page.getByRole('link', { name: 'New Claim' })
  await highlightFor(page, newClaimLink2, 1200)
  await newClaimLink2.click()
  await page.waitForURL('**/claims/new')
  await page.waitForTimeout(800)

  await highlightFor(page, page.locator('input#amount'), 1200)
  await page.locator('input#amount').fill(policy.overAmount)
  await captionFor(page, 'An amount over the category limit.')

  await page.locator('select#categoryId').selectOption({ label: policy.categoryName })
  await page.locator('select#approvingManagerIdSelect').selectOption({ label: MANAGER.name })
  await page.locator('textarea#description')
    .pressSequentially('Team dinner — over category limit', { delay: 25 })

  await smoothScrollToBottom(page)
  await page.locator('input[type="file"]').setInputFiles({
    name: RECEIPT_FILENAME, mimeType: 'image/png', buffer: RECEIPT_PNG,
  })
  await expect(page.locator('input[name="receiptUrl"]')).toBeAttached({ timeout: 20_000 })
  await page.waitForTimeout(1200)

  await captionFor(page, 'Submitting.')
  await page.getByRole('button', { name: /submit for approval/i }).click()
  await page.getByRole('button', { name: /^submit claim$/i }).click()
  await page.waitForURL('**/claims', { timeout: 15_000 })
  await captionFor(page, 'The app checks every claim against policy.')
  await captionFor(page, 'Auto-rejected before reaching the manager.')

  // Open the rejected claim
  const rejectedView = page.getByRole('link', { name: /view/i }).first()
  await highlightFor(page, rejectedView, 1200)
  await rejectedView.click()
  await page.waitForURL(/\/claims\/[a-f0-9-]+/, { timeout: 8_000 })
  await page.waitForTimeout(800)
  await smoothScrollToBottom(page)
  await page.waitForTimeout(600)
  await captionFor(page, 'The reason for rejection is explained here.', { minMs: 3500 })

  // ════════════════════════════════════════════════════════════════════
  // SECTION 6 — Edit and resubmit
  // ════════════════════════════════════════════════════════════════════
  await renderSectionDivider(page, 6, 'Edit and resubmit')
  await page.waitForTimeout(1800)
  await removeSectionDivider(page)

  // We're still on the rejected claim's detail page (scrolled to the
  // rejection-reason panel where Edit & Resubmit lives).
  const editResubmit = page.getByRole('link', { name: /edit\s*&\s*resubmit/i })
  await highlightFor(page, editResubmit)
  await captionFor(page, 'Click Edit & Resubmit.')
  await editResubmit.click()
  await page.waitForURL(/\/claims\/[a-f0-9-]+\/edit/, { timeout: 8_000 })
  await page.waitForTimeout(1200)

  // Fix the amount to be under the cap.
  await highlightFor(page, page.locator('input#amount'))
  await page.locator('input#amount').fill('')
  await page.locator('input#amount').fill('300.00')
  await captionFor(page, 'Fix the amount.')

  await smoothScrollToBottom(page)
  const resubmitBtn = page.getByRole('button', { name: /^resubmit$/i })
  await highlightFor(page, resubmitBtn)
  await captionFor(page, 'Then resubmit.')
  await resubmitBtn.click()
  await page.waitForTimeout(800)
  const confirmResubmit = page.getByRole('button', { name: /^resubmit claim$/i })
  await highlightFor(page, confirmResubmit)
  await captionFor(page, 'Confirm.')
  await confirmResubmit.click()
  await page.waitForURL('**/claims', { timeout: 15_000 })
  await page.waitForTimeout(1500)
  await captionFor(page, 'The claim is back in Pending status.')

  // ── End card
  await renderEndCard(
    page,
    'You can now sign in, submit, cancel, and resubmit your claims.',
    'Next: Module 2 — For Managers',
  )
  await page.waitForTimeout(3500)
  await removeEndCard(page)
})

// ---------------------------------------------------------------------------
// CAPTURE: deck screenshots — drives the app through each state the deck
// references and saves a clean PNG. No captions, no highlights, no dividers.
// Reuses the recording rig's user provisioning so the same scratch user is
// in effect. Run with the same command as the main recording; this test
// follows after the full take.
// ---------------------------------------------------------------------------

test('CAPTURE: deck screenshots', async ({ page }) => {
  const policy = created.policy!
  const shotDir = '../../docs/enablement/module-1-everyone/screenshots'

  // Take a screenshot with a brand-purple highlight ring around the target
  // element. Each screenshot in the deck calls out the UI element the slide
  // text refers to.
  async function shotWithHighlight(
    file: string,
    target: import('@playwright/test').Locator,
  ) {
    await showHighlight(page, target)
    // Pause one full pulse cycle so the ring is mid-glow when the camera
    // fires; otherwise we sometimes catch the dimmest frame.
    await page.waitForTimeout(700)
    await page.screenshot({ path: `${shotDir}/${file}`, fullPage: false })
    await hideHighlight(page)
  }

  // 1. login.png — Sign in button highlighted
  await page.context().clearCookies()
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible()
  await page.waitForTimeout(400)
  await shotWithHighlight(
    'login.png',
    page.getByRole('button', { name: /^sign in$/i }),
  )

  // Sign in for the rest of the captures.
  await page.locator('input#email').fill(EMPLOYEE.email)
  await page.locator('input#password').fill(EMPLOYEE.password)
  await page.getByRole('button', { name: /^sign in$/i }).click()
  await page.waitForURL('**/claims', { timeout: 20_000 })
  await expect(page.getByRole('heading', { name: /my claims/i })).toBeVisible()
  await page.waitForTimeout(500)

  // 2. my-claims.png — status tabs row highlighted. The flex container that
  // holds the tab buttons is the immediate parent of the All tab button.
  await shotWithHighlight(
    'my-claims.png',
    page.getByRole('button', { name: /^all/i }).first().locator('..'),
  )

  // 3. new-button.png — + New Claim button highlighted
  await shotWithHighlight(
    'new-button.png',
    page.getByRole('link', { name: 'New Claim' }),
  )

  // 4. form-empty.png — Receipt drop zone highlighted. The visible drop zone
  // is the <label> that wraps the hidden file input.
  await page.getByRole('link', { name: 'New Claim' }).click()
  await page.waitForURL('**/claims/new')
  await page.waitForTimeout(500)
  await shotWithHighlight(
    'form-empty.png',
    page.locator('input[type="file"]').locator('..'),
  )

  // 5. confirm-dialog.png — Submit Claim button in the dialog highlighted
  await page.locator('input#amount').fill(policy.happyAmount)
  await page.locator('select#categoryId').selectOption({ label: policy.categoryName })
  await page.locator('select#approvingManagerIdSelect').selectOption({ label: MANAGER.name })
  await page.locator('textarea#description').fill('Sample claim — for deck screenshot')
  await page.locator('input[type="file"]').setInputFiles({
    name: RECEIPT_FILENAME, mimeType: 'image/png', buffer: RECEIPT_PNG,
  })
  await expect(page.locator('input[name="receiptUrl"]')).toBeAttached({ timeout: 20_000 })
  await page.waitForTimeout(500)
  await page.getByRole('button', { name: /submit for approval/i }).click()
  await expect(page.getByRole('heading', { name: /submit for approval\?/i })).toBeVisible()
  await page.waitForTimeout(500)
  await shotWithHighlight(
    'confirm-dialog.png',
    page.getByRole('button', { name: /^submit claim$/i }),
  )
  await page.getByRole('button', { name: /^submit claim$/i }).click()
  await page.waitForURL('**/claims', { timeout: 15_000 })

  // 6. pending-pill.png — the Pending status pill in the new row highlighted
  await page.waitForTimeout(800)
  // First Pending occurrence is the tab row's "Pending" tab; the pill in the
  // table row reads "Pending" too. Skip the tab by looking inside <td>.
  await shotWithHighlight(
    'pending-pill.png',
    page.locator('td').getByText('Pending').first(),
  )

  // 7. my-claims-tabs.png — same /claims view, View → link in the row highlighted
  // (moved here from earlier so the row exists to be opened).
  await shotWithHighlight(
    'my-claims-tabs.png',
    page.getByRole('link', { name: /view/i }).first(),
  )

  // 8 + 9. rejection-reason + edit-resubmit — submit an over-cap claim, open
  // the rejected detail, scroll to the reason panel.
  await page.getByRole('link', { name: 'New Claim' }).click()
  await page.waitForURL('**/claims/new')
  await page.locator('input#amount').fill(policy.overAmount)
  await page.locator('select#categoryId').selectOption({ label: policy.categoryName })
  await page.locator('select#approvingManagerIdSelect').selectOption({ label: MANAGER.name })
  await page.locator('textarea#description').fill('Sample claim — over the cap, for deck screenshot')
  await page.locator('input[type="file"]').setInputFiles({
    name: RECEIPT_FILENAME, mimeType: 'image/png', buffer: RECEIPT_PNG,
  })
  await expect(page.locator('input[name="receiptUrl"]')).toBeAttached({ timeout: 20_000 })
  await page.getByRole('button', { name: /submit for approval/i }).click()
  await page.getByRole('button', { name: /^submit claim$/i }).click()
  await page.waitForURL('**/claims', { timeout: 15_000 })
  await page.waitForTimeout(800)
  await page.getByRole('link', { name: /view/i }).first().click()
  await page.waitForURL(/\/claims\/[a-f0-9-]+/, { timeout: 8_000 })
  await page.waitForTimeout(600)
  await smoothScrollToBottom(page)
  await page.waitForTimeout(800)

  // 8. rejection-reason.png — Reason for Rejection panel highlighted (target
  // the header text; the ring naturally extends over the visible panel).
  await shotWithHighlight(
    'rejection-reason.png',
    page.getByText('Reason for Rejection'),
  )

  // 9. edit-resubmit.png — same frame, Edit & Resubmit link highlighted
  await shotWithHighlight(
    'edit-resubmit.png',
    page.getByRole('link', { name: 'Edit & Resubmit' }),
  )
})
