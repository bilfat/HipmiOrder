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
  const offset = (page - 1) * PAGE_SIZE;
  const searchTerm = params.q ? sanitizeFilterTerm(params.q) : null;
  const wibToday = getWibTodayString();

  const [listRes, totalRes, pendingRes, progressRes, selesaiRes, overdueRes] =
    await Promise.all([
      supabase.rpc('rpc_list_admin_mekraf', {
        p_q: searchTerm || null,
        p_status: params.status && params.status !== 'Semua' ? params.status : null,
        p_kompartemen_id:
          params.kompartemenId && params.kompartemenId !== 'Semua'
            ? params.kompartemenId
            : null,
        p_wib_today: wibToday,
        p_limit: PAGE_SIZE,
        p_offset: offset,
      }),
      supabase.from('design_orders').select('*', { count: 'exact', head: true }),
      supabase
        .from('design_orders')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'Pending'),
      supabase
        .from('design_orders')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'On Progress'),
      supabase
        .from('design_orders')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'Selesai'),
      supabase
        .from('design_orders')
        .select('*', { count: 'exact', head: true })
        .neq('status', 'Selesai')
        .lt('deadline', wibToday),
    ]);

  if (listRes.error) throw listRes.error;
  if (totalRes.error) throw totalRes.error;
  if (pendingRes.error) throw pendingRes.error;
  if (progressRes.error) throw progressRes.error;
  if (selesaiRes.error) throw selesaiRes.error;
  if (overdueRes.error) throw overdueRes.error;

  const stats = {
    total: totalRes.count ?? 0,
    pending: pendingRes.count ?? 0,
    onProgress: progressRes.count ?? 0,
    selesai: selesaiRes.count ?? 0,
    overdue: overdueRes.count ?? 0,
  };

  const rows = (listRes.data ?? []) as Array<
    DesignOrderRow & { is_overdue?: boolean; total_count?: number }
  >;
  const totalItems = rows.length > 0 ? Number(rows[0].total_count ?? rows.length) : 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

  const items = rows.map((row) => ({
    id_design: row.id_design,
    created_at: row.created_at,
    nama: row.nama,
    nim: row.nim,
    kompartemen_id: row.kompartemen_id,
    kompartemen: row.kompartemen,
    nama_event: row.nama_event,
    referensi_url: row.referensi_url,
    deskripsi: row.deskripsi,
    deadline: row.deadline,
    status: row.status,
    hasil_design_url: row.hasil_design_url,
    catatan_admin: row.catatan_admin,
    updated_by: row.updated_by,
    updated_at: row.updated_at,
    version: row.version,
    isOverdue: Boolean(row.is_overdue),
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
