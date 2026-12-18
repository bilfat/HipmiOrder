import { z } from 'zod';
import { isDateOnOrAfterTodayWib } from '@/lib/time';
import { honeypotFieldSchema, nimSchema, optionalHttpsUrlSchema } from './common';

export const createMekrafSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter.')
    .max(150, 'Nama lengkap maksimal 150 karakter.'),
  nim: nimSchema,
  kompartemenId: z.string().uuid('Pilih kompartemen yang valid.'),
  namaEvent: z
    .string()
    .trim()
    .min(2, 'Nama event/proker minimal 2 karakter.')
    .max(200, 'Nama event/proker maksimal 200 karakter.'),
  deadline: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal deadline tidak valid.')
    .refine(
      (dateStr) => isDateOnOrAfterTodayWib(dateStr),
      'Deadline desain minimal hari ini (WIB).'
    ),
  referensiUrl: optionalHttpsUrlSchema,
  deskripsi: z
    .string()
    .trim()
    .min(10, 'Deskripsi/brief minimal 10 karakter.')
    .max(5000, 'Deskripsi/brief maksimal 5.000 karakter.'),
  website: honeypotFieldSchema,
});

export type CreateMekrafInput = z.infer<typeof createMekrafSchema>;
