import type { BcCategory, BcTimeSlot } from '@/lib/constants';

export interface PublicMeta {
  kompartemen: Array<{ id: string; nama_kompartemen: string }>;
  bcCategories: readonly BcCategory[];
  bcTimeSlots: Array<{ value: BcTimeSlot; label: string }>;
  occupiedSlots: Array<{ tanggal: string; jam: string }>;
  wibToday: string;
  wibNowTime: string;
  pageSize: number;
}

export interface PublicMekrafItem {
  id_design: string;
  nama: string;
  nama_event: string;
  kompartemen: string;
  deadline: string;
  status: string;
  hasil_design_url: string | null;
  created_at: string;
}

export interface PublicMekrafStats {
  total: number;
  pending: number;
  onProgress: number;
  selesai: number;
}

export interface PublicBroadcastItem {
  id_bc: string;
  namaPengirim: string;
  nama_event: string;
  jenis_bc: string;
  tanggal_request: string;
  jam_request: string;
  urgent: boolean;
  status: string;
  tanggal_final: string | null;
  jam_final: string | null;
  pesan_ke_pengaju: string | null;
  created_at: string;
}

export interface PublicBroadcastStats {
  total: number;
  review: number;
  antrean: number;
  today: number;
  rejected: number;
}

export interface TodayBroadcastItem {
  id_bc: string;
  namaPengirim: string;
  nama_event: string;
  jenis_bc: string;
  jam_final: string;
  status: string;
  urgent: boolean;
}

export interface AdminTodayBroadcastItem {
  id_bc: string;
  nama_pengirim: string;
  nim: string;
  nama_event: string;
  jenis_bc: string;
  jam_final: string;
  status: string;
  urgent: boolean;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}
