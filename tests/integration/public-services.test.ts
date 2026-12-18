import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockFrom = vi.fn();
const mockRpc = vi.fn();

vi.mock('@/server/supabase/admin', () => ({
  getSupabaseAdmin: vi.fn(() => ({
    from: mockFrom,
    rpc: mockRpc,
  })),
}));

import {
  listPublicMekraf,
  lookupMekrafByNim,
  createPublicMekraf,
} from '@/server/services/public-mekraf-service';
import {
  listPublicBroadcast,
  lookupBroadcastByNim,
  sortBroadcastPublicRows,
} from '@/server/services/public-broadcast-service';
import { POST as postMekraf } from '@/app/api/public/mekraf/route';

function makeQueryChain<T>(result: { data: T; count?: number | null; error: null | { message: string } }) {
  const chain: Record<string, unknown> = {
    select: () => chain,
    eq: () => chain,
    in: () => chain,
    or: () => chain,
    gte: () => chain,
    order: () => chain,
    range: () => Promise.resolve(result),
    maybeSingle: () => Promise.resolve(result),
    single: () => Promise.resolve(result),
    insert: () => chain,
    upsert: () => Promise.resolve({ error: null }),
    then: (resolve: (val: unknown) => void) => Promise.resolve(result).then(resolve),
  };
  return chain;
}

describe('public services & routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRpc.mockResolvedValue({
      data: [{ allowed: true, remaining: 10, reset_at: new Date().toISOString() }],
      error: null,
    });
  });

  it('listPublicMekraf masks names and strips private fields', async () => {
    const rawRows = [
      {
        id_design: 'DSG-AAA11111',
        nama: 'Dewi Anggraini',
        nim: '00123456',
        kompartemen: 'Medkraf',
        nama_event: 'Open Recruitment',
        deadline: '2026-12-24',
        status: 'Pending',
        created_at: '2026-12-18T05:00:00Z',
        deskripsi: 'SECRET BRIEF',
        referensi_url: 'https://private.example.com/ref',
        catatan_admin: 'INTERNAL NOTE',
      },
    ];

    mockFrom.mockImplementation((table: string) => {
      if (table === 'design_orders') {
        return makeQueryChain({ data: rawRows, count: 1, error: null });
      }
      return makeQueryChain({ data: [], error: null });
    });

    const result = await listPublicMekraf({ page: 1 });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].nama).toBe('Dewi A.');
    expect(result.items[0].hasil_design_url).toBeNull();
    expect(result.items[0]).not.toHaveProperty('nim');
    expect(result.items[0]).not.toHaveProperty('deskripsi');
    expect(result.items[0]).not.toHaveProperty('referensi_url');
    expect(result.items[0]).not.toHaveProperty('catatan_admin');
  });

  it('createPublicMekraf rejects inactive kompartemen and deduplicates idempotency keys', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'master_kompartemen') {
        return makeQueryChain({ data: null, error: null });
      }
      return makeQueryChain({ data: null, error: null });
    });

    await expect(
      createPublicMekraf({
        nama: 'Dewi Anggraini',
        nim: '00123456',
        kompartemenId: '550e8400-e29b-41d4-a716-446655440000',
        namaEvent: 'Seminar',
        deadline: '2099-12-25',
        referensiUrl: null,
        deskripsi: 'Deskripsi lengkap desain seminar.',
      })
    ).rejects.toMatchObject({ status: 400 });

    // Idempotency hit on POST /api/public/mekraf returns cached 201 without creating another order
    mockFrom.mockImplementation((table: string) => {
      if (table === 'idempotency_keys') {
        return {
          insert: async () => ({ error: { code: '23505', message: 'duplicate' } }),
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  response_status: 201,
                  response_body: {
                    success: true,
                    data: { id: 'DSG-CACHED01', status: 'Pending' },
                  },
                },
                error: null,
              }),
            }),
          }),
        };
      }
      return makeQueryChain({ data: null, error: null });
    });

    const req = new NextRequest('http://localhost/api/public/mekraf', {
      method: 'POST',
      headers: { 'Idempotency-Key': 'dup-key-1' },
      body: JSON.stringify({
        nama: 'Dewi Anggraini',
        nim: '00123456',
        kompartemenId: '550e8400-e29b-41d4-a716-446655440000',
        namaEvent: 'Seminar',
        deadline: '2099-12-25',
        deskripsi: 'Deskripsi lengkap desain seminar.',
      }),
    });
    const res = await postMekraf(req);
    const json = await res.json();
    expect(res.status).toBe(201);
    expect(json.data.id).toBe('DSG-CACHED01');
  });

  it('lookupMekrafByNim returns all matching orders and exposes hasil_design_url only when Selesai', async () => {
    mockFrom.mockImplementation(() =>
      makeQueryChain({
        data: [
          {
            id_design: 'DSG-001',
            nama_event: 'Event A',
            created_at: '2026-12-18T05:00:00Z',
            deadline: '2026-12-24',
            status: 'Selesai',
            hasil_design_url: 'https://canva.com/design/ok',
            nim: '00123456',
            deskripsi: 'PRIVATE',
          },
          {
            id_design: 'DSG-002',
            nama_event: 'Event B',
            created_at: '2026-12-17T05:00:00Z',
            deadline: '2026-12-25',
            status: 'On Progress',
            hasil_design_url: 'https://should-not-leak.example',
            nim: '00123456',
          },
          {
            id_design: 'DSG-003',
            nama_event: 'Event C',
            created_at: '2026-12-16T05:00:00Z',
            deadline: '2026-12-26',
            status: 'Pending',
            hasil_design_url: null,
            nim: '00123456',
          },
        ],
        error: null,
      })
    );

    const items = await lookupMekrafByNim('00123456');
    expect(items).toHaveLength(3);
    expect(items[0].hasil_design_url).toBe('https://canva.com/design/ok');
    expect(items[1].hasil_design_url).toBeNull();
    expect(items[2].hasil_design_url).toBeNull();
    expect(items[0]).not.toHaveProperty('nim');
    expect(items[0]).not.toHaveProperty('deskripsi');
  });

  it('lookupBroadcastByNim returns status, schedules, and pesan_ke_pengaju without leaking isi_bc or nim', async () => {
    mockFrom.mockImplementation(() =>
      makeQueryChain({
        data: [
          {
            id_bc: 'BC-101',
            nama_event: 'Oprec HIPMI',
            jenis_bc: 'Oprec',
            urgent: true,
            tanggal_request: '2026-12-22',
            jam_request: '09:00',
            status: 'Reschedule',
            tanggal_final: '2026-12-22',
            jam_final: '12:00',
            pesan_ke_pengaju: 'Slot 09.00 penuh, dialihkan ke 12.00 WIB.',
            published_at: null,
            created_at: '2026-12-18T05:00:00Z',
            nim: '00123456',
            nama_pengirim: 'Rina',
            isi_bc: 'PRIVATE DRAFT MESSAGE',
            poster_url: 'https://private.poster',
          },
        ],
        error: null,
      })
    );

    const items = await lookupBroadcastByNim('00123456');
    expect(items).toHaveLength(1);
    expect(items[0].pesan_ke_pengaju).toBe('Slot 09.00 penuh, dialihkan ke 12.00 WIB.');
    expect(items[0]).not.toHaveProperty('nim');
    expect(items[0]).not.toHaveProperty('nama_pengirim');
    expect(items[0]).not.toHaveProperty('isi_bc');
    expect(items[0]).not.toHaveProperty('poster_url');
  });

  it('sortBroadcastPublicRows puts ACC/Reschedule chronologically before Review and history regardless of urgent', async () => {
    const sorted = sortBroadcastPublicRows([
      {
        id_bc: 'BC-REV-URG',
        nama_pengirim: 'A',
        nama_event: 'Urgent Review',
        jenis_bc: 'Urgent Information',
        tanggal_request: '2026-12-20',
        jam_request: '09:00',
        urgent: true,
        status: 'Review',
        tanggal_final: null,
        jam_final: null,
        created_at: '2026-12-18T08:00:00Z',
      },
      {
        id_bc: 'BC-PUB',
        nama_pengirim: 'B',
        nama_event: 'Old Published',
        jenis_bc: 'Oprec',
        tanggal_request: '2026-12-19',
        jam_request: '09:00',
        urgent: false,
        status: 'Published',
        tanggal_final: '2026-12-19',
        jam_final: '09:00',
        created_at: '2026-12-18T07:00:00Z',
      },
      {
        id_bc: 'BC-LATER',
        nama_pengirim: 'C',
        nama_event: 'Later ACC',
        jenis_bc: 'Publikasi Event',
        tanggal_request: '2026-12-22',
        jam_request: '15:00',
        urgent: true,
        status: 'ACC',
        tanggal_final: '2026-12-22',
        jam_final: '15:00',
        created_at: '2026-12-18T06:00:00Z',
      },
      {
        id_bc: 'BC-SOONER',
        nama_pengirim: 'D',
        nama_event: 'Sooner Reschedule',
        jenis_bc: 'Reminder Event',
        tanggal_request: '2026-12-22',
        jam_request: '09:00',
        urgent: false,
        status: 'Reschedule',
        tanggal_final: '2026-12-22',
        jam_final: '12:00',
        created_at: '2026-12-18T09:00:00Z',
      },
    ]);

    expect(sorted.map((r) => r.id_bc)).toEqual([
      'BC-SOONER',
      'BC-LATER',
      'BC-REV-URG',
      'BC-PUB',
    ]);

    // Also verify listPublicBroadcast strips pesan_ke_pengaju & masks names
    mockRpc.mockImplementation(async (fn: string) => {
      if (fn === 'rpc_list_public_broadcast') {
        return {
          data: [
            {
              id_bc: 'BC-SOONER',
              nama_pengirim: 'Dian Pertiwi',
              nama_event: 'Sooner Reschedule',
              jenis_bc: 'Reminder Event',
              tanggal_request: '2026-12-22',
              jam_request: '09:00',
              urgent: false,
              status: 'Reschedule',
              tanggal_final: '2026-12-22',
              jam_final: '12:00',
              created_at: '2026-12-18T09:00:00Z',
              total_count: 1,
            },
          ],
          error: null,
        };
      }
      return { data: [{ allowed: true, remaining: 10, reset_at: new Date().toISOString() }], error: null };
    });
    mockFrom.mockImplementation(() => makeQueryChain({ data: null, count: 1, error: null }));

    const listRes = await listPublicBroadcast({ page: 1 });
    expect(mockRpc).toHaveBeenCalledWith(
      'rpc_list_public_broadcast',
      expect.objectContaining({
        p_limit: 50,
        p_wib_today: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      })
    );
    expect(listRes.items[0].namaPengirim).toBe('Dian P.');
    expect(listRes.items[0]).toHaveProperty('pesan_ke_pengaju', null);
    expect(listRes.items[0]).not.toHaveProperty('isi_bc');
  });
});
