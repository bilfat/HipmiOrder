'use client';

import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { Check, Copy, KeyRound, Pencil, Plus } from 'lucide-react';
import { ADMIN_ROLES, ROLE_LABELS, type AdminRole } from '@/lib/constants';
import { formatWibDateTime } from '@/lib/time';
import { useAutoRefresh } from '@/lib/use-auto-refresh';
import type { UserRow } from '@/types/database';
import { StatusBadge } from '@/components/ui/badge';
import { PrimaryButton, SecondaryButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Modal } from '@/components/ui/modal';
import { ResponsiveTable } from '@/components/ui/responsive-table';
import { TableSkeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';

export function SuperUsersClient({ currentUserId }: { currentUserId: string }) {
  const createFormId = useId();
  const editFormId = useId();
  const { showToast } = useToast();

  const [users, setUsers] = useState<UserRow[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newNama, setNewNama] = useState('');
  const [newRole, setNewRole] = useState<AdminRole>('ADMIN_MEKRAF');
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [editTarget, setEditTarget] = useState<UserRow | null>(null);
  const [editNama, setEditNama] = useState('');
  const [editRole, setEditRole] = useState<AdminRole>('ADMIN_MEKRAF');
  const [editActive, setEditActive] = useState(true);
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [resetLinkModal, setResetLinkModal] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const triggerReload = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useAutoRefresh(triggerReload, {
    intervalMs: 10_000,
    paused: createOpen || Boolean(editTarget) || Boolean(resetLinkModal),
  });

  useEffect(() => {
    let active = true;
    fetch('/api/admin/super/users')
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          throw new Error(json.message ?? 'Gagal memuat daftar akun admin.');
        }
        setUsers(json.data);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat daftar akun admin.');
      })
      .finally(() => {
        if (!active) return;
        setInitialLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      const res = await fetch('/api/admin/super/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newEmail,
          nama: newNama,
          role: newRole,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setCreateError(json.message ?? 'Gagal membuat akun admin.');
        return;
      }

      setCreateOpen(false);
      setNewEmail('');
      setNewNama('');
      setNewRole('ADMIN_MEKRAF');
      setResetLinkModal(json.data.resetLink);
      setCopiedLink(false);
      showToast('Akun admin berhasil dibuat.');
      triggerReload();
    } catch {
      setCreateError('Koneksi bermasalah.');
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (user: UserRow) => {
    setEditTarget(user);
    setEditNama(user.nama);
    setEditRole(user.role);
    setEditActive(user.active);
    setEditError(null);
  };

  const handleEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      const res = await fetch(`/api/admin/super/users/${encodeURIComponent(editTarget.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama: editNama,
          role: editRole,
          active: editActive,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setEditError(json.message ?? 'Gagal memperbarui akun.');
        return;
      }

      setEditTarget(null);
      showToast('Akun admin diperbarui.');
      triggerReload();
    } catch {
      setEditError('Koneksi bermasalah.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleResetPassword = async (user: UserRow) => {
    setResettingId(user.id);
    try {
      const res = await fetch(
        `/api/admin/super/users/${encodeURIComponent(user.id)}/reset`,
        { method: 'POST' }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message ?? 'Gagal membuat link reset password.', 'error');
        return;
      }
      setResetLinkModal(json.data.resetLink);
      setCopiedLink(false);
    } catch {
      showToast('Koneksi bermasalah.', 'error');
    } finally {
      setResettingId(null);
    }
  };

  const copyResetLink = async () => {
    if (!resetLinkModal) return;
    try {
      await navigator.clipboard.writeText(resetLinkModal);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      showToast('Gagal menyalin tautan.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="font-editorial text-[20px] sm:text-[26px] font-semibold text-[var(--text)]">
            Kelola Akun Admin
          </h1>
          <span className="text-[11px] sm:text-[12px] text-[var(--muted)]">
            Sinkron otomatis tiap 10 detik
          </span>
        </div>
        <PrimaryButton
          onClick={() => setCreateOpen(true)}
          icon={<Plus size={16} />}
          className="w-full sm:w-auto"
        >
          Tambah Akun Admin
        </PrimaryButton>
      </div>

      <section className="overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface-raised)] shadow-[var(--shadow-card)]">
        {initialLoading ? (
          <TableSkeleton rows={5} columns={5} />
        ) : errorMsg ? (
          <ErrorState message={errorMsg} onRetry={triggerReload} />
        ) : users.length === 0 ? (
          <EmptyState
            icon={<Plus size={22} />}
            title="Belum ada akun admin"
            description="Tambahkan akun admin untuk mulai mengelola layanan."
          />
        ) : (
          <ResponsiveTable caption="Daftar akun admin" tableVariant="design">
            <thead>
              <tr>
                <th scope="col">Nama</th>
                <th scope="col">Email</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col">Diperbarui</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="font-medium text-[var(--text)] whitespace-nowrap">
                    {u.nama}
                    {u.id === currentUserId && (
                      <span className="ml-2 rounded-full bg-[var(--brand-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--brand)]">
                        Anda
                      </span>
                    )}
                  </td>
                  <td className="text-[var(--muted)] whitespace-nowrap">{u.email}</td>
                  <td className="whitespace-nowrap font-medium text-[var(--text)]">
                    {ROLE_LABELS[u.role]}
                  </td>
                  <td>
                    <StatusBadge status={u.active ? 'ACC' : 'Nonaktif'} />
                  </td>
                  <td className="whitespace-nowrap text-[12px] text-[var(--muted)]">
                    {formatWibDateTime(u.updated_at)}
                  </td>
                  <td className="whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <SecondaryButton
                        size="sm"
                        aria-label={`Edit ${u.nama}`}
                        onClick={() => openEdit(u)}
                        icon={<Pencil size={14} />}
                      >
                        Edit
                      </SecondaryButton>
                      <SecondaryButton
                        size="sm"
                        loading={resettingId === u.id}
                        disabled={!u.active}
                        onClick={() => handleResetPassword(u)}
                        icon={<KeyRound size={14} />}
                      >
                        Reset Password
                      </SecondaryButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </ResponsiveTable>
        )}
      </section>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Akun Admin"
        size="sm"
        preventClose={creating}
        footer={
          <>
            <SecondaryButton onClick={() => setCreateOpen(false)} disabled={creating}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit" form={createFormId} loading={creating}>
              Buat Akun
            </PrimaryButton>
          </>
        }
      >
        <form id={createFormId} onSubmit={handleCreate} className="space-y-4">
          {createError && (
            <div
              role="alert"
              className="rounded-[13px] border border-[#9B292B]/25 bg-[#FCE7E7] px-4 py-3 text-[13px] text-[#9B292B]"
            >
              {createError}
            </div>
          )}
          <div>
            <label
              htmlFor="create-user-email"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Email Admin
            </label>
            <input
              id="create-user-email"
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="nama@arthakarsa.org"
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="create-user-nama"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Nama Admin
            </label>
            <input
              id="create-user-nama"
              type="text"
              required
              value={newNama}
              onChange={(e) => setNewNama(e.target.value)}
              placeholder="Nama lengkap admin"
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="create-user-role"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Role
            </label>
            <select
              id="create-user-role"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as AdminRole)}
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none cursor-pointer"
            >
              {ADMIN_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Edit Akun: ${editTarget?.email ?? ''}`}
        size="sm"
        preventClose={savingEdit}
        footer={
          <>
            <SecondaryButton onClick={() => setEditTarget(null)} disabled={savingEdit}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit" form={editFormId} loading={savingEdit}>
              Simpan Perubahan
            </PrimaryButton>
          </>
        }
      >
        <form id={editFormId} onSubmit={handleEdit} className="space-y-4">
          {editError && (
            <div
              role="alert"
              className="rounded-[13px] border border-[#9B292B]/25 bg-[#FCE7E7] px-4 py-3 text-[13px] text-[#9B292B]"
            >
              {editError}
            </div>
          )}
          <p className="rounded-[12px] bg-[var(--surface-muted)] px-3 py-2 text-[12px] text-[var(--muted)]">
            Email akun bersifat tetap. Untuk mengganti email, nonaktifkan akun ini dan buat akun
            baru.
          </p>
          <div>
            <label
              htmlFor="edit-user-nama"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Nama Admin
            </label>
            <input
              id="edit-user-nama"
              type="text"
              required
              value={editNama}
              onChange={(e) => setEditNama(e.target.value)}
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="edit-user-role"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Role
            </label>
            <select
              id="edit-user-role"
              value={editRole}
              onChange={(e) => setEditRole(e.target.value as AdminRole)}
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none cursor-pointer"
            >
              {ADMIN_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2.5 text-[13.5px] font-medium text-[var(--text)] cursor-pointer">
            <input
              type="checkbox"
              checked={editActive}
              onChange={(e) => setEditActive(e.target.checked)}
              className="size-4 accent-[var(--brand)]"
            />
            <span>Akun Aktif</span>
          </label>
        </form>
      </Modal>

      <Modal
        open={Boolean(resetLinkModal)}
        onClose={() => setResetLinkModal(null)}
        title="Tautan Setel Password Sekali Pakai"
        size="sm"
        footer={
          <PrimaryButton onClick={() => setResetLinkModal(null)}>Selesai</PrimaryButton>
        }
      >
        <div className="space-y-3">
          <p className="text-[13px] leading-relaxed text-[var(--text)]">
            Salin tautan ini dan kirimkan secara privat ke admin bersangkutan untuk mengatur
            password. Tautan hanya ditampilkan satu kali.
          </p>
          <input
            type="text"
            readOnly
            aria-label="Tautan reset password"
            value={resetLinkModal ?? ''}
            className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface)] px-3 font-mono text-[12px] text-[var(--text)]"
          />
          <SecondaryButton
            onClick={copyResetLink}
            icon={copiedLink ? <Check size={14} /> : <Copy size={14} />}
          >
            {copiedLink ? 'Tersalin' : 'Salin Tautan'}
          </SecondaryButton>
        </div>
      </Modal>
    </div>
  );
}
