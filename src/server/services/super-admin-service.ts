import type { AuthenticatedAdmin } from '@/server/auth/guards';
import { AppError } from '@/server/http/errors';
import { getSupabaseAdmin } from '@/server/supabase/admin';
import type { KompartemenRow } from '@/types/database';

export async function getSuperAdminOverview() {
  const supabase = getSupabaseAdmin();

  const [totalMekrafRes, pendingDesignRes, totalBcRes, reviewBcRes] = await Promise.all([
    supabase.from('design_orders').select('*', { count: 'exact', head: true }),
    supabase
      .from('design_orders')
      .select('*', { count: 'exact', head: true })
      .in('status', ['Pending', 'On Progress']),
    supabase.from('bc_orders').select('*', { count: 'exact', head: true }),
    supabase
      .from('bc_orders')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'Review'),
  ]);

  if (totalMekrafRes.error) throw totalMekrafRes.error;
  if (pendingDesignRes.error) throw pendingDesignRes.error;
  if (totalBcRes.error) throw totalBcRes.error;
  if (reviewBcRes.error) throw reviewBcRes.error;

  return {
    totalMekraf: totalMekrafRes.count ?? 0,
    totalBc: totalBcRes.count ?? 0,
    pendingDesign: pendingDesignRes.count ?? 0,
    reviewBc: reviewBcRes.count ?? 0,
  };
}

export async function listKompartemen() {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('master_kompartemen')
    .select('*')
    .order('nama_kompartemen', { ascending: true });

  if (error) throw error;
  return (data ?? []) as KompartemenRow[];
}

export async function createKompartemen(
  _actor: AuthenticatedAdmin,
  input: { namaKompartemen: string; active: boolean }
) {
  const supabase = getSupabaseAdmin();
  const cleanName = input.namaKompartemen.trim();

  const { data, error } = await supabase
    .from('master_kompartemen')
    .insert({
      nama_kompartemen: cleanName,
      active: input.active,
    })
    .select('*')
    .single<KompartemenRow>();

  if (error) {
    if (error.code === '23505') {
      throw new AppError('DUPLICATE_COMPARTMENT', 409, 'Nama kompartemen sudah ada.');
    }
    throw error;
  }

  return data;
}

export async function updateKompartemen(
  _actor: AuthenticatedAdmin,
  id: string,
  input: { namaKompartemen?: string; active?: boolean }
) {
  const supabase = getSupabaseAdmin();
  const { data: existing, error: findErr } = await supabase
    .from('master_kompartemen')
    .select('*')
    .eq('id', id)
    .maybeSingle<KompartemenRow>();

  if (findErr) throw findErr;
  if (!existing) {
    throw new AppError('NOT_FOUND', 404, 'Kompartemen tidak ditemukan.');
  }

  const nextName = input.namaKompartemen ? input.namaKompartemen.trim() : existing.nama_kompartemen;
  const nextActive = input.active !== undefined ? input.active : existing.active;

  const { data: updated, error: updErr } = await supabase
    .from('master_kompartemen')
    .update({
      nama_kompartemen: nextName,
      active: nextActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*')
    .single<KompartemenRow>();

  if (updErr) {
    if (updErr.code === '23505') {
      throw new AppError('DUPLICATE_COMPARTMENT', 409, 'Nama kompartemen sudah digunakan.');
    }
    throw updErr;
  }

  return updated;
}
