/**
 * Dev helper: print who the digest would be sent to (active USER_MANAGE holders
 * with an email), mirroring resolveDigestRecipients() but with a direct
 * supabase-js client so it runs standalone.
 *
 * Usage (from apps/web):
 *   node --env-file=.env.local scripts/check-recipients.mjs
 */
import { createClient } from '@supabase/supabase-js'

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } },
)

const { data: manageRoles, error: e1 } = await admin
  .from('role_permissions').select('role_id').eq('permission', 'USER_MANAGE')
if (e1) { console.error('role_permissions error:', e1.message); process.exit(1) }
const roleIds = (manageRoles ?? []).map((r) => r.role_id)
console.log('roles granting USER_MANAGE:', roleIds)
if (roleIds.length === 0) { console.log('→ no role grants USER_MANAGE; digest would skip'); process.exit(0) }

const { data: userRoles, error: e2 } = await admin
  .from('user_roles').select('user_id').in('role_id', roleIds)
if (e2) { console.error('user_roles error:', e2.message); process.exit(1) }
const userIds = [...new Set((userRoles ?? []).map((r) => r.user_id))]
console.log('users holding it:', userIds.length)
if (userIds.length === 0) { console.log('→ no users hold USER_MANAGE; digest would skip'); process.exit(0) }

const { data: users, error: e3 } = await admin
  .from('users').select('id, name, email, is_active').in('id', userIds)
if (e3) { console.error('users error:', e3.message); process.exit(1) }

console.log('\nadmins:')
for (const u of users ?? []) {
  console.log(`  ${u.is_active ? '✓active' : '✗inactive'}  ${u.email || '(no email)'}  — ${u.name}`)
}
const recipients = (users ?? []).filter((u) => u.is_active && u.email)
console.log(`\n→ digest would send to ${recipients.length} recipient(s):`, recipients.map((u) => u.email))
