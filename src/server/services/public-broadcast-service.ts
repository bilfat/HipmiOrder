import { PAGE_SIZE } from '@/lib/constants';
import { generateOrderId, maskPersonName } from '@/lib/formatters';
import { getWibTodayString } from '@/lib/time';
import { AppError } from '@/server/http/errors';
import { getSupabaseAdmin } from '@/server/supabase/admin';
import type { CreateBroadcastInput } from '@/server/validation/broadcast';

export interface BroadcastSortableRow {
  id_bc: string;
  nama_pengirim: string;
  nama_event: string;
  jenis_bc: string;
  tanggal_request: string;
  jam_request: string;
  urgent: boolean;
  status: string;
  tanggal_final: string | null;
  jam_final: string | null;
  pesan_ke_pengaju?: string | null;
  created_at: string;
}

export interface PublicBroadcastItem {
  id_bc: string;
  namaPengirim: string;
  nama_event: string;
  jenis_bc: string;
  tanggal_request: string;
  jam_request: string;
  urgent: boolean;
  status: string;
  tanggal_final: string | null;
  jam_final: string | null;
  pesan_ke_pengaju: string | null;
  created_at: string;
}

export interface BroadcastLookupItem {
  id_bc: string;
  nama_event: string;
  jenis_bc: string;
  urgent: boolean;
  tanggal_request: string;
  jam_request: string;
  status: string;
  tanggal_final: string | null;
  jam_final: string | null;
  pesan_ke_pengaju: string | null;
  published_at: string | null;
  created_at: string;
}

function sanitizeFilterTerm(raw: string): string {
  return raw.trim().slice(0, 100).replace(/[,()*%\\]/g, '');
}

function groupRank(status: string): number {
  if (status === 'ACC' || status === 'Reschedule') return 0;
  if (status === 'Review') return 1;
  return 2;
}

export function sortBroadcastPublicRows<T extends BroadcastSortableRow>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const rankDiff = groupRank(a.status) - groupRank(b.status);
    if (rankDiff !== 0) return rankDiff;

    if (groupRank(a.status) === 0) {
      const aSchedule = `${a.tanggal_final ?? '9999-99-99'} ${a.jam_final ?? '99:99'}`;
      const bSchedule = `${b.tanggal_final ?? '9999-99-99'} ${b.jam_final ?? '99:99'}`;
      const schedDiff = aSchedule.localeCompare(bSchedule);
      if (schedDiff !== 0) return schedDiff;
    }

    return b.created_at.localeCompare(a.created_at);
  });
}

export async function listPublicBroadcast(params: {
  q?: string;
  status?: string;
  page?: number;
}) {
  const supabase = getSupabaseAdmin();
  const page = Math.max(1, Number(params.page) || 1);
  const offset = (page - 1) * PAGE_SIZE;
  const searchTerm = params.q ? sanitizeFilterTerm(params.q) : null;
  const statusFilter = params.status && params.status !== 'Semua' ? params.status : null;
  const wibToday = getWibTodayString();
  const activeDayFilter = `tanggal_final.gte.${wibToday},and(tanggal_final.is.null,tanggal_request.gte.${wibToday})`;

  const [listRes, totalRes, reviewRes, antreanRes, rejectedRes, todayQueueRes] = await Promise.all([
    supabase.rpc('rpc_list_public_broadcast', {
      p_q: searchTerm || null,
      p_status: statusFilter,
      p_limit: PAGE_SIZE,
      p_offset: offset,
      p_wib_today: wibToday,
    }),
    supabase.from('bc_orders').select('*', { count: 'exact', head: true }).or(activeDayFilter),
    supabase
      .from('bc_orders')
      .select('*', { count: 'exact', head: true })
      .or(activeDayFilter)
      .eq('status', 'Review'),
    supabase
      .from('bc_orders')
      .select('*', { count: 'exact', head: true })
      .or(activeDayFilter)
      .in('status', ['ACC', 'Reschedule']),
    supabase
      .from('bc_orders')
      .select('*', { count: 'exact', head: true })
      .or(activeDayFilter)
      .eq('status', 'Rejected'),
    supabase
      .from('bc_orders')
      .select('id_bc, nama_pengirim, nama_event, jenis_bc, jam_final, status, urgent')
      .eq('tanggal_final', wibToday)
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
      nama_event: string;
      jenis_bc: string;
      jam_final: string;
      status: string;
      urgent: boolean;
    }>
  ).map((row) => ({
    id_bc: row.id_bc,
    namaPengirim: maskPersonName(row.nama_pengirim),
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

  const rows = (listRes.data ?? []) as Array<BroadcastSortableRow & { total_count?: number }>;
  const totalItems = rows.length > 0 ? Number(rows[0].total_count ?? rows.length) : 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

  const items: PublicBroadcastItem[] = rows.map((row) => ({
    id_bc: row.id_bc,
    namaPengirim: maskPersonName(row.nama_pengirim),
    nama_event: row.nama_event,
    jenis_bc: row.jenis_bc,
    tanggal_request: row.tanggal_request,
    jam_request: row.jam_request,
    urgent: Boolean(row.urgent),
    status: row.status,
    tanggal_final: row.tanggal_final,
    jam_final: row.jam_final,
    pesan_ke_pengaju: row.pesan_ke_pengaju ?? null,
    created_at: row.created_at,
  }));

  return {
    stats,
    wibToday,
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

export async function createPublicBroadcast(input: CreateBroadcastInput) {
  const supabase = getSupabaseAdmin();

  for (let attempt = 0; attempt < 3; attempt++) {
    const idBc = generateOrderId('BC');
    const { error: insertErr } = await supabase.from('bc_orders').insert({
      id_bc: idBc,
      nama_pengirim: input.namaPengirim,
      nim: input.nim,
      nama_event: input.namaEvent,
      jenis_bc: input.jenisBc,
      tanggal_request: input.tanggalRequest,
      jam_request: input.jamRequest,
      urgent: input.urgent,
      poster_url: input.posterUrl ?? null,
      isi_bc: input.isiBc,
      status: 'Review',
    });

    if (!insertErr) {
      return { id: idBc, status: 'Review' as const };
    }

    if (insertErr.code !== '23505') {
      throw insertErr;
    }
  }

  throw new AppError('ID_GENERATION_FAILED', 500, 'Gagal membuat ID pengajuan. Coba lagi.');
}

export async function lookupBroadcastByNim(nim: string): Promise<BroadcastLookupItem[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('bc_orders')
    .select(
      'id_bc, nama_event, jenis_bc, urgent, tanggal_request, jam_request, status, tanggal_final, jam_final, pesan_ke_pengaju, published_at, created_at'
    )
    .eq('nim', nim)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id_bc: row.id_bc,
    nama_event: row.nama_event,
    jenis_bc: row.jenis_bc,
    urgent: Boolean(row.urgent),
    tanggal_request: row.tanggal_request,
    jam_request: row.jam_request,
    status: row.status,
    tanggal_final: row.tanggal_final,
    jam_final: row.jam_final,
    pesan_ke_pengaju: row.pesan_ke_pengaju ?? null,
    published_at: row.published_at ?? null,
    created_at: row.created_at,
  }));
}
