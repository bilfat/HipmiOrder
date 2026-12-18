import { useState } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from '@/components/ui/modal';
import { BrandHeader } from '@/components/layout/brand-header';
import { ModuleNavigation } from '@/components/layout/module-navigation';
import { ResponsiveTable } from '@/components/ui/responsive-table';
import { BroadcastTable } from '@/components/orders/broadcast-table';
import { DesignTable } from '@/components/orders/design-table';
import { LinkResult } from '@/components/orders/link-result';
import { MekrafStatusTabs } from '@/components/orders/mekraf-status-tabs';
import { ScheduleDisplay } from '@/components/orders/schedule-display';
import { TodayBroadcastQueue } from '@/components/orders/today-broadcast-queue';

describe('shared UI components', () => {
  it('BrandHeader unifies logo, module tabs, and actions inside one sticky navbar', () => {
    const { container } = render(
      <BrandHeader user={null} activePath="/mekraf" onOpenLookup={vi.fn()} />
    );

    const header = container.querySelector('header');
    expect(header).toBeInTheDocument();
    expect(header?.className).toContain('sticky');
    expect(header).toContainElement(screen.getByRole('link', { name: /Order Mekraf/i }));
    expect(header).toContainElement(screen.getByRole('link', { name: /Order Broadcast/i }));
    expect(header).toContainElement(screen.getByRole('button', { name: /Cek Pengajuan/i }));
  });

  it('ModuleNavigation renders role-specific links and marks active route with aria-current="page"', () => {
    const { rerender } = render(<ModuleNavigation activePath="/mekraf" role={null} />);
    expect(screen.getByRole('link', { name: /Order Mekraf/i })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(screen.getByRole('link', { name: /Order Broadcast/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Admin Mekraf/i })).not.toBeInTheDocument();

    rerender(<ModuleNavigation activePath="/admin/mekraf" role="ADMIN_MEKRAF" />);
    expect(screen.getByRole('link', { name: /Admin Mekraf/i })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(screen.queryByRole('link', { name: /Admin Broadcast/i })).not.toBeInTheDocument();

    rerender(<ModuleNavigation activePath="/admin/broadcast" role="ADMIN_BC" />);
    expect(screen.getByRole('link', { name: /Admin Broadcast/i })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(screen.queryByRole('link', { name: /Super Admin/i })).not.toBeInTheDocument();

    rerender(<ModuleNavigation activePath="/admin/super" role="SUPER_ADMIN" />);
    expect(screen.getByRole('link', { name: /Admin Mekraf/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Admin Broadcast/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Super Admin/i })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  it('ResponsiveTable renders semantic table headers inside .table-scroller', () => {
    const { container } = render(
      <ResponsiveTable tableVariant="design" caption="Daftar pengajuan">
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">Event</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>DSG-1</td>
            <td>Seminar</td>
          </tr>
        </tbody>
      </ResponsiveTable>
    );

    expect(container.querySelector('.table-scroller')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'ID' })).toHaveAttribute('scope', 'col');
  });

  it('LinkResult renders clickable https URL and copies to clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    render(<LinkResult url="https://canva.com/design/arthakarsa-ok" />);

    const link = screen.getByRole('link', { name: /https:\/\/canva\.com\/design\/arthakarsa-ok/i });
    expect(link).toHaveAttribute('href', 'https://canva.com/design/arthakarsa-ok');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');

    fireEvent.click(screen.getByRole('button', { name: /Salin Link/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('https://canva.com/design/arthakarsa-ok'));
    expect(await screen.findByText(/Tersalin/i)).toBeInTheDocument();
  });

  it('ScheduleDisplay distinguishes Review vs Reschedule with crossed-out request and explicit WIB', () => {
    const { rerender } = render(
      <ScheduleDisplay
        status="Review"
        tanggalRequest="2026-12-21"
        jamRequest="09:00"
        tanggalFinal={null}
        jamFinal={null}
      />
    );
    expect(screen.getByText(/Belum ditetapkan/i)).toBeInTheDocument();

    rerender(
      <ScheduleDisplay
        status="Reschedule"
        tanggalRequest="2026-12-21"
        jamRequest="15:00"
        tanggalFinal="2026-12-22"
        jamFinal="18:00"
      />
    );
    const oldSched = screen.getByText(/15\.00 WIB/i);
    expect(oldSched.className).toMatch(/line-through/);
    expect(screen.getByText(/18\.00 WIB/i)).toBeInTheDocument();
  });

  it('Modal keeps input focus across parent re-renders with inline onClose handlers', async () => {
    function ControlledModalWrapper() {
      const [open, setOpen] = useState(true);
      const [text, setText] = useState('');
      return (
        <Modal open={open} onClose={() => setOpen(false)} title="Form Uji">
          <input
            aria-label="Nama Uji"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </Modal>
      );
    }

    render(<ControlledModalWrapper />);
    const input = screen.getByLabelText('Nama Uji') as HTMLInputElement;
    input.focus();
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: 'a' } });
    await new Promise((r) => setTimeout(r, 30));
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: 'abcde' } });
    await new Promise((r) => setTimeout(r, 30));
    expect(document.activeElement).toBe(input);
  });

  it('MekrafStatusTabs renders Semua, Antrean, On Progress, and Selesai tabs with counts and updates selection', () => {
    const onChange = vi.fn();
    render(
      <MekrafStatusTabs
        value="Semua"
        onChange={onChange}
        counts={{ total: 10, pending: 4, onProgress: 3, selesai: 3 }}
      />
    );

    const antreanTab = screen.getByRole('tab', { name: /Antrean/i });
    const progressTab = screen.getByRole('tab', { name: /On Progress/i });
    const selesaiTab = screen.getByRole('tab', { name: /Selesai/i });

    expect(screen.getByRole('tab', { name: /Semua/i })).toHaveAttribute('aria-selected', 'true');
    expect(antreanTab).toHaveTextContent('4');

    fireEvent.click(antreanTab);
    expect(onChange).toHaveBeenCalledWith('Pending');

    fireEvent.click(progressTab);
    expect(onChange).toHaveBeenCalledWith('On Progress');

    fireEvent.click(selesaiTab);
    expect(onChange).toHaveBeenCalledWith('Selesai');
  });

  it('TodayBroadcastQueue renders today WIB queue with optional NIM column and empty state', () => {
    const { rerender } = render(
      <TodayBroadcastQueue
        wibToday="2026-12-18"
        items={[
          {
            id_bc: 'BC-T1',
            senderName: 'Rina A.',
            nama_event: 'Open Recruitment',
            jenis_bc: 'Oprec',
            jam_final: '09:00',
            status: 'Reschedule',
            urgent: true,
          },
        ]}
      />
    );

    expect(screen.getByText(/Antrean Kirim Hari Ini/i)).toBeInTheDocument();
    expect(screen.getByText('09.00 WIB')).toBeInTheDocument();
    expect(screen.getByText('Rina A.')).toBeInTheDocument();
    expect(screen.getByText(/ACC · Jadwal Disesuaikan/i)).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'NIM' })).not.toBeInTheDocument();

    rerender(<TodayBroadcastQueue wibToday="2026-12-18" showNim items={[]} />);
    expect(
      screen.getByText(/Belum ada antrean broadcast berstatus ACC untuk dikirim hari ini/i)
    ).toBeInTheDocument();
  });

  it('DesignTable renders direct Buka Hasil link for Selesai orders without NIM lookup', () => {
    render(
      <DesignTable
        items={[
          {
            id_design: 'DSG-10',
            nama: 'Rina A.',
            nama_event: 'Seminar AI',
            kompartemen: 'Medkraf',
            deadline: '2026-12-25',
            status: 'Selesai',
            hasil_design_url: 'https://canva.com/design/public-ok',
            created_at: '2026-12-18T05:00:00Z',
          },
          {
            id_design: 'DSG-11',
            nama: 'Budi S.',
            nama_event: 'Workshop',
            kompartemen: 'PSDM',
            deadline: '2026-12-26',
            status: 'Pending',
            hasil_design_url: null,
            created_at: '2026-12-18T06:00:00Z',
          },
        ]}
      />
    );

    const openLink = screen.getByRole('link', { name: /Buka Hasil/i });
    expect(openLink).toHaveAttribute('href', 'https://canva.com/design/public-ok');
    expect(screen.getByText(/Belum tersedia/i)).toBeInTheDocument();
  });

  it('BroadcastTable opens public detail modal directly without NIM validation', async () => {
    render(
      <BroadcastTable
        items={[
          {
            id_bc: 'BC-55',
            namaPengirim: 'Tari P.',
            nama_event: 'Oprec HIPMI',
            jenis_bc: 'Oprec',
            tanggal_request: '2026-12-21',
            jam_request: '09:00',
            urgent: false,
            status: 'Reschedule',
            tanggal_final: '2026-12-21',
            jam_final: '12:00',
            pesan_ke_pengaju: 'Dialihkan ke 12.00 WIB karena slot pagi penuh.',
            created_at: '2026-12-18T05:00:00Z',
          },
        ]}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Lihat Detail/i }));
    expect(await screen.findByRole('dialog', { name: /Detail Broadcast BC-55/i })).toBeInTheDocument();
    expect(screen.getByText(/Dialihkan ke 12\.00 WIB karena slot pagi penuh\./i)).toBeInTheDocument();
  });
});
