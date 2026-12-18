import type { AdminRole, BcCategory, BcStatus, BcTimeSlot, DesignStatus } from '@/lib/constants';

export interface KompartemenRow {
  id: string;
  nama_kompartemen: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserRow {
  id: string;
  auth_user_id: string;
  email: string;
  nama: string;
  role: AdminRole;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DesignOrderRow {
  id_design: string;
  created_at: string;
  nama: string;
  nim: string;
  kompartemen_id: string;
  kompartemen: string;
  nama_event: string;
  referensi_url: string | null;
  deskripsi: string;
  deadline: string;
  status: DesignStatus;
  hasil_design_url: string | null;
  catatan_admin: string | null;
  updated_by: string | null;
  updated_at: string;
  version: number;
}

export interface BcOrderRow {
  id_bc: string;
  created_at: string;
  nama_pengirim: string;
  nim: string;
  nama_event: string;
  jenis_bc: BcCategory;
  tanggal_request: string;
  jam_request: BcTimeSlot;
  urgent: boolean;
  poster_url: string | null;
  isi_bc: string;
  status: BcStatus;
  tanggal_final: string | null;
  jam_final: BcTimeSlot | null;
  catatan_admin: string | null;
  pesan_ke_pengaju: string | null;
  published_at: string | null;
  updated_by: string | null;
  updated_at: string;
  version: number;
}

export interface ActivityLogRow {
  id_log: string;
  timestamp: string;
  actor_user_id: string | null;
  email_admin: string | null;
  module: 'DESIGN' | 'BROADCAST' | 'USERS' | 'MASTER' | 'SETTINGS' | 'AUTH';
  order_id: string | null;
  action: string;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
}
