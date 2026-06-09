import { createClient } from '@supabase/supabase-js'
import { TEST_USERS } from './global-setup'

async function globalTeardown() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) return

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  console.log('\n[global-teardown] Removing test users…')

  const { data: allUsers } = await admin.auth.admin.listUsers()
  const testEmails = new Set(Object.values(TEST_USERS).map((u) => u.email))

  for (const authUser of allUsers?.users ?? []) {
    if (!testEmails.has(authUser.email ?? '')) continue

    // Delete expense_claims created by this user's users-table row
    const { data: userRow } = await admin
      .from('users')
      .select('id')
      .eq('supabase_auth_id', authUser.id)
      .single()

    if (userRow) {
      await admin.from('expense_claims').delete().eq('claimant_id', userRow.id)
      await admin.from('expense_claims').delete().eq('approving_manager_id', userRow.id)
      await admin.from('audit_logs').delete().eq('user_id', userRow.id)
      await admin.from('rate_limits').delete().eq('user_id', userRow.id)
      await admin.from('users').delete().eq('id', userRow.id)
    }

    await admin.auth.admin.deleteUser(authUser.id)
    console.log(`  Deleted ${authUser.email}`)
  }

  // Clean up test entities created by 05-admin.spec.ts
  console.log('[global-teardown] Removing test categories, departments, policy rules…')

  const { data: testPolicies } = await admin
    .from('policy_rules')
    .select('id, name')
    .like('name', 'TestPolicy-%')
  for (const rule of testPolicies ?? []) {
    await admin.from('policy_rules').delete().eq('id', rule.id)
    console.log(`  Deleted policy rule: ${rule.name}`)
  }

  const { data: testCategories } = await admin
    .from('categories')
    .select('id, name')
    .like('name', 'TestCat-%')
  for (const cat of testCategories ?? []) {
    // Delete claims referencing this category first
    await admin.from('expense_claims').delete().eq('category_id', cat.id)
    await admin.from('policy_rules').delete().eq('category_id', cat.id)
    await admin.from('categories').delete().eq('id', cat.id)
    console.log(`  Deleted category: ${cat.name}`)
  }

  const { data: testDepts } = await admin
    .from('departments')
    .select('id, name')
    .like('name', 'TestDept-%')
  for (const dept of testDepts ?? []) {
    // Delete users and policy rules referencing this department first
    await admin.from('policy_rules').delete().eq('department_id', dept.id)
    await admin.from('users').delete().eq('department_id', dept.id)
    await admin.from('departments').delete().eq('id', dept.id)
    console.log(`  Deleted department: ${dept.name}`)
  }

  // Clean up users created by the "can create a new user" admin test
  const { data: testCreatedUsers } = await admin
    .from('users')
    .select('id, email, supabase_auth_id')
    .like('email', 'testcreate-%@expense-test.local')
  for (const user of testCreatedUsers ?? []) {
    await admin.from('expense_claims').delete().eq('claimant_id', user.id)
    await admin.from('audit_logs').delete().eq('user_id', user.id)
    await admin.from('rate_limits').delete().eq('user_id', user.id)
    await admin.from('users').delete().eq('id', user.id)
    if (user.supabase_auth_id) {
      await admin.auth.admin.deleteUser(user.supabase_auth_id)
    }
    console.log(`  Deleted admin-created user: ${user.email}`)
  }

  console.log('[global-teardown] Done.\n')
}

export default globalTeardown
