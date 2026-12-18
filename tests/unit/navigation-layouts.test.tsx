import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockPush = vi.fn();
const mockRefresh = vi.fn();
let mockPathname = '/mekraf';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  usePathname: () => mockPathname,
}));

import { AdminShell, getAdminSidebarSections } from '@/components/layout/admin-shell';
import { BrandHeader } from '@/components/layout/brand-header';

describe('responsive navigation & admin sidebar', () => {
  beforeEach(() => {
    mockPathname = '/mekraf';
    mockPush.mockReset();
    mockRefresh.mockReset();
  });

  it('BrandHeader toggles downward mobile hamburger menu and fires lookup action', async () => {
    const onOpenLookup = vi.fn();
    render(<BrandHeader user={null} activePath="/mekraf" onOpenLookup={onOpenLookup} />);

    const toggle = screen.getByRole('button', { name: /Buka menu navigasi/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('navigation', { name: /Menu navigasi seluler/i })).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    const mobileNav = screen.getByRole('navigation', { name: /Menu navigasi seluler/i });
    expect(mobileNav).toBeInTheDocument();
    expect(within(mobileNav).getByRole('link', { name: /Masuk Admin/i })).toBeInTheDocument();

    fireEvent.click(within(mobileNav).getByRole('button', { name: /Cek Pengajuan/i }));
    expect(onOpenLookup).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(
        screen.queryByRole('navigation', { name: /Menu navigasi seluler/i })
      ).not.toBeInTheDocument()
    );
  });

  it('getAdminSidebarSections returns role-appropriate sections for Mekraf, Broadcast, and Super Admin', () => {
    const mekrafSections = getAdminSidebarSections('ADMIN_MEKRAF');
    expect(mekrafSections.map((s) => s.title)).toEqual(['Dashboard Admin', 'Portal Publik']);
    expect(mekrafSections[0].items.map((i) => i.href)).toEqual(['/admin/mekraf']);

    const bcSections = getAdminSidebarSections('ADMIN_BC');
    expect(bcSections.map((s) => s.title)).toEqual(['Dashboard Admin', 'Portal Publik']);
    expect(bcSections[0].items.map((i) => i.href)).toEqual(['/admin/broadcast']);

    const superSections = getAdminSidebarSections('SUPER_ADMIN');
    expect(superSections.map((s) => s.title)).toEqual([
      'Dashboard Admin',
      'Super Admin',
      'Portal Publik',
    ]);
    expect(superSections[0].items.map((i) => i.href)).toEqual([
      '/admin/mekraf',
      '/admin/broadcast',
    ]);
    expect(superSections[1].items.map((i) => i.href)).toEqual([
      '/admin/super',
      '/admin/super/users',
      '/admin/super/kompartemen',
      '/admin/super/activity',
    ]);
  });

  it('AdminShell renders persistent desktop sidebar with active route and mobile menu drawer', () => {
    mockPathname = '/admin/super/users';
    render(
      <AdminShell
        initialUser={{
          id: 'u-1',
          email: 'super@arthakarsa.org',
          nama: 'Super Admin',
          role: 'SUPER_ADMIN',
        }}
      >
        <div>Konten Super Users</div>
      </AdminShell>
    );

    const aside = screen.getByRole('complementary', { name: /Sidebar navigasi admin/i });
    expect(aside).toBeInTheDocument();
    expect(aside.className).toContain('lg:h-full');
    const main = screen.getByRole('main');
    expect(main.className).toContain('lg:overflow-y-auto');
    expect(main.className).toContain('lg:h-full');
    expect(screen.getByText('Konten Super Users')).toBeInTheDocument();

    const activeUserLink = screen.getByRole('link', { name: /Kelola Akun Admin/i });
    expect(activeUserLink).toHaveAttribute('aria-current', 'page');

    const ringkasanLink = screen.getByRole('link', { name: /Ringkasan/i });
    expect(ringkasanLink).not.toHaveAttribute('aria-current', 'page');

    const mobileToggle = screen.getByRole('button', { name: /Buka menu admin/i });
    fireEvent.click(mobileToggle);
    expect(
      screen.getByRole('navigation', { name: /Menu sidebar admin seluler/i })
    ).toBeInTheDocument();
  });
});
