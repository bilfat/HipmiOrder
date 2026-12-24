import { createClient } from '@supabase/supabase-js';
import type { AdminRole } from '@/lib/constants';
import { getSupabaseAdmin } from '@/server/supabase/admin';

const MEDKOM_FIELD_ID = '21000000-0000-4000-8000-000000000002';
const MEDKOM_FIELD_CODE = 'B-02';
const MEDKRAF_COMPARTMENT_ID = '22000000-0000-4000-8000-000000000003';
const MEDKRAF_COMPARTMENT_CODE = 'K-03';
const MEDKOM_COMPARTMENT_ID = '22000000-0000-4000-8000-000000000004';
const MEDKOM_COMPARTMENT_CODE = 'K-04';

const TOP_MANAGEMENT_ROLES = new Set(['ketum', 'waketum', 'sekjen', 'sekum', 'bendum']);

interface RefUnit {
  id?: string | null;
  code?: string | null;
  name?: string | null;
}

export interface HipmiAssignmentRow {
  base_role: string;
  field_id?: string | null;
  compartment_id?: string | null;
  status?: string | null;
  fields?: RefUnit | RefUnit[] | null;
  compartments?: RefUnit | RefUnit[] | null;
}

function unwrapRef(unit: RefUnit | RefUnit[] | null | undefined): RefUnit | null {
  if (!unit) return null;
  return Array.isArray(unit) ? (unit[0] ?? null) : unit;
}

function getHipmiCentralConfig() {
  const url = process.env.HIPMI_CENTRAL_SUPABASE_URL?.trim();
  const anonKey =
    process.env.HIPMI_CENTRAL_SUPABASE_ANON_KEY?.trim() ||
    process.env.HIPMI_CENTRAL_SUPABASE_PUBLISHABLE_KEY?.trim();
  const secretKey =
    process.env.HIPMI_CENTRAL_SUPABASE_SECRET_KEY?.trim() ||
    process.env.HIPMI_CENTRAL_SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !anonKey || !secretKey) {
    return null;
  }

  return { url, anonKey, secretKey };
}

export function isHipmiCentralConfigured(): boolean {
  return getHipmiCentralConfig() !== null;
}

/**
 * Maps active HIPMI Central cabinet assignments to ARTHAKARSA AdminRole.
 * Priority: SUPER_ADMIN > ADMIN_MEKRAF > ADMIN_BC.
 */
export function mapHipmiCentralRole(assignments: HipmiAssignmentRow[]): AdminRole | null {
  const activeAssignments = assignments.filter(
    (a) => !a.status || a.status === 'active'
  );

  for (const row of activeAssignments) {
    if (TOP_MANAGEMENT_ROLES.has(row.base_role)) {
      return 'SUPER_ADMIN';
    }
    const field = unwrapRef(row.fields);
    if (
      row.base_role === 'kabid' &&
      (row.field_id === MEDKOM_FIELD_ID || field?.code === MEDKOM_FIELD_CODE)
    ) {
      return 'SUPER_ADMIN';
    }
  }

  for (const row of activeAssignments) {
    if (row.base_role !== 'kakom' && row.base_role !== 'staff') continue;
    const comp = unwrapRef(row.compartments);
    if (
      row.compartment_id === MEDKRAF_COMPARTMENT_ID ||
      comp?.code === MEDKRAF_COMPARTMENT_CODE
    ) {
      return 'ADMIN_MEKRAF';
    }
  }

  for (const row of activeAssignments) {
    if (row.base_role !== 'kakom' && row.base_role !== 'staff') continue;
    const comp = unwrapRef(row.compartments);
    if (
      row.compartment_id === MEDKOM_COMPARTMENT_ID ||
      comp?.code === MEDKOM_COMPARTMENT_CODE
    ) {
      return 'ADMIN_BC';
    }
  }

  return null;
}

export type HipmiCentralAuthResult =
  | { status: 'not_configured' }
  | { status: 'invalid_credentials' }
  | { status: 'denied'; message: string }
  | {
      status: 'ok';
      user: {
        email: string;
        nama: string;
        role: AdminRole;
      };
    };

export async function authenticateViaHipmiCentral(
  email: string,
  password: string
): Promise<HipmiCentralAuthResult> {
  const config = getHipmiCentralConfig();
  if (!config) {
    return { status: 'not_configured' };
  }

  const authClient = createClient(config.url, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: signInData, error: signInError } = await authClient.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError || !signInData.user) {
    return { status: 'invalid_credentials' };
  }

  if (!signInData.user.email_confirmed_at) {
    return {
      status: 'denied',
      message: 'Email akun HIPMI Central Anda belum terverifikasi.',
    };
  }

  const adminClient = createClient(config.url, config.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: profile, error: profileErr } = await adminClient
    .from('profiles')
    .select('id, email, name, account_status')
    .eq('id', signInData.user.id)
    .maybeSingle<{
      id: string;
      email: string | null;
      name: string | null;
      account_status: string;
    }>();

  if (profileErr || !profile || profile.account_status !== 'active') {
    return {
      status: 'denied',
      message: 'Akun HIPMI Central Anda tidak aktif atau sedang ditangguhkan.',
    };
  }

  const { data: assignments, error: assignErr } = await adminClient
    .from('cabinet_assignments')
    .select(
      'base_role, field_id, compartment_id, status, fields:field_id(id, code, name), compartments:compartment_id(id, code, name)'
    )
    .eq('user_id', profile.id)
    .eq('status', 'active');

  if (assignErr) {
    throw assignErr;
  }

  const mappedRole = mapHipmiCentralRole((assignments ?? []) as HipmiAssignmentRow[]);
  if (!mappedRole) {
    return {
      status: 'denied',
      message:
        'Role HIPMI Central Anda tidak memiliki izin admin untuk ARTHAKARSA Order System.',
    };
  }

  return {
    status: 'ok',
    user: {
      email: (profile.email || email).toLowerCase(),
      nama: profile.name?.trim() || email,
      role: mappedRole,
    },
  };
}

/**
 * Ensures the verified HIPMI Central admin exists in local Supabase Auth & `users`
 * with matching password, display name, and mapped role so standard local session
 * cookies and RLS guards work seamlessly.
 */
export async function syncHipmiCentralAdminToLocal(params: {
  email: string;
  password: string;
  nama: string;
  role: AdminRole;
}): Promise<void> {
  const localAdmin = getSupabaseAdmin();
  const normalizedEmail = params.email.trim().toLowerCase();

  const { data: existingProfile } = await localAdmin
    .from('users')
    .select('id, auth_user_id')
    .eq('email', normalizedEmail)
    .maybeSingle<{ id: string; auth_user_id: string }>();

  let authUserId = existingProfile?.auth_user_id;

  if (authUserId) {
    const { error: updateAuthErr } = await localAdmin.auth.admin.updateUserById(authUserId, {
      password: params.password,
      email_confirm: true,
      user_metadata: { nama: params.nama },
    });
    if (updateAuthErr) throw updateAuthErr;
  } else {
    const { data: createdAuth, error: createAuthErr } = await localAdmin.auth.admin.createUser({
      email: normalizedEmail,
      password: params.password,
      email_confirm: true,
      user_metadata: { nama: params.nama },
    });

    if (createAuthErr) {
      // If auth user already exists without a `users` row, find and update it.
      const { data: listed, error: listErr } = await localAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      if (listErr) throw createAuthErr;
      const found = listed.users.find((u) => u.email?.toLowerCase() === normalizedEmail);
      if (!found) throw createAuthErr;

      const { error: syncErr } = await localAdmin.auth.admin.updateUserById(found.id, {
        password: params.password,
        email_confirm: true,
        user_metadata: { nama: params.nama },
      });
      if (syncErr) throw syncErr;
      authUserId = found.id;
    } else {
      authUserId = createdAuth.user.id;
    }
  }

  if (existingProfile) {
    const { error: updateUserErr } = await localAdmin
      .from('users')
      .update({
        nama: params.nama,
        role: params.role,
        active: true,
      })
      .eq('id', existingProfile.id);
    if (updateUserErr) throw updateUserErr;
  } else {
    const { error: insertUserErr } = await localAdmin.from('users').insert({
      auth_user_id: authUserId,
      email: normalizedEmail,
      nama: params.nama,
      role: params.role,
      active: true,
    });
    if (insertUserErr) throw insertUserErr;
  }
}
