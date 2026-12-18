import { PAGE_SIZE } from '@/lib/constants';
import { getWibTodayString } from '@/lib/time';
import type { AuthenticatedAdmin } from '@/server/auth/guards';
import { AppError, mapRpcError } from '@/server/http/errors';
import { getSupabaseAdmin } from '@/server/supabase/admin';
import type { DesignOrderRow } from '@/types/database';

function sanitizeFilterTerm(raw: string): string {
  return raw.trim().slice(0, 100).replace(/[,()*%\\]/g, '');
}

export async function listAdminMekraf(params: {
  q?: string;
  status?: string;
  kompartemenId?: string;
  page?: number;
}) {
  const supabase = getSupabaseAdmin();
  const page = Math.max(1, Number(params.page) || 1);
  const searchTerm = params.q ? sanitizeFilterTerm(params.q) : '';
  const wibToday = getWibTodayString();

  let query = supabase
    .from('design_orders')
    .select(
      'id_design, created_at, nama, nim, kompartemen_id, kompartemen, nama_event, referensi_url, deskripsi, deadline, status, hasil_design_url, catatan_admin, updated_by, updated_at, version'
    );

  if (params.status && params.status !== 'Semua') {
    query = query.eq('status', params.status);
  }
  if (params.kompartemenId && params.kompartemenId !== 'Semua') {
    query = query.eq('kompartemen_id', params.kompartemenId);
  }
  if (searchTerm) {
    query = query.or(
      [
        `id_design.ilike.%${searchTerm}%`,
        `nama.ilike.%${searchTerm}%`,
        `nim.ilike.%${searchTerm}%`,
        `nama_event.ilike.%${searchTerm}%`,
        `kompartemen.ilike.%${searchTerm}%`,
      ].join(',')
    );
  }

  const [{ data: rows, error: listErr }, { data: allRows, error: statErr }] = await Promise.all([
    query,
    supabase.from('design_orders').select('status, deadline'),
  ]);

  if (listErr) throw listErr;
  if (statErr) throw statErr;

  const stats = {
    total: 0,
    pending: 0,
    onProgress: 0,
    selesai: 0,
    overdue: 0,
  };

  for (const row of allRows ?? []) {
    stats.total += 1;
    if (row.status === 'Pending') stats.pending += 1;
    else if (row.status === 'On Progress') stats.onProgress += 1;
    else if (row.status === 'Selesai') stats.selesai += 1;

    if (row.status !== 'Selesai' && row.deadline < wibToday) {
      stats.overdue += 1;
    }
  }

  const sorted = [...((rows ?? []) as DesignOrderRow[])].sort((a, b) => {
    const aDone = a.status === 'Selesai' ? 1 : 0;
    const bDone = b.status === 'Selesai' ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    if (aDone === 0) {
      const deadlineDiff = a.deadline.localeCompare(b.deadline);
      if (deadlineDiff !== 0) return deadlineDiff;
    }
    return b.updated_at.localeCompare(a.updated_at);
  });

  const totalItems = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const offset = (page - 1) * PAGE_SIZE;

  const items = sorted.slice(offset, offset + PAGE_SIZE).map((row) => ({
    ...row,
    isOverdue: row.status !== 'Selesai' && row.deadline < wibToday,
  }));

  return {
    stats,
    wibToday,
    items,
    pagination: {
      page,
      pageSize: PAGE_SIZE,
      totalItems,
      totalPages,
    },
  };
}

export async function getAdminMekrafDetail(idDesign: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('design_orders')
    .select('*')
    .eq('id_design', idDesign)
    .maybeSingle<DesignOrderRow>();

  if (error) throw error;
  if (!data) {
    throw new AppError('NOT_FOUND', 404, 'Order desain tidak ditemukan.');
  }

  return {
    ...data,
    isOverdue: data.status !== 'Selesai' && data.deadline < getWibTodayString(),
  };
}

export async function updateAdminMekraf(
  admin: AuthenticatedAdmin,
  idDesign: string,
  input: {
    version: number;
    status: string;
    hasilDesignUrl?: string | null;
    catatanAdmin?: string | null;
  }
) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('rpc_update_design_order', {
    p_id: idDesign,
    p_actor_id: admin.id,
    p_actor_email: admin.email,
    p_version: input.version,
    p_status: input.status,
    p_hasil_url: input.hasilDesignUrl ?? null,
    p_catatan_admin: input.catatanAdmin ?? null,
  });

  if (error) {
    throw mapRpcError(error);
  }

  return data as DesignOrderRow;
}
