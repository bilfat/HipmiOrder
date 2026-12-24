'use client';

import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { Building2, Pencil, Plus } from 'lucide-react';
import { formatWibDateTime } from '@/lib/time';
import { useAutoRefresh } from '@/lib/use-auto-refresh';
import type { KompartemenRow } from '@/types/database';
import { StatusBadge } from '@/components/ui/badge';
import { PrimaryButton, SecondaryButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Modal } from '@/components/ui/modal';
import { ResponsiveTable } from '@/components/ui/responsive-table';
import { TableSkeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';

export function SuperKompartemenClient() {
  const formId = useId();
  const { showToast } = useToast();

  const [items, setItems] = useState<KompartemenRow[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<KompartemenRow | null>(null);
  const [nama, setNama] = useState('');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const triggerReload = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useAutoRefresh(triggerReload, {
    intervalMs: 10_000,
    paused: modalOpen,
  });

  useEffect(() => {
    let active = true;
    fetch('/api/admin/super/kompartemen')
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          throw new Error(json.message ?? 'Gagal memuat daftar kompartemen.');
        }
        setItems(json.data);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat daftar kompartemen.');
      })
      .finally(() => {
        if (!active) return;
        setInitialLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const openCreate = () => {
    setEditing(null);
    setNama('');
    setActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: KompartemenRow) => {
    setEditing(item);
    setNama(item.nama_kompartemen);
    setActive(item.active);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const endpoint = editing
        ? `/api/admin/super/kompartemen/${encodeURIComponent(editing.id)}`
        : '/api/admin/super/kompartemen';
      const res = await fetch(endpoint, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namaKompartemen: nama,
          active,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFormError(json.message ?? 'Gagal menyimpan kompartemen.');
        return;
      }

      setModalOpen(false);
      showToast(editing ? 'Kompartemen diperbarui.' : 'Kompartemen ditambahkan.');
      triggerReload();
    } catch {
      setFormError('Koneksi bermasalah.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (item: KompartemenRow) => {
    try {
      const res = await fetch(`/api/admin/super/kompartemen/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !item.active }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message ?? 'Gagal mengubah status kompartemen.', 'error');
        return;
      }
      showToast(`Kompartemen ${item.nama_kompartemen} ${!item.active ? 'diaktifkan' : 'dinonaktifkan'}.`);
      triggerReload();
    } catch {
      showToast('Koneksi bermasalah.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="font-editorial text-[20px] sm:text-[26px] font-semibold text-[var(--text)]">
            Master Kompartemen
          </h1>
          <span className="text-[11px] sm:text-[12px] text-[var(--muted)]">
            Sinkron otomatis tiap 10 detik
          </span>
        </div>
        <PrimaryButton
          onClick={openCreate}
          icon={<Plus size={16} />}
          className="w-full sm:w-auto"
        >
          Tambah Kompartemen
        </PrimaryButton>
      </div>

      <section className="overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface-raised)] shadow-[var(--shadow-card)]">
        {initialLoading ? (
          <TableSkeleton rows={6} columns={4} />
        ) : errorMsg ? (
          <ErrorState message={errorMsg} onRetry={triggerReload} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Building2 size={24} />}
            title="Belum ada kompartemen"
            description="Tambahkan kompartemen agar form pengajuan Order Mekraf dapat digunakan."
          />
        ) : (
          <ResponsiveTable caption="Master data kompartemen" tableVariant="design">
            <thead>
              <tr>
                <th scope="col">Nama Kompartemen</th>
                <th scope="col">Status</th>
                <th scope="col">Diperbarui</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="font-semibold text-[var(--text)]">{item.nama_kompartemen}</td>
                  <td>
                    <StatusBadge status={item.active ? 'ACC' : 'Nonaktif'} />
                  </td>
                  <td className="whitespace-nowrap text-[12px] text-[var(--muted)]">
                    {formatWibDateTime(item.updated_at)}
                  </td>
                  <td className="whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <SecondaryButton
                        size="sm"
                        onClick={() => openEdit(item)}
                        icon={<Pencil size={14} />}
                      >
                        Edit
                      </SecondaryButton>
                      <SecondaryButton size="sm" onClick={() => handleQuickToggle(item)}>
                        {item.active ? 'Nonaktifkan' : 'Aktifkan'}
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
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Kompartemen' : 'Tambah Kompartemen'}
        size="sm"
        preventClose={saving}
        footer={
          <>
            <SecondaryButton onClick={() => setModalOpen(false)} disabled={saving}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit" form={formId} loading={saving}>
              Simpan
            </PrimaryButton>
          </>
        }
      >
        <form id={formId} onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-[13px] border border-[#9B292B]/25 bg-[#FCE7E7] px-4 py-3 text-[13px] text-[#9B292B]"
            >
              {formError}
            </div>
          )}
          <div>
            <label
              htmlFor="komp-nama"
              className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
            >
              Nama Kompartemen
            </label>
            <input
              id="komp-nama"
              type="text"
              required
              maxLength={150}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Medkraf"
              className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
          <label className="flex items-center gap-2.5 text-[13.5px] font-medium text-[var(--text)] cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="size-4 accent-[var(--brand)]"
            />
            <span>Tampilkan di form pengajuan baru</span>
          </label>
        </form>
      </Modal>
    </div>
  );
}
