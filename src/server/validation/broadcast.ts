import { z } from 'zod';
import { BC_CATEGORIES, BC_TIME_SLOTS } from '@/lib/constants';
import { isSlotInFutureWib } from '@/lib/time';
import { honeypotFieldSchema, nimSchema, optionalHttpsUrlSchema } from './common';

export const createBroadcastSchema = z
  .object({
    namaPengirim: z
      .string()
      .trim()
      .min(2, 'Nama pengirim minimal 2 karakter.')
      .max(150, 'Nama pengirim maksimal 150 karakter.'),
    nim: nimSchema,
    namaEvent: z
      .string()
      .trim()
      .min(2, 'Nama proker/event minimal 2 karakter.')
      .max(200, 'Nama proker/event maksimal 200 karakter.'),
    jenisBc: z.enum(BC_CATEGORIES, {
      error: 'Pilih jenis broadcast yang valid.',
    }),
    tanggalRequest: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal publish tidak valid.'),
    jamRequest: z.enum(BC_TIME_SLOTS, {
      error: 'Pilih salah satu dari 5 slot waktu WIB.',
    }),
    urgent: z.boolean(),
    posterUrl: optionalHttpsUrlSchema,
    isiBc: z
      .string()
      .trim()
      .min(10, 'Isi broadcast minimal 10 karakter.')
      .max(5000, 'Isi broadcast maksimal 5.000 karakter.'),
    website: honeypotFieldSchema,
  })
  .superRefine((data, ctx) => {
    if (!isSlotInFutureWib(data.tanggalRequest, data.jamRequest)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['jamRequest'],
        message: 'Jadwal tanggal dan jam publish harus di masa depan (WIB).',
      });
    }
  });

export type CreateBroadcastInput = z.infer<typeof createBroadcastSchema>;
