import { PAGE_SIZE } from '@/lib/constants';
import { generateOrderId, maskPersonName } from '@/lib/formatters';
import { AppError } from '@/server/http/errors';
import { getSupabaseAdmin } from '@/server/supabase/admin';
import type { CreateMekrafInput } from '@/server/validation/mekraf';

export interface PublicMekrafItem {
  id_design: string;
  nama: string;
  nama_event: string;
  kompartemen: string;
  deadline: string;
  status: string;
  hasil_design_url: string | null;
  created_at: string;
}

export interface MekrafLookupItem {
  id_design: string;
  nama_event: string;
  created_at: string;
  deadline: string;
  status: string;
  hasil_design_url: string | null;
}

function sanitizeFilterTerm(raw: string): string {
  return raw.trim().slice(0, 100).replace(/[,()*%\\]/g, '');
}

export async function listPublicMekraf(params: {
  q?: string;
  status?: string;
  page?: number;
}) {
  const supabase = getSupabaseAdmin();
  const page = Math.max(1, Number(params.page) || 1);
  const offset = (page - 1) * PAGE_SIZE;
  const searchTerm = params.q ? sanitizeFilterTerm(params.q) : '';
  const statusFilter = params.status && params.status !== 'Semua' ? params.status : undefined;

  let listQuery = supabase
    .from('design_orders')
    .select(
      'id_design, nama, nama_event, kompartemen, deadline, status, hasil_design_url, created_at',
      {
        count: 'exact',
      }
    )
    .order('created_at', { ascending: false });

  if (statusFilter) {
    listQuery = listQuery.eq('status', statusFilter);
  }

  if (searchTerm) {
    const filters = [
      `id_design.ilike.%${searchTerm}%`,
      `nama.ilike.%${searchTerm}%`,
      `nama_event.ilike.%${searchTerm}%`,
    ];
    if (/^\d{5,25}$/.test(searchTerm)) {
      filters.push(`nim.eq.${searchTerm}`);
    }
    listQuery = listQuery.or(filters.join(','));
  }

  const [listRes, totalRes, pendingRes, progressRes, selesaiRes] = await Promise.all([
    listQuery.range(offset, offset + PAGE_SIZE - 1),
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
  ]);

  if (listRes.error) throw listRes.error;
  if (totalRes.error) throw totalRes.error;
  if (pendingRes.error) throw pendingRes.error;
  if (progressRes.error) throw progressRes.error;
  if (selesaiRes.error) throw selesaiRes.error;

  const rows = listRes.data;
  const count = listRes.count;

  const stats = {
    total: totalRes.count ?? 0,
    pending: pendingRes.count ?? 0,
    onProgress: progressRes.count ?? 0,
    selesai: selesaiRes.count ?? 0,
  };

  const totalItems = count ?? (rows?.length ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

  const items: PublicMekrafItem[] = (rows ?? []).map((row) => ({
    id_design: row.id_design,
    nama: maskPersonName(row.nama),
    nama_event: row.nama_event,
    kompartemen: row.kompartemen,
    deadline: row.deadline,
    status: row.status,
    hasil_design_url: row.status === 'Selesai' ? row.hasil_design_url ?? null : null,
    created_at: row.created_at,
  }));

  return {
    stats,
    items,
    pagination: {
      page,
      pageSize: PAGE_SIZE,
      totalItems,
      totalPages,
    },
  };
}

export async function createPublicMekraf(input: CreateMekrafInput) {
  const supabase = getSupabaseAdmin();

  const { data: kompartemen, error: kompErr } = await supabase
    .from('master_kompartemen')
    .select('id, nama_kompartemen, active')
    .eq('id', input.kompartemenId)
    .maybeSingle();

  if (kompErr) throw kompErr;
  if (!kompartemen || !kompartemen.active) {
    throw new AppError(
      'INVALID_COMPARTMENT',
      400,
      'Kompartemen tidak ditemukan atau sedang nonaktif.',
      { kompartemenId: 'Pilih kompartemen aktif yang tersedia.' }
    );
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const idDesign = generateOrderId('DSG');
    const { error: insertErr } = await supabase.from('design_orders').insert({
      id_design: idDesign,
      nama: input.nama,
      nim: input.nim,
      kompartemen_id: kompartemen.id,
      kompartemen: kompartemen.nama_kompartemen,
      nama_event: input.namaEvent,
      referensi_url: input.referensiUrl ?? null,
      deskripsi: input.deskripsi,
      deadline: input.deadline,
      status: 'Pending',
    });

    if (!insertErr) {
      return { id: idDesign, status: 'Pending' as const };
    }

    if (insertErr.code !== '23505') {
      throw insertErr;
    }
  }

  throw new AppError('ID_GENERATION_FAILED', 500, 'Gagal membuat ID pengajuan. Coba lagi.');
}

export async function lookupMekrafByNim(nim: string): Promise<MekrafLookupItem[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('design_orders')
    .select('id_design, nama_event, created_at, deadline, status, hasil_design_url')
    .eq('nim', nim)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id_design: row.id_design,
    nama_event: row.nama_event,
    created_at: row.created_at,
    deadline: row.deadline,
    status: row.status,
    hasil_design_url: row.status === 'Selesai' ? row.hasil_design_url ?? null : null,
  }));
}
