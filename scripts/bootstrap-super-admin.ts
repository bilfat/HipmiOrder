import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

function loadEnvLocalIfPresent() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvLocalIfPresent();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim();
  const secretKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || process.env.SUPABASE_SECRET_KEY?.trim();
  const email = process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_SUPER_ADMIN_PASSWORD;
  const nama = process.env.BOOTSTRAP_SUPER_ADMIN_NAME?.trim() || 'Super Admin ARTHAKARSA';

  if (!url || !secretKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY/SUPABASE_SECRET_KEY.');
  }
  if (!email || !password || password.length < 12) {
    throw new Error(
      'Set BOOTSTRAP_SUPER_ADMIN_EMAIL and BOOTSTRAP_SUPER_ADMIN_PASSWORD (min 12 chars).'
    );
  }

  const supabase = createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listErr) throw listErr;

  let authUser = listData.users.find((u) => u.email?.toLowerCase() === email);
  if (!authUser) {
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (createErr) throw createErr;
    authUser = created.user;
    console.log(`Created auth user for ${email}`);
  } else {
    const { error: updateErr } = await supabase.auth.admin.updateUserById(authUser.id, {
      password,
      email_confirm: true,
    });
    if (updateErr) throw updateErr;
    console.log(`Updated password for existing auth user ${email}`);
  }

  const { data: existingProfile } = await supabase
    .from('users')
    .select('id')
    .eq('auth_user_id', authUser.id)
    .maybeSingle();

  if (!existingProfile) {
    const { error: insertErr } = await supabase.from('users').insert({
      auth_user_id: authUser.id,
      email,
      nama,
      role: 'SUPER_ADMIN',
      active: true,
    });
    if (insertErr) throw insertErr;
    console.log(`Created SUPER_ADMIN profile row for ${email}`);
  } else {
    const { error: updProfileErr } = await supabase
      .from('users')
      .update({ email, nama, role: 'SUPER_ADMIN', active: true })
      .eq('id', existingProfile.id);
    if (updProfileErr) throw updProfileErr;
    console.log(`Synced SUPER_ADMIN profile row for ${email}`);
  }
}

main().catch((err) => {
  console.error('Bootstrap failed:', err);
  process.exit(1);
});
