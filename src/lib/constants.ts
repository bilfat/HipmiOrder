export const PAGE_SIZE = 15;
export const ACTIVITY_PAGE_SIZE = 150;

export const WIB_TIMEZONE = 'Asia/Jakarta';

export const BC_TIME_SLOTS = ['09:00', '12:00', '15:00', '18:00', '20:30'] as const;
export type BcTimeSlot = (typeof BC_TIME_SLOTS)[number];

export const BC_SLOT_LABELS: Record<BcTimeSlot, string> = {
  '09:00': '09.00 WIB — pagi',
  '12:00': '12.00 WIB — siang',
  '15:00': '15.00 WIB — sore',
  '18:00': '18.00 WIB — malam',
  '20:30': '20.30 WIB — malam',
};

export const BC_CATEGORIES = [
  'Oprec',
  'Publikasi Event',
  'Reminder Event',
  'Internal Information',
  'Urgent Information',
  'Lainnya',
] as const;
export type BcCategory = (typeof BC_CATEGORIES)[number];

export const DESIGN_STATUSES = ['Pending', 'On Progress', 'Selesai'] as const;
export type DesignStatus = (typeof DESIGN_STATUSES)[number];

export const BC_STATUSES = ['Review', 'ACC', 'Reschedule', 'Published', 'Rejected'] as const;
export type BcStatus = (typeof BC_STATUSES)[number];

export const ADMIN_ROLES = ['ADMIN_MEKRAF', 'ADMIN_BC', 'SUPER_ADMIN'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const ROLE_LABELS: Record<AdminRole, string> = {
  ADMIN_MEKRAF: 'Admin Mekraf',
  ADMIN_BC: 'Admin Broadcast',
  SUPER_ADMIN: 'Super Admin',
};

export const ROLE_DEFAULT_ROUTES: Record<AdminRole, string> = {
  ADMIN_MEKRAF: '/admin/mekraf',
  ADMIN_BC: '/admin/broadcast',
  SUPER_ADMIN: '/admin/super',
};

export const INITIAL_COMPARTMENTS = [
  'PSDM',
  'Adkeska',
  'Medkraf',
  'Medkom',
  'Relation',
  'Partnership',
  'Pengmas',
  'BUMH',
  'Pengbis',
  'Kompetisi',
] as const;
