import { PAGE_SIZE } from '@/lib/constants';
import { getWibTimeString, getWibTodayString } from '@/lib/time';
import type { AuthenticatedAdmin } from '@/server/auth/guards';
import { AppError, mapRpcError } from '@/server/http/errors';
import { getSupabaseAdmin } from '@/server/supabase/admin';
import type { BcOrderRow } from '@/types/database';

function sanitizeFilterTerm(raw: string): string {
  return raw.trim().slice(0, 100).replace(/[,()*%\\]/g, '');
}

function isPastDueWib(row: BcOrderRow, today: string, nowTime: string): boolean {
  if (row.status !== 'ACC' && row.status !== 'Reschedule') return false;
  if (!row.tanggal_final || !row.jam_final) return false;
  if (row.tanggal_final < today) return true;
  if (row.tanggal_final === today && row.jam_final < nowTime) return true;
  return false;
}

export async function listAdminBroadcast(params: {
  tab?: 'review' | 'antrean' | 'riwayat' | 'all';
  q?: string;
  status?: string;
  urgent?: string;
  jenisBc?: string;
  page?: number;
}) {
  const supabase = getSupabaseAdmin();
  const page = Math.max(1, Number(params.page) || 1);
  const offset = (page - 1) * PAGE_SIZE;
  const searchTerm = params.q ? sanitizeFilterTerm(params.q) : null;
  const today = getWibTodayString();
  const nowTime = getWibTimeString();

  const [listRes, totalRes, reviewRes, antreanRes, rejectedRes, todayQueueRes] = await Promise.all([
    supabase.rpc('rpc_list_admin_broadcast', {
      p_tab: params.tab ?? 'all',
      p_q: searchTerm || null,
      p_status: params.status && params.status !== 'Semua' ? params.status : null,
      p_urgent: params.urgent && params.urgent !== 'Semua' ? params.urgent : null,
      p_jenis_bc: params.jenisBc && params.jenisBc !== 'Semua' ? params.jenisBc : null,
      p_wib_today: today,
      p_wib_now: nowTime,
      p_limit: PAGE_SIZE,
      p_offset: offset,
    }),
    supabase.from('bc_orders').select('*', { count: 'exact', head: true }),
    supabase.from('bc_orders').select('*', { count: 'exact', head: true }).eq('status', 'Review'),
    supabase
      .from('bc_orders')
      .select('*', { count: 'exact', head: true })
      .in('status', ['ACC', 'Reschedule']),
    supabase
      .from('bc_orders')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'Rejected'),
    supabase
      .from('bc_orders')
      .select('id_bc, nama_pengirim, nim, nama_event, jenis_bc, jam_final, status, urgent')
      .eq('tanggal_final', today)
      .in('status', ['ACC', 'Reschedule'])
      .order('jam_final', { ascending: true })
      .order('created_at', { ascending: true }),
  ]);

  if (listRes.error) throw listRes.error;
  if (totalRes.error) throw totalRes.error;
  if (reviewRes.error) throw reviewRes.error;
  if (antreanRes.error) throw antreanRes.error;
  if (rejectedRes.error) throw rejectedRes.error;
  if (todayQueueRes.error) throw todayQueueRes.error;

  const todayQueue = (
    (todayQueueRes.data ?? []) as Array<{
      id_bc: string;
      nama_pengirim: string;
      nim: string;
      nama_event: string;
      jenis_bc: string;
      jam_final: string;
      status: string;
      urgent: boolean;
    }>
  ).map((row) => ({
    id_bc: row.id_bc,
    nama_pengirim: row.nama_pengirim,
    nim: row.nim,
    nama_event: row.nama_event,
    jenis_bc: row.jenis_bc,
    jam_final: row.jam_final,
    status: row.status,
    urgent: Boolean(row.urgent),
  }));

  const stats = {
    total: totalRes.count ?? 0,
    review: reviewRes.count ?? 0,
    antrean: antreanRes.count ?? 0,
    today: todayQueue.length,
    rejected: rejectedRes.count ?? 0,
  };

  const rows = (listRes.data ?? []) as Array<
    BcOrderRow & { is_past_due?: boolean; total_count?: number }
  >;
  const totalItems = rows.length > 0 ? Number(rows[0].total_count ?? rows.length) : 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

  const items = rows.map((row) => ({
    id_bc: row.id_bc,
    created_at: row.created_at,
    nama_pengirim: row.nama_pengirim,
    nim: row.nim,
    nama_event: row.nama_event,
    jenis_bc: row.jenis_bc,
    tanggal_request: row.tanggal_request,
    jam_request: row.jam_request,
    urgent: Boolean(row.urgent),
    poster_url: row.poster_url,
    isi_bc: row.isi_bc,
    status: row.status,
    tanggal_final: row.tanggal_final,
    jam_final: row.jam_final,
    catatan_admin: row.catatan_admin,
    pesan_ke_pengaju: row.pesan_ke_pengaju,
    published_at: row.published_at,
    updated_by: row.updated_by,
    updated_at: row.updated_at,
    version: row.version,
    isPastDue: Boolean(row.is_past_due),
  }));

  return {
    stats,
    wibToday: today,
    wibNowTime: nowTime,
    todayQueue,
    items,
    pagination: {
      page,
      pageSize: PAGE_SIZE,
      totalItems,
      totalPages,
    },
  };
}

export async function getAdminBroadcastDetail(idBc: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('bc_orders')
    .select('*')
    .eq('id_bc', idBc)
    .maybeSingle<BcOrderRow>();

  if (error) throw error;
  if (!data) {
    throw new AppError('NOT_FOUND', 404, 'Order broadcast tidak ditemukan.');
  }

  return {
    ...data,
    isPastDue: isPastDueWib(data, getWibTodayString(), getWibTimeString()),
  };
}

export async function decideAdminBroadcast(
  admin: AuthenticatedAdmin,
  idBc: string,
  input: {
    version: number;
    action: 'ACC' | 'Reschedule' | 'Rejected';
    tanggalFinal?: string | null;
    jamFinal?: string | null;
    pesanKePengaju?: string | null;
    catatanAdmin?: string | null;
  }
) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('rpc_decide_bc_order', {
    p_id: idBc,
    p_actor_id: admin.id,
    p_actor_email: admin.email,
    p_version: input.version,
    p_action: input.action,
    p_tanggal_final: input.tanggalFinal ?? null,
    p_jam_final: input.jamFinal ?? null,
    p_pesan_ke_pengaju: input.pesanKePengaju ?? null,
    p_catatan_admin: input.catatanAdmin ?? null,
  });

  if (error) {
    throw mapRpcError(error);
  }

  return data as BcOrderRow;
}
