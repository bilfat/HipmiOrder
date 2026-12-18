import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DesignOrderFormModal } from '@/components/forms/design-order-form';
import { BroadcastOrderFormModal } from '@/components/forms/broadcast-order-form';
import { OrderLookup } from '@/components/orders/order-lookup';

import type { PublicMeta } from '@/types/api';

const META_FIXTURE: PublicMeta = {
  kompartemen: [
    { id: 'k-1', nama_kompartemen: 'Medkraf' },
    { id: 'k-2', nama_kompartemen: 'PSDM' },
  ],
  bcCategories: [
    'Oprec',
    'Publikasi Event',
    'Reminder Event',
    'Internal Information',
    'Urgent Information',
    'Lainnya',
  ],
  bcTimeSlots: [
    { value: '09:00', label: '09.00 WIB - pagi' },
    { value: '12:00', label: '12.00 WIB - siang' },
    { value: '15:00', label: '15.00 WIB - sore' },
    { value: '18:00', label: '18.00 WIB - malam' },
    { value: '20:30', label: '20.30 WIB - malam' },
  ],
  occupiedSlots: [],
  wibToday: '2026-12-18',
  wibNowTime: '13:00',
  pageSize: 15,
};

describe('public UI flows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('DesignOrderFormModal has no file inputs, preserves values on error, and sends Idempotency-Key on 201', async () => {
    const onSuccess = vi.fn();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          success: false,
          message: 'Deadline minimal hari ini.',
          fieldErrors: { deadline: 'Deadline minimal hari ini.' },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          success: true,
          data: { id: 'DSG-TEST01', status: 'Pending' },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const { container } = render(
      <DesignOrderFormModal
        open={true}
        onClose={vi.fn()}
        meta={META_FIXTURE}
        onSuccess={onSuccess}
      />
    );

    expect(container.querySelectorAll('input[type="file"]')).toHaveLength(0);
    expect(screen.getByLabelText(/Link Referensi Desain/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Nama Lengkap/i), {
      target: { value: 'Dewi Anggraini' },
    });
    fireEvent.change(screen.getByLabelText(/^NIM/i), {
      target: { value: '00123456' },
    });
    fireEvent.change(screen.getByLabelText(/Kompartemen/i), {
      target: { value: 'k-1' },
    });
    fireEvent.change(screen.getByLabelText(/Nama Event\/Proker/i), {
      target: { value: 'Seminar Nasional' },
    });
    fireEvent.change(screen.getByLabelText(/Deadline Desain/i), {
      target: { value: '2026-12-25' },
    });
    fireEvent.change(screen.getByLabelText(/Link Referensi Desain/i), {
      target: { value: 'https://canva.com/design/ref1' },
    });
    fireEvent.change(screen.getByLabelText(/Deskripsi\/Brief/i), {
      target: { value: 'Poster ukuran A3 tema maroon editorial.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Kirim Pengajuan/i }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(/Deadline minimal hari ini/i)
    );
    expect(onSuccess).not.toHaveBeenCalled();
    expect((screen.getByLabelText(/Nama Event\/Proker/i) as HTMLInputElement).value).toBe(
      'Seminar Nasional'
    );

    fireEvent.click(screen.getByRole('button', { name: /Kirim Pengajuan/i }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith('DSG-TEST01'));
    const [, secondInit] = fetchMock.mock.calls[1];
    expect(secondInit.headers['Idempotency-Key']).toBeTruthy();
  });

  it('BroadcastOrderFormModal requires NIM, disables past slots for today WIB, and submits without tracking code', async () => {
    const onSuccess = vi.fn();
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({
        success: true,
        data: { id: 'BC-TEST01', status: 'Review' },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <BroadcastOrderFormModal
        open={true}
        onClose={vi.fn()}
        meta={META_FIXTURE}
        onSuccess={onSuccess}
      />
    );

    expect(screen.getByLabelText(/^NIM/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Tanggal Publish/i), {
      target: { value: '2026-12-18' },
    });

    const slotSelect = screen.getByLabelText(/Waktu Publish/i) as HTMLSelectElement;
    const option09 = Array.from(slotSelect.options).find((o) => o.value === '09:00');
    const option12 = Array.from(slotSelect.options).find((o) => o.value === '12:00');
    const option15 = Array.from(slotSelect.options).find((o) => o.value === '15:00');
    expect(option09?.disabled).toBe(true);
    expect(option12?.disabled).toBe(true);
    expect(option15?.disabled).toBe(false);

    fireEvent.change(screen.getByLabelText(/Nama Pengirim/i), {
      target: { value: 'Rina Kusuma' },
    });
    fireEvent.change(screen.getByLabelText(/^NIM/i), {
      target: { value: '00987654' },
    });
    fireEvent.change(screen.getByLabelText(/Nama Proker\/Event/i), {
      target: { value: 'Oprec HIPMI' },
    });
    fireEvent.change(slotSelect, { target: { value: '15:00' } });
    fireEvent.change(screen.getByLabelText(/Isi Broadcast/i), {
      target: { value: 'Ayo daftar Open Recruitment HIPMI PT Telkom.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Kirim Pengajuan/i }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith('BC-TEST01'));
  });

  it('OrderLookup queries Mekraf and Broadcast by NIM only and renders semantic tables', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: [
            {
              id_design: 'DSG-1',
              nama_event: 'Seminar Kewirausahaan',
              created_at: '2026-12-18T05:00:00Z',
              deadline: '2026-12-24',
              status: 'Selesai',
              hasil_design_url: 'https://canva.com/design/final-1',
            },
            {
              id_design: 'DSG-2',
              nama_event: 'Internal Gathering',
              created_at: '2026-12-17T05:00:00Z',
              deadline: '2026-12-28',
              status: 'Pending',
              hasil_design_url: null,
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: [
            {
              id_bc: 'BC-9',
              nama_event: 'Oprec Batch 2',
              jenis_bc: 'Oprec',
              urgent: true,
              tanggal_request: '2026-12-21',
              jam_request: '09:00',
              status: 'Reschedule',
              tanggal_final: '2026-12-21',
              jam_final: '12:00',
              pesan_ke_pengaju: 'Slot 09.00 penuh, dialihkan ke 12.00 WIB.',
              published_at: null,
              created_at: '2026-12-18T05:00:00Z',
            },
          ],
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    render(<OrderLookup />);

    expect(screen.queryByLabelText(/Kode Tracking/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Masukkan NIM/i), {
      target: { value: '00123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Cari Pengajuan/i }));

    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Seminar Kewirausahaan')).toBeInTheDocument();
    expect(screen.getByText('Internal Gathering')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /https:\/\/canva\.com\/design\/final-1/i })
    ).toBeInTheDocument();

    // Switch to Broadcast tab
    fireEvent.click(screen.getByRole('tab', { name: /Order Broadcast/i }));
    fireEvent.change(screen.getByLabelText(/Masukkan NIM/i), {
      target: { value: '00123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Cari Pengajuan/i }));

    expect(await screen.findByText('Oprec Batch 2')).toBeInTheDocument();
    expect(screen.getByText(/Slot 09\.00 penuh, dialihkan ke 12\.00 WIB\./i)).toBeInTheDocument();
  });
});
