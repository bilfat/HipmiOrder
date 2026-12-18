import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockPush = vi.fn();
const mockRefresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  usePathname: () => '/admin/super/users',
}));

import { LoginForm } from '@/components/forms/login-form';
import { DesignDetailModal } from '@/components/admin/design-detail-modal';
import { BroadcastDetailModal } from '@/components/admin/broadcast-detail-modal';
import { SuperUsersClient } from '@/components/admin/super-users-client';

describe('admin UI flows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockReset();
    mockRefresh.mockReset();
  });

  it('LoginForm has password visibility toggle, no forgot-password link, and shows inline error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          success: false,
          message: 'Email atau password tidak sesuai, atau akun tidak aktif.',
        }),
      })
    );

    render(<LoginForm />);

    expect(screen.queryByText(/Lupa Password/i)).not.toBeInTheDocument();

    const pwInput = screen.getByLabelText(/^Password$/i) as HTMLInputElement;
    expect(pwInput.type).toBe('password');
    fireEvent.click(screen.getByRole('button', { name: /Tampilkan password/i }));
    expect(pwInput.type).toBe('text');

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'admin@arthakarsa.org' },
    });
    fireEvent.change(pwInput, { target: { value: 'salah123' } });
    fireEvent.click(screen.getByRole('button', { name: /^Masuk$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Email atau password tidak sesuai, atau akun tidak aktif\./i
    );
  });

  it('DesignDetailModal shows clickable referensi_url, enforces sequential status, and reveals Link Hasil Desain on Selesai', () => {
    const baseOrder = {
      id_design: 'DSG-100',
      created_at: '2026-12-18T05:00:00Z',
      nama: 'Dewi Anggraini',
      nim: '00123456',
      kompartemen_id: 'k-1',
      kompartemen: 'Medkraf',
      nama_event: 'Seminar Nasional',
      referensi_url: 'https://canva.com/design/ref-abc',
      deskripsi: 'Poster ukuran A3.',
      deadline: '2026-12-24',
      status: 'Pending' as const,
      hasil_design_url: null,
      catatan_admin: null,
      updated_by: null,
      updated_at: '2026-12-18T05:00:00Z',
      version: 1,
      isOverdue: false,
    };

    const { rerender } = render(
      <DesignDetailModal
        order={baseOrder}
        onClose={vi.fn()}
        onUpdated={vi.fn()}
      />
    );

    expect(
      screen.getByRole('link', { name: /https:\/\/canva\.com\/design\/ref-abc/i })
    ).toBeInTheDocument();

    const statusSelectPending = screen.getByLabelText(/Status Pengerjaan/i) as HTMLSelectElement;
    const pendingOptions = Array.from(statusSelectPending.options).map((o) => o.value);
    expect(pendingOptions).toEqual(['Pending', 'On Progress']);
    expect(screen.queryByLabelText(/Link Hasil Desain/i)).not.toBeInTheDocument();

    rerender(
      <DesignDetailModal
        order={{ ...baseOrder, status: 'On Progress' }}
        onClose={vi.fn()}
        onUpdated={vi.fn()}
      />
    );
    const statusSelectProgress = screen.getByLabelText(/Status Pengerjaan/i) as HTMLSelectElement;
    fireEvent.change(statusSelectProgress, { target: { value: 'Selesai' } });
    expect(screen.getByLabelText(/Link Hasil Desain/i)).toBeInTheDocument();
  });

  it('BroadcastDetailModal copies broadcast text, handles 409 SLOT_CONFLICT inline on Reschedule, and supports Published when ACC', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 409,
      json: async () => ({
        success: false,
        code: 'SLOT_CONFLICT',
        message: 'Slot sudah terisi oleh order broadcast lain.',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const reviewOrder = {
      id_bc: 'BC-200',
      created_at: '2026-12-18T05:00:00Z',
      nama_pengirim: 'Rina Kusuma',
      nim: '00987654',
      nama_event: 'Oprec Batch 2',
      jenis_bc: 'Oprec' as const,
      tanggal_request: '2099-12-21',
      jam_request: '09:00' as const,
      urgent: true,
      poster_url: 'https://drive.google.com/file/d/poster/view',
      isi_bc: 'Halo teman-teman, ayo daftar Oprec HIPMI!',
      status: 'Review' as const,
      tanggal_final: null,
      jam_final: null,
      catatan_admin: null,
      pesan_ke_pengaju: null,
      published_at: null,
      updated_by: null,
      updated_at: '2026-12-18T05:00:00Z',
      version: 1,
      isPastDue: false,
    };

    const { rerender } = render(
      <BroadcastDetailModal order={reviewOrder} onClose={vi.fn()} onUpdated={vi.fn()} />
    );

    fireEvent.click(screen.getByRole('button', { name: /Salin Isi Broadcast/i }));
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith('Halo teman-teman, ayo daftar Oprec HIPMI!')
    );

    expect(screen.getByRole('button', { name: /^ACC$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Atur Ulang Jadwal/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tolak/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Atur Ulang Jadwal/i }));
    fireEvent.change(screen.getByLabelText(/Tanggal Jadwal Baru/i), {
      target: { value: '2099-12-22' },
    });
    fireEvent.change(screen.getByLabelText(/Jam Jadwal Baru/i), {
      target: { value: '12:00' },
    });
    fireEvent.change(screen.getByLabelText(/Alasan Penyesuaian/i), {
      target: { value: 'Slot pagi sudah terisi kegiatan lain.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Jadwal Baru/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Slot sudah terisi oleh order broadcast lain\./i
    );
    expect(
      (screen.getByLabelText(/Alasan Penyesuaian/i) as HTMLTextAreaElement).value
    ).toBe('Slot pagi sudah terisi kegiatan lain.');

    rerender(
      <BroadcastDetailModal
        order={{
          ...reviewOrder,
          status: 'ACC',
          tanggal_final: '2099-12-21',
          jam_final: '09:00',
        }}
        onClose={vi.fn()}
        onUpdated={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: /Tandai Published/i })).toBeInTheDocument();
  });

  it('SuperUsersClient shows one-time resetLink modal after create and prevents editing email', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: [
            {
              id: 'u-1',
              auth_user_id: 'a-1',
              email: 'mekraf@arthakarsa.org',
              nama: 'Mekraf Lead',
              role: 'ADMIN_MEKRAF',
              active: true,
              created_at: '2026-12-18T05:00:00Z',
              updated_at: '2026-12-18T05:00:00Z',
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          success: true,
          data: {
            user: {
              id: 'u-2',
              auth_user_id: 'a-2',
              email: 'bc@arthakarsa.org',
              nama: 'BC Lead',
              role: 'ADMIN_BC',
              active: true,
              created_at: '2026-12-18T05:00:00Z',
              updated_at: '2026-12-18T05:00:00Z',
            },
            resetLink: 'https://supabase.co/auth/v1/verify?token=ONE_TIME_LINK',
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: [],
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    render(<SuperUsersClient currentUserId="u-super" />);

    expect(await screen.findByText('Mekraf Lead')).toBeInTheDocument();

    // Open Edit modal on u-1 and ensure email is NOT an editable input
    fireEvent.click(screen.getByRole('button', { name: /Edit Mekraf Lead/i }));
    expect(screen.queryByLabelText(/^Email Admin/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Batal$/i }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /Edit Akun/i })).not.toBeInTheDocument()
    );

    // Open Create modal and submit
    fireEvent.click(screen.getByRole('button', { name: /Tambah Akun Admin/i }));
    fireEvent.change(screen.getByLabelText(/^Email Admin/i), {
      target: { value: 'bc@arthakarsa.org' },
    });
    fireEvent.change(screen.getByLabelText(/^Nama Admin/i), {
      target: { value: 'BC Lead' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Buat Akun/i }));

    expect(
      await screen.findByDisplayValue('https://supabase.co/auth/v1/verify?token=ONE_TIME_LINK')
    ).toBeInTheDocument();
  });
});
