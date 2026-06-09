import { createClient } from '@supabase/supabase-js'

export const TEST_USERS = {
  admin: {
    email: 'test-admin@expense-test.local',
    password: 'TestAdmin123!',
    name: 'Test Admin',
    role: 'ADMIN' as const,
    department_id: '00000000-0000-0000-0000-000000000004',
  },
  manager: {
    email: 'test-manager@expense-test.local',
    password: 'TestManager123!',
    name: 'Test Manager',
    role: 'MANAGER' as const,
    department_id: '00000000-0000-0000-0000-000000000001',
  },
  employee: {
    email: 'test-employee@expense-test.local',
    password: 'TestEmployee123!',
    name: 'Test Employee',
    role: 'EMPLOYEE' as const,
    department_id: '00000000-0000-0000-0000-000000000001',
  },
  finance: {
    email: 'test-finance@expense-test.local',
    password: 'TestFinance123!',
    name: 'Test Finance',
    role: 'FINANCE' as const,
    department_id: '00000000-0000-0000-0000-000000000003',
  },
}

async function globalSetup() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local'
    )
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  console.log('\n[global-setup] Creating test users…')

  for (const [key, user] of Object.entries(TEST_USERS)) {
    // Always clean up orphaned rows first (handles case where auth user was
    // deleted by a previous teardown but the DB row was left behind due to FK deps)
    const { data: orphanRow } = await admin.from('users').select('id').eq('email', user.email).maybeSingle()
    if (orphanRow) {
      console.log(`  [${key}] Cleaning up orphaned DB row ${orphanRow.id}`)
      const depDeletes = await Promise.all([
        admin.from('expense_claims').delete().eq('claimant_id', orphanRow.id),
        admin.from('expense_claims').delete().eq('approving_manager_id', orphanRow.id),
        admin.from('audit_logs').delete().eq('user_id', orphanRow.id),
        admin.from('rate_limits').delete().eq('user_id', orphanRow.id),
      ])
      depDeletes.forEach((r, i) => { if (r.error) console.error(`  [${key}] dep-delete[${i}] FAILED: ${r.error.message}`) })

      const { error: userDelErr } = await admin.from('users').delete().eq('id', orphanRow.id)
      if (userDelErr) console.error(`  [${key}] users.delete FAILED: ${userDelErr.message}`)
    }

    // Delete existing auth user if any (idempotent setup)
    const { data: existing } = await admin.auth.admin.listUsers()
    const existingUser = existing?.users?.find((u) => u.email === user.email)
    if (existingUser) {
      await admin.auth.admin.deleteUser(existingUser.id)
      console.log(`  [${key}] Cleaned up existing user`)
    }

    // Create auth user (email confirmed, no password change required)
    const { data: created, error: authErr } = await admin.auth.admin.createUser({
      email: user.email,
      password: user.password,
      app_metadata: { role: user.role, requiresPasswordChange: false },
      email_confirm: true,
    })

    if (authErr || !created?.user) {
      throw new Error(`Failed to create auth user [${key}]: ${authErr?.message}`)
    }

    // Insert users table row
    const { error: dbErr } = await admin.from('users').insert({
      supabase_auth_id: created.user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      department_id: user.department_id,
      is_active: true,
    })

    if (dbErr) {
      await admin.auth.admin.deleteUser(created.user.id)
      throw new Error(`Failed to insert users row [${key}]: ${dbErr.message}`)
    }

    console.log(`  [${key}] Created ${user.email}`)
  }

  // Seed a pre-approved claim so finance tests can verify the export flow
  // without depending on the employee→manager approval sequence completing first.
  const { data: employeeRow } = await admin
    .from('users')
    .select('id')
    .eq('email', TEST_USERS.employee.email)
    .single()

  const { data: managerRow } = await admin
    .from('users')
    .select('id')
    .eq('email', TEST_USERS.manager.email)
    .single()

  const travelCategoryId = '00000000-0000-0000-0001-000000000001'

  if (employeeRow && managerRow) {
    const { error: claimErr } = await admin.from('expense_claims').insert({
      claimant_id: employeeRow.id,
      approving_manager_id: managerRow.id,
      category_id: travelCategoryId,
      amount: 500,
      currency: 'HKD',
      expense_date: '2026-03-01',
      description: 'Playwright seed claim — approved',
      status: 'APPROVED',
      approved_at: new Date().toISOString(),
      receipt_url: 'https://example.com/seed-receipt.pdf',
      receipt_filename: 'seed-receipt.pdf',
      receipt_hash: 'a'.repeat(64),
      receipt_mime_type: 'application/pdf',
      submitted_at: new Date().toISOString(),
    })
    if (claimErr) {
      console.warn(`  [seed] Could not insert seed claim: ${claimErr.message}`)
    } else {
      console.log('  [seed] Inserted pre-approved claim for finance tests')
    }
  }

  console.log('[global-setup] Done.\n')
}

export default globalSetup
