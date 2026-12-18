import { z } from 'zod';
import { ADMIN_ROLES, BC_TIME_SLOTS, DESIGN_STATUSES } from '@/lib/constants';
import { isSlotInFutureWib } from '@/lib/time';
import { requiredHttpsUrlSchema } from './common';

export const updateMekrafAdminSchema = z
  .object({
    version: z.number().int().positive(),
    status: z.enum(DESIGN_STATUSES),
    hasilDesignUrl: z.string().trim().optional().nullable(),
    catatanAdmin: z
      .string()
      .trim()
      .max(2000, 'Catatan admin maksimal 2.000 karakter.')
      .optional()
      .nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.status === 'Selesai') {
      const parsed = requiredHttpsUrlSchema.safeParse(data.hasilDesignUrl ?? '');
      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['hasilDesignUrl'],
          message: parsed.error.issues[0]?.message ?? 'Link hasil desain HTTPS wajib diisi.',
        });
      }
    }
  });

export const decideBroadcastAdminSchema = z
  .object({
    version: z.number().int().positive(),
    action: z.enum(['ACC', 'Reschedule', 'Rejected', 'Published']),
    tanggalFinal: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal final tidak valid.')
      .optional()
      .nullable(),
    jamFinal: z.enum(BC_TIME_SLOTS).optional().nullable(),
    pesanKePengaju: z
      .string()
      .trim()
      .max(1000, 'Pesan ke pengaju maksimal 1.000 karakter.')
      .optional()
      .nullable(),
    catatanAdmin: z
      .string()
      .trim()
      .max(2000, 'Catatan admin maksimal 2.000 karakter.')
      .optional()
      .nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.action === 'Reschedule') {
      if (!data.tanggalFinal) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['tanggalFinal'],
          message: 'Tanggal baru wajib diisi untuk Reschedule.',
        });
      }
      if (!data.jamFinal) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['jamFinal'],
          message: 'Jam baru wajib dipilih untuk Reschedule.',
        });
      }
      if (data.tanggalFinal && data.jamFinal && !isSlotInFutureWib(data.tanggalFinal, data.jamFinal)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['jamFinal'],
          message: 'Jadwal pengganti harus di masa depan (WIB).',
        });
      }
      if (!data.pesanKePengaju || data.pesanKePengaju.trim().length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pesanKePengaju'],
          message: 'Alasan penyesuaian jadwal wajib diisi (min. 3 karakter).',
        });
      }
    }

    if (data.action === 'Rejected') {
      if (!data.pesanKePengaju || data.pesanKePengaju.trim().length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pesanKePengaju'],
          message: 'Alasan penolakan wajib diisi (min. 3 karakter).',
        });
      }
    }
  });

export const createAdminUserSchema = z.object({
  email: z.string().trim().email('Email tidak valid.').toLowerCase(),
  nama: z
    .string()
    .trim()
    .min(2, 'Nama minimal 2 karakter.')
    .max(150, 'Nama maksimal 150 karakter.'),
  role: z.enum(ADMIN_ROLES),
});

export const updateAdminUserSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(2, 'Nama minimal 2 karakter.')
    .max(150, 'Nama maksimal 150 karakter.'),
  role: z.enum(ADMIN_ROLES),
  active: z.boolean(),
});

export const kompartemenSchema = z.object({
  namaKompartemen: z
    .string()
    .trim()
    .min(2, 'Nama kompartemen minimal 2 karakter.')
    .max(150, 'Nama kompartemen maksimal 150 karakter.'),
  active: z.boolean().optional().default(true),
});

export const updateKompartemenSchema = z.object({
  namaKompartemen: z
    .string()
    .trim()
    .min(2, 'Nama kompartemen minimal 2 karakter.')
    .max(150, 'Nama kompartemen maksimal 150 karakter.')
    .optional(),
  active: z.boolean().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Masukkan email yang valid.').toLowerCase(),
  password: z.string().min(1, 'Password wajib diisi.'),
});
