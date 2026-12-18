import { BC_CATEGORIES, BC_SLOT_LABELS, BC_TIME_SLOTS, PAGE_SIZE } from '@/lib/constants';
import { getWibTimeString, getWibTodayString } from '@/lib/time';
import { jsonError, jsonOk } from '@/server/http/errors';
import { getSupabaseAdmin } from '@/server/supabase/admin';

export async function getPublicMeta() {
  const supabase = getSupabaseAdmin();
  const wibToday = getWibTodayString();
  const wibNowTime = getWibTimeString();

  const [{ data: kompartemen, error: kompErr }, { data: occupied, error: occErr }] =
    await Promise.all([
      supabase
        .from('master_kompartemen')
        .select('id, nama_kompartemen')
        .eq('active', true)
        .order('nama_kompartemen', { ascending: true }),
      supabase
        .from('bc_orders')
        .select('tanggal_final, jam_final')
        .in('status', ['ACC', 'Reschedule', 'Published'])
        .gte('tanggal_final', wibToday),
    ]);

  if (kompErr) throw kompErr;
  if (occErr) throw occErr;

  return {
    kompartemen: kompartemen ?? [],
    bcCategories: BC_CATEGORIES,
    bcTimeSlots: BC_TIME_SLOTS.map((slot) => ({
      value: slot,
      label: BC_SLOT_LABELS[slot],
    })),
    occupiedSlots: (occupied ?? [])
      .filter((row) => row.tanggal_final && row.jam_final)
      .map((row) => ({ tanggal: row.tanggal_final as string, jam: row.jam_final as string })),
    wibToday,
    wibNowTime,
    pageSize: PAGE_SIZE,
  };
}

export async function GET() {
  try {
    const meta = await getPublicMeta();
    return jsonOk(meta);
  } catch (error) {
    return jsonError(error);
  }
}
