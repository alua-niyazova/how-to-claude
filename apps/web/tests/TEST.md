# Testing Guide

This document covers the testing strategy, tools, workflows, and Claude Code skills that support the full development-to-testing lifecycle.

> **Status note (2026-05-05):** The Playwright E2E suite is structurally outdated against the current multi-role permission model. `tests/e2e/global-setup.ts` writes `app_metadata: { role }` (legacy single-role shape) but `src/middleware.ts` reads `app_metadata.permissions`. The suite needs to be resynced — see "Phase 5b — E2E suite resync" in the PRD. Vitest unit tests and JMeter load tests are healthy.

---

## File Map

Unit suites split across the two workspaces; E2E and load tests stay in `apps/web/tests/` and `tests/load/` respectively. Per-workspace config files (`vitest.config.ts`) live at each package root.

```
apps/web/vitest.config.ts                     ← Web unit-test config (jsdom)
apps/web/playwright.config.ts                 ← E2E test config
LOADTEST.md                                   ← Load test setup, plans, thresholds (repo root)

apps/web/tests/
├── TEST.md                                   ← This file
├── unit/
│   ├── auth/
│   │   ├── permissions.test.ts               ← Server-side requirePermission wiring
│   │   └── route-priority.test.ts            ← defaultRouteFor(permissions)
│   ├── components/layout/
│   │   └── nav-items.test.tsx                ← filterNavItems by permission
│   └── utils/
│       ├── csv.test.ts, password.test.ts,
│       ├── rate-limit.test.ts, audit.test.ts
└── e2e/
    ├── global-setup.ts                       ← Creates 4 test users — see status note above
    ├── global-teardown.ts                    ← FK-ordered cleanup
    ├── helpers/
    │   └── auth.ts                           ← Login helper
    ├── 01-auth.spec.ts                       ← Login, logout, password reset, role guards
    ├── 02-employee.spec.ts                   ← Claim submit/edit/cancel/violations
    ├── 03-manager.spec.ts                    ← Approve/reject/bulk approve
    ├── 04-finance.spec.ts                    ← Approved claims view, CSV export
    └── 05-admin.spec.ts                      ← Users, categories, depts, policies, audit log

packages/shared/vitest.config.ts              ← Shared unit-test config (node)
packages/shared/tests/
├── test-helpers/
│   └── mock-supabase.ts                      ← Proxy-based Supabase mock factory (single source of truth)
├── formatters/                               ← HKD, date, ISO-date
├── permissions/                              ← getPermissionsFromUser, hasPermission
├── schemas/                                  ← Zod schemas: claim, category, department, policy-rule, user
└── policy-engine/
    ├── index.test.ts                         ← Orchestrator
    └── evaluators/
        ├── receipt-required.test.ts
        ├── duplicate-detection.test.ts
        ├── category-monthly-limit.test.ts
        └── monthly-spending-limit.test.ts

tests/load/
├── HANDOVER.md                               ← Setup notes + last-run findings
├── REMEDIATION-PLAN.md                       ← Open root causes from the free-tier scaling pass + planned fixes
├── scripts/
│   ├── seed-load-test-users.ts               ← Seeds 58 users + reference data + 500 claims
│   ├── teardown-load-test-users.ts           ← Cleans up after a run
│   ├── run-jmeter.sh                         ← Wrapper that launches a plan with the right env
│   └── check-thresholds.ts                   ← Parses statistics.json and gates on thresholds-*.json
└── jmeter/
    ├── plans/                                ← 01-baseline … 07-rate-limit-verify (.jmx, free-tier scaled)
    ├── data/                                 ← admin.csv, employees.csv, finance.csv, managers.csv
    ├── lib/                                  ← Groovy auth + cookie helpers
    ├── reports/                              ← HTML reports per run (gitignored)
    ├── results/                              ← Raw JTL output (gitignored)
    ├── jmeter.properties
    ├── thresholds.json                       ← Default p95/p99/error-rate gates
    ├── thresholds-04-soak.json               ← Looser gates for soak
    ├── thresholds-05-upload-stress.json
    ├── thresholds-06-csv-export-stress.json
    └── thresholds-07-rate-limit-verify.json

apps/web/tests/coverage/                      ← Vitest coverage output (gitignored)
apps/web/playwright-report/                   ← Playwright HTML report (gitignored)
apps/web/test-results/                        ← Playwright screenshots/traces (gitignored)
```

**Path aliases in `apps/web/vitest.config.ts`:**
- `@/` → `apps/web/src/` (import web source modules)
- Shared business logic is imported via the `@expense/shared/...` package alias; the shared mock-supabase helper at `packages/shared/tests/test-helpers/mock-supabase.ts` is imported via a relative path from web tests.

---

## Testing Layers

| Layer | Framework | Scope | Speed | Status | When to run |
|-------|-----------|-------|-------|--------|-------------|
| **Unit** | Vitest + jsdom | Pure functions, schemas, business logic, JWT permission readers | ~2s | ✅ Healthy (133/133 last verified) | Every code change |
| **Integration** | Vitest + real Supabase | Server Actions, cross-module flows, DB queries, RLS | ~30s | 🔜 Not implemented | Before PR, after schema changes |
| **E2E** | Playwright (Chromium) | Full user flows through the browser | ~3min | ⚠️ Outdated against multi-role model — needs Phase 5b resync | Before PR, after deploy |
| **Load** | JMeter 5.6.3 | Performance baselines, rate-limit verification, soak | varies (1–60 min) | ✅ Plans in place; last 01-baseline had ~70% errors per `tests/load/HANDOVER.md` — re-verify after seed checks | Before deploy, weekly soak |

### Unit Tests (Vitest)

**What they cover:**
- Policy engine evaluators (receipt-required, duplicate detection, spending limits) — `@expense/shared`
- Policy engine orchestrator (`ruleApplies`, `runPolicyEngine`) — `@expense/shared`
- Zod validation schemas (claim, category, department, policy-rule, user) — `@expense/shared`
- Format utilities (`toISODateString`, `formatHKD`, `formatDate`) and policy violation formatting — `@expense/shared`
- Permission system: `getPermissionsFromUser`, `hasPermission` — `@expense/shared`; `defaultRouteFor`, `filterNavItems` — `apps/web`
- CSV generation (`buildClaimCsvRow`, `generateClaimsCSV`) — `apps/web`
- Password generation, rate limiting, audit logging — `apps/web`

**Where they live:** unit suites are split across the two workspaces, mirroring source layout:
- `apps/web/src/lib/utils/` → `apps/web/tests/unit/utils/`
- `apps/web/src/lib/auth/` → `apps/web/tests/unit/auth/`
- `apps/web/src/app/actions/` → `apps/web/tests/unit/actions/` (requires Supabase mocking)
- `packages/shared/src/policy-engine/` → `packages/shared/tests/policy-engine/`
- `packages/shared/src/schemas/` → `packages/shared/tests/schemas/`
- `packages/shared/src/formatters/` → `packages/shared/tests/formatters/`
- `packages/shared/src/permissions/` → `packages/shared/tests/permissions/`
- **Mobile** — `apps/mobile/tests/` and co-located `apps/mobile/src/**/*.test.{ts,tsx}`. Runs under Jest with the `jest-expo` preset (not Vitest). Run via `pnpm --filter mobile test` or root alias `pnpm test:mobile`.

**Config:**
- `apps/web/vitest.config.ts` — jsdom environment, `@/` → `apps/web/src/`, `@shared-test` → `packages/shared/tests/`, v8 coverage on `src/lib/` and `src/app/actions/`
- `packages/shared/vitest.config.ts` — node environment, no app aliases; coverage on `src/`

**Commands (from the workspace root):**
```bash
pnpm test               # run unit tests in every workspace (pnpm -r test)
pnpm test:web           # apps/web only
pnpm test:shared        # @expense/shared only
pnpm --filter web test:watch     # watch mode in apps/web
pnpm --filter web test:coverage  # web coverage report
```

**Mocking strategy:** The Supabase mock factory at `packages/shared/tests/test-helpers/mock-supabase.ts` uses a Proxy-based builder that intercepts chained query methods and resolves to configurable `{ data, error }` responses. No `vi.mock` needed — evaluators accept `supabase` as a parameter. Apps/web unit tests that need it import via the `@shared-test/test-helpers/mock-supabase` alias (configured in `apps/web/vitest.config.ts`).

### Integration Tests (Vitest + real Supabase)

Integration tests verify that multiple modules work together correctly — the "seams" between units. They are the critical middle layer: faster than E2E but with real infrastructure (database, auth, storage).

**What they should cover:**

| Area | What to test | Key boundary |
|------|-------------|--------------|
| **Server Actions → Policy Engine** | Submitting a claim triggers policy evaluation and returns violations | Action → engine → evaluators → DB |
| **Server Actions → Database** | CRUD operations persist correctly, RLS enforces row-level access | Action → Supabase client → PostgreSQL |
| **CSV Export** | `/api/export/csv` returns correct headers, rows, and formatting for real data | API Route → query → CSV generation |
| **Receipt Upload** | Upload stores blob, returns URL; proxy serves the blob back | API Route → Vercel Blob → proxy |
| **Auth Flows** | Login sets session, role check gates actions, logout clears tokens | Auth action → Supabase Auth → middleware |
| **Audit Trail** | Every claim state change (submit, approve, reject) creates an audit log entry | Action → RPC (atomic) → audit_logs table |
| **Rate Limiting** | Rapid submissions hit the rate limit; window resets correctly | Action → RPC → rate_limits table |

**Where they will live:** `tests/integration/` (when implemented)

**Approach — Test Database:**

Integration tests run against a **dedicated Supabase test project** or a local Supabase instance (`supabase start`). Never run integration tests against production.

```bash
# Option 1: Local Supabase (recommended for CI)
supabase start                    # spins up local PostgreSQL + Auth + Storage
supabase db reset                 # applies all migrations fresh

# Option 2: Remote test project
# Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.test
```

**Setup/teardown pattern:**

```ts
// tests/integration/helpers/setup.ts
import { createClient } from '@supabase/supabase-js'

// Use service role for setup — bypasses RLS
const admin = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function seedTestData() {
  // Create test department, category, users
  const { data: dept } = await admin.from('departments').insert({ name: 'Test Dept' }).select().single()
  const { data: cat } = await admin.from('categories').insert({ name: 'Test Category' }).select().single()
  // ... create test users via admin.auth.admin.createUser()
  return { dept, cat /* ... */ }
}

export async function cleanupTestData() {
  // Delete in reverse dependency order
  await admin.from('audit_logs').delete().neq('id', '')
  await admin.from('expense_claims').delete().neq('id', '')
  await admin.from('policy_rules').delete().neq('id', '')
  // ... etc
}
```

**Example — Server Action integration test:**

```ts
// tests/integration/actions/claims.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { seedTestData, cleanupTestData } from '../helpers/setup'

describe('submitClaim (integration)', () => {
  let testData: Awaited<ReturnType<typeof seedTestData>>

  beforeAll(async () => {
    testData = await seedTestData()
  })

  afterAll(async () => {
    await cleanupTestData()
  })

  it('creates a claim and triggers policy evaluation', async () => {
    // 1. Call the Server Action with a valid claim
    // 2. Verify the claim exists in the database with status PENDING
    // 3. Verify an audit log entry was created
  })

  it('rejects a claim that violates policy rules', async () => {
    // 1. Create a policy rule (e.g., RECEIPT_REQUIRED)
    // 2. Submit a claim without a receipt
    // 3. Verify the response contains a policy violation
    // 4. Verify no claim was created in the database
  })

  it('enforces RLS — employee cannot see other employees claims', async () => {
    // 1. Create a claim as employee A
    // 2. Query claims as employee B
    // 3. Verify employee B sees 0 results
  })
})
```

**Example — API Route integration test:**

```ts
// tests/integration/api/csv-export.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { seedTestData, cleanupTestData } from '../helpers/setup'

describe('GET /api/export/csv (integration)', () => {
  let testData: Awaited<ReturnType<typeof seedTestData>>

  beforeAll(async () => {
    testData = await seedTestData()
    // Insert some approved claims for export
  })

  afterAll(async () => {
    await cleanupTestData()
  })

  it('returns CSV with correct headers and claim data', async () => {
    const response = await fetch(`${process.env.BASE_URL}/api/export/csv`, {
      headers: { Cookie: testData.financeCookie },
    })
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/csv')

    const csv = await response.text()
    expect(csv).toContain('Employee Name')
    expect(csv).toContain('Amount (HKD)')
  })

  it('returns 403 for non-finance users', async () => {
    const response = await fetch(`${process.env.BASE_URL}/api/export/csv`, {
      headers: { Cookie: testData.employeeCookie },
    })
    expect(response.status).toBe(403)
  })
})
```

**Commands (planned):**
```bash
npm run test:integration          # run integration tests
npm run test:integration:watch    # watch mode
```

**Config (planned):** Add to `vitest.config.ts` or create a separate `vitest.integration.config.ts` with:
- `include: ['tests/integration/**/*.test.ts']`
- `environment: 'node'` (not jsdom — no browser DOM needed)
- `testTimeout: 30000` (DB operations are slower)
- `setupFiles: ['tests/integration/helpers/setup.ts']`

### E2E Tests (Playwright)

**What they cover:**
- Authentication flows (login, password change, logout, password reset, role guards)
- Employee claim lifecycle (draft → submit → policy violation → resubmit → cancel)
- Manager approval/rejection workflows including bulk approve
- Finance approved-claims view and CSV export
- Admin user management, policy rules, categories, departments, audit log

**Where they live:** `tests/e2e/*.spec.ts` (5 spec files, ~65 tests total).

**Config:** `playwright.config.ts` — Chromium only, serial workers (avoids DB races).

**Setup/teardown:** `global-setup.ts` creates 4 test users (`test-admin`, `test-manager`, `test-employee`, `test-finance` at `@expense-test.local`). `global-teardown.ts` cleans up in FK order (`expense_claims → audit_logs → rate_limits → users → auth`).

**⚠️ Current health:** the seed currently writes the legacy single-role JWT shape (`app_metadata: { role }`) and the spec selectors target the pre-redesign UI. Both need updating before the suite passes against the live app. Open work:
- Switch the seed to populate `user_roles` and let the trigger / `syncUserAuthMetadata` set `app_metadata.permissions`.
- Re-record selectors on the redesigned UI.
- Add a multi-role spec exercising a user with both `claim_submitter` and `claim_approver`.

**Commands:**
```bash
npm run test:e2e          # headless run (auto-starts dev server per playwright.config.ts)
npm run test:e2e:ui       # interactive UI mode
npm run test:e2e:report   # view HTML report from last run
```

**Prerequisites:** A `.env.local` with valid Supabase credentials. If running against a deployed environment, set `PLAYWRIGHT_BASE_URL`.

### Load Tests (JMeter)

**What they cover:**

| Plan | VUs | Ramp / Duration | Purpose |
|------|-----|----------------|---------|
| `01-baseline.jmx` | 1 | single pass / ~1 min | Smoke: full employee claim lifecycle |
| `02-normal-load.jmx` | 35 | 60 s / 10 min | Typical workday mixed read/write across roles |
| `03-spike.jmx` | 50 → 200 | 30 s / 3 min | Sudden surge — validates connection pooling |
| `04-soak.jmx` | 35 | 120 s / 60 min | Catches memory leaks and row-locking under sustained load |
| `05-upload-stress.jmx` | 10 | 20 s / 5 min | Receipt upload concurrency to Vercel Blob |
| `06-csv-export-stress.jmx` | 5 | 10 s / 5 min | Finance `/api/export/csv` concurrency |
| `07-rate-limit-verify.jmx` | 1 | n/a / ~1 min | Asserts 429 responses on rate-limit breach |

Thresholds (`tests/load/jmeter/thresholds.json`): global p95 ≤ 2s, p99 ≤ 5s, error rate ≤ 1%; export ≤ 10s p95; upload ≤ 5s p95.

**Auth model:** JMeter cannot easily drive cookie-authed sessions. The `/api/load-test/*` family of endpoints in `src/app/api/load-test/` mirrors the production claim/approval/upload/export surface but accepts Bearer tokens. These endpoints return `404` unless `LOAD_TEST_MODE=true` is set in the target environment. **Never enable this in production.**

The mirror surface covers: `claims/`, `claims/[id]/`, `approvals/`, `approvals/[id]/approve/`, `approvals/[id]/reject/`, `approvals/bulk-approve/`, `upload/`, `export/csv/`.

**Seed:** `tests/load/scripts/seed-load-test-users.ts` creates 58 users (50 emp / 5 mgr / 2 finance / 1 admin), 5 departments, 5 categories, 3 policy rules, and 500 pre-seeded claims. JMeter reads CSVs from `tests/load/jmeter/data/`. `tests/load/scripts/teardown-load-test-users.ts` cleans up afterwards.

**Running a plan:** use `tests/load/scripts/run-jmeter.sh <plan>` to launch with the correct env, then `tests/load/scripts/check-thresholds.ts` to compare the run's `statistics.json` against the matching `thresholds-*.json` (default = `thresholds.json`).

**Known issues (2026-04-30):** baseline (1 thread) passes; normal-load (50 threads) collapses with ~47% global error rate. Three root causes are documented in `tests/load/REMEDIATION-PLAN.md`:
- RC-1: Supabase free-tier connection pool exhaustion under concurrent submit_claim policy evaluation.
- RC-2: `auth.getUser()` is a remote network call to Supabase Auth; it gets rate-limited under load and produces cascading 401s.
- RC-3: TOCTOU race on `Approve Single Claim` (the manager CSV `shareMode.thread` setup keeps every thread on the same row).

See [`LOADTEST.md`](../LOADTEST.md) for the full setup instructions and `tests/load/HANDOVER.md` for the latest run notes.

---

## Integration vs E2E — When to Use Which

| Question | Integration | E2E |
|----------|-------------|-----|
| Does it test **backend logic** (actions, queries, RLS)? | Yes | Indirectly |
| Does it test **UI behavior** (clicks, navigation, forms)? | No | Yes |
| Does it need a **running server**? | No (imports directly) | Yes |
| Does it need a **real database**? | Yes | Yes |
| How fast? | ~30s | ~3min |
| Best for catching... | Data bugs, auth gaps, policy logic | UX regressions, routing, form flows |

**Rule of thumb:** If the bug can exist without a browser, write an integration test. If it only shows up when a user clicks through the UI, write an E2E test.

---

## Development Workflow

### Launching a New Feature

```
1. Write failing test     ← test-driven-development skill triggers
2. Write minimal code     ← implement just enough to pass
3. Watch test pass
4. Refactor if needed
5. Run full unit suite    ← npm test
6. Run integration tests  ← npm run test:integration (if touching actions/DB)
7. Run E2E if UI changed  ← npm run test:e2e
8. Code review            ← code-reviewer skill triggers
9. Open PR
```

### Fixing a Bug

```
1. Investigate root cause  ← systematic-debugging skill triggers
2. Write failing test      ← reproduces the bug (unit or integration)
3. Fix the code
4. Watch test pass
5. Run full test suite
```

### Touching Security-Sensitive Code

When editing `src/middleware.ts`, `src/app/actions/auth.ts`, Server Actions with user input, or API routes:

```
1. security-best-practices skill triggers automatically
2. Review the security report (SSRF, injection, auth bypass, secrets, CORS)
3. Address any findings before proceeding
```

### Editing Frontend Code

When editing files under `src/app/`, `src/components/`, or `src/styles/`:

```
1. ui-review skill triggers BEFORE the edit (baseline check)
2. Make changes
3. ui-review skill triggers AFTER the edit (regression check)
4. Verify brand consistency (#571A64 purple, spacing tokens, button variants)
```

---

## Claude Code Skills for the SDLC

These skills trigger automatically based on what you're doing. They enforce quality gates without manual intervention.

### Development Phase

| Skill | Trigger | What it does |
|-------|---------|-------------|
| **test-driven-development** | Before implementing any feature or bug fix | Enforces RED-GREEN-REFACTOR. No production code without a failing test first. |
| **frontend-design** | Building a new page or component from scratch | Produces polished, non-generic UI. Use for greenfield work. |
| **ui-review** | Before AND after editing `src/app/`, `src/components/`, `src/styles/` | Checks design-system consistency — colors, spacing, buttons, forms, loading states. |
| **security-best-practices** | Touching middleware, auth actions, Server Actions with user data, API routes | Next.js + TypeScript security review — SSRF, injection, auth bypass, exposed secrets. |

### Testing & Debugging Phase

| Skill | Trigger | What it does |
|-------|---------|-------------|
| **systematic-debugging** | Any bug, test failure, or unexpected behavior | Four-phase root-cause analysis. No fixes until root cause is identified. |
| **playwright-cli** | Debugging a failing E2E test or generating selectors | Runs a headed browser session with screenshots, traces, and selector suggestions. |

### Review & Documentation Phase

| Skill | Trigger | What it does |
|-------|---------|-------------|
| **code-reviewer** | Reviewing a file/feature or before opening a PR | TypeScript/JS code analysis — type safety, anti-patterns, security scan, checklist. |
| **doc-coauthoring** | Writing architecture decisions, specs, or structured docs | Three-stage workflow: context gathering → refinement → reader testing. |

### Agents

| Agent | When to use | What it does |
|-------|------------|-------------|
| **unit-test-writer** | After writing new code that needs test coverage | Writes comprehensive Vitest unit tests with edge cases, mocking strategies, and property-based patterns. |
| **bug-fixer** | When a bug is identified and needs diagnosis + resolution | Root cause analysis → fix design → implementation → verification. |

---

## When to Run Tests

| Event | Unit tests | Integration tests | E2E tests |
|-------|-----------|-------------------|-----------|
| After writing/changing a function | Yes | If it touches DB/actions | No |
| After changing a UI component | Yes (if logic changed) | No | Yes |
| After changing a DB migration | No | Yes | Yes |
| Before committing | Yes | Optional | Optional |
| Before opening a PR | Yes | Yes | Yes |
| After merging to main | Yes (CI) | Yes (CI) | Yes (CI) |
| After deploying to staging | No | No | Yes |

### Quick Reference

```bash
# Unit tests — fast, run often
npm test

# Unit tests — watch mode during development
npm run test:watch

# Unit tests — check coverage
npm run test:coverage

# Integration tests — before PR (planned)
npm run test:integration

# E2E tests — before PR
npm run test:e2e

# E2E tests — interactive debugging
npm run test:e2e:ui

# E2E test report — review failures
npm run test:e2e:report

# Type check — catch type errors
npx tsc --noEmit

# Lint
npm run lint

# Full pre-PR check
npm run lint && npx tsc --noEmit && npm test && npm run test:e2e
```

---

## CI Pipeline

| Workflow | File | Triggers | Steps |
|---|---|---|---|
| **Main CI** | `.github/workflows/ci.yml` | Every PR + push to `main` | parallel: lint, web type-check, web unit tests, shared type-check, shared unit tests → build (gated on all five) |
| **Load tests** | `.github/workflows/load-test.yml` | Manual dispatch / scheduled | Seeds load-test data → runs selected JMeter plan → uploads HTML report → fails if thresholds breached |

E2E tests are not yet wired into CI because the suite is mid-resync (Phase 5b). Once the seed and selectors are updated, an `e2e` job should run after `build` against a Vercel preview URL.

---

## What Needs Unit Tests vs What Doesn't

### Needs Unit Tests

| Folder | Contents | Why |
|--------|----------|-----|
| `apps/web/src/lib/utils/` | Pure utility functions (csv, password, rate-limit, audit) | Pure logic, no external dependencies — ideal for unit tests |
| `apps/web/src/app/actions/` | Server Actions (claims, auth, users, policy-rules, categories, departments) | Business logic + data flow; requires mocking Supabase |
| `packages/shared/src/policy-engine/` | Policy evaluation engine + evaluators + format-violations | Core business logic (rule matching, violation detection) |
| `packages/shared/src/schemas/` | Zod validation schemas (claim, category, department, user, policy-rule) | Validation rules with edge cases that must be verified |
| `packages/shared/src/formatters/` | HKD, date, ISO-date formatting | Pure logic; shared with the future mobile app |
| `packages/shared/src/permissions/` | `getPermissionsFromUser`, `hasPermission`, permission constants | Pure JWT readers; shared with the future mobile app |

### UI Only — No Unit Tests (covered by E2E)

| Folder | Contents | Why skip |
|--------|----------|----------|
| `src/components/ui/` | shadcn/ui primitives (Button, Card, Dialog, Select, etc.) | Third-party library components, no custom logic |
| `src/components/claims/` | Claims manager, claim form, approvals manager, claim detail dialog, team manager | UI rendering + state — tested via Playwright E2E |
| `src/components/admin/` | User form, category form, department form, policy-rule form, audit log table, stats cards | UI rendering — tested via Playwright E2E |
| `src/components/finance/` | Claims table, export filters | UI rendering — tested via Playwright E2E |
| `src/components/layout/` | Sidebar | Layout/navigation — tested via Playwright E2E |
| `src/components/dashboard/` | Dashboard components | UI rendering — tested via Playwright E2E |
| `src/app/(auth)/` | Login, reset-password, set-password pages | Page-level UI — tested via Playwright E2E |
| `src/app/(dashboard)/` | All dashboard pages (admin, claims, approvals, finance, team) | Page-level UI — tested via Playwright E2E |

### No Unit Tests — Other Reasons

| Folder | Contents | Why skip |
|--------|----------|----------|
| `apps/web/src/lib/supabase/` | Supabase client setup (server, admin, middleware) | Configuration/wiring, no testable logic |
| `packages/shared/src/types/` | Generated Supabase TypeScript types | Types only, no runtime code |
| `packages/shared/src/permissions/constants.ts` | Permission union constants | Static data, nothing to test directly — exercised through the permission tests |
| `apps/web/src/app/api/` | API routes (upload, receipts proxy, CSV export, auth callback, health) | Integration-level — requires real HTTP/Blob/DB; tested via E2E |
| `apps/web/src/middleware.ts` | Auth + RBAC middleware | Requires Next.js request context; tested via E2E |

---

## Adding New Tests

### Adding a unit test

1. Pick the right workspace:
   - Shared / cross-platform code (policy engine, schemas, formatters, permissions) → `packages/shared/tests/...`
   - Web-only code (utils/, auth/, components/, app/actions/) → `apps/web/tests/unit/...`
2. Create `<module>.test.ts` mirroring the source path (e.g., `apps/web/src/lib/utils/foo.ts` → `apps/web/tests/unit/utils/foo.test.ts`, `packages/shared/src/schemas/foo.ts` → `packages/shared/tests/schemas/foo.test.ts`)
3. Import source modules:
   - From `apps/web/tests/unit/...`, use the `@/` alias for web sources (e.g., `import { foo } from '@/lib/utils/foo'`) and the `@expense/shared/...` package alias for shared sources.
   - From `packages/shared/tests/...`, use a relative path to the shared source (e.g., `import { foo } from '../../src/schemas/foo'`).
4. For Supabase-dependent code, use `createMockSupabase()` from `packages/shared/tests/test-helpers/mock-supabase` (web tests import via a relative path; shared tests import via a relative path one directory up).
5. For date-dependent code, use `vi.useFakeTimers()` + `vi.setSystemTime()`
6. Run with `pnpm test` (both workspaces), `pnpm test:web`, or `pnpm test:shared`

### Adding an integration test

1. Create a test file in `tests/integration/` mirroring the action or API route path
2. Use `seedTestData()` / `cleanupTestData()` in `beforeAll` / `afterAll`
3. Import Server Actions directly — no need for HTTP requests unless testing API routes
4. Always clean up created data to avoid polluting the test database
5. Run with `npm run test:integration`

### Adding an E2E test

1. Create or edit a spec file in `tests/e2e/`
2. Use the auth helper at `tests/e2e/helpers/auth.ts` for login
3. Follow the numbered naming convention (`06-feature.spec.ts`)
4. Run with `npm run test:e2e` or debug interactively with `npm run test:e2e:ui`

### Adding a Zod schema test

Schemas live in `packages/shared/src/schemas/`; tests live in `packages/shared/tests/schemas/`. Test via `.safeParse()`:

```ts
const result = MySchema.safeParse(input)
expect(result.success).toBe(true)  // or false for invalid input
```
