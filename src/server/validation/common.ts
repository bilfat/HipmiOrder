import { z } from 'zod';
import { parseSafeHttpsUrl } from '@/lib/url';

export const nimSchema = z
  .string()
  .trim()
  .regex(/^\d{5,25}$/, 'NIM harus berupa 5–25 digit angka.');

export const optionalHttpsUrlSchema = z
  .string()
  .trim()
  .max(2048, 'URL maksimal 2.048 karakter.')
  .optional()
  .or(z.literal(''))
  .transform((val, ctx) => {
    if (!val) return null;
    const normalized = parseSafeHttpsUrl(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'URL harus menggunakan protokol https:// yang valid.',
      });
      return z.NEVER;
    }
    return normalized;
  });

export const requiredHttpsUrlSchema = z
  .string()
  .trim()
  .min(1, 'Link URL wajib diisi.')
  .max(2048, 'URL maksimal 2.048 karakter.')
  .transform((val, ctx) => {
    const normalized = parseSafeHttpsUrl(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'URL harus menggunakan protokol https:// yang valid.',
      });
      return z.NEVER;
    }
    return normalized;
  });

export const nimLookupSchema = z.object({
  nim: nimSchema,
});

export const honeypotFieldSchema = z.string().max(0, 'Permintaan tidak valid.').optional();
