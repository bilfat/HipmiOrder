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
  const searchTerm = params.q ? sanitizeFilterTerm(params.q) : '';
  const today = getWibTodayString();
  const nowTime = getWibTimeString();

  let query = supabase.from('bc_orders').select('*');

  if (params.tab === 'review') {
    query = query.eq('status', 'Review');
  } else if (params.tab === 'antrean') {
    query = query.in('status', ['ACC', 'Reschedule']);
  } else if (params.tab === 'riwayat') {
    query = query.in('status', ['Published', 'Rejected']);
  }

  if (params.status && params.status !== 'Semua') {
    query = query.eq('status', params.status);
  }
  if (params.urgent === 'true') {
    query = query.eq('urgent', true);
  } else if (params.urgent === 'false') {
    query = query.eq('urgent', false);
  }
  if (params.jenisBc && params.jenisBc !== 'Semua') {
    query = query.eq('jenis_bc', params.jenisBc);
  }
  if (searchTerm) {
    query = query.or(
      [
        `id_bc.ilike.%${searchTerm}%`,
        `nama_pengirim.ilike.%${searchTerm}%`,
        `nim.ilike.%${searchTerm}%`,
        `nama_event.ilike.%${searchTerm}%`,
      ].join(',')
    );
  }

  const [{ data: rows, error: listErr }, { data: allStatuses, error: statErr }] =
    await Promise.all([query, supabase.from('bc_orders').select('status')]);

  if (listErr) throw listErr;
  if (statErr) throw statErr;

  const stats = {
    total: 0,
    review: 0,
    antrean: 0,
    published: 0,
  };

  for (const row of allStatuses ?? []) {
    stats.total += 1;
    if (row.status === 'Review') stats.review += 1;
    else if (row.status === 'ACC' || row.status === 'Reschedule') stats.antrean += 1;
    else if (row.status === 'Published') stats.published += 1;
  }

  const sorted = [...((rows ?? []) as BcOrderRow[])].sort((a, b) => {
    if (params.tab === 'antrean') {
      const aSched = `${a.tanggal_final ?? '9999-99-99'} ${a.jam_final ?? '99:99'}`;
      const bSched = `${b.tanggal_final ?? '9999-99-99'} ${b.jam_final ?? '99:99'}`;
      const diff = aSched.localeCompare(bSched);
      if (diff !== 0) return diff;
      return a.created_at.localeCompare(b.created_at);
    }
    if (params.tab === 'review') {
      const aReq = `${a.tanggal_request} ${a.jam_request}`;
      const bReq = `${b.tanggal_request} ${b.jam_request}`;
      const diff = aReq.localeCompare(bReq);
      if (diff !== 0) return diff;
      return a.created_at.localeCompare(b.created_at);
    }
    return b.updated_at.localeCompare(a.updated_at);
  });

  const totalItems = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const offset = (page - 1) * PAGE_SIZE;

  const items = sorted.slice(offset, offset + PAGE_SIZE).map((row) => ({
    ...row,
    isPastDue: isPastDueWib(row, today, nowTime),
  }));

  return {
    stats,
    wibToday: today,
    wibNowTime: nowTime,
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
    action: 'ACC' | 'Reschedule' | 'Rejected' | 'Published';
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
