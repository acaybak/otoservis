import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(1000).default(20),
});

export type PaginationDto = z.infer<typeof paginationSchema>;

/**
 * "Boş" istemci değerlerini, alan hiç gönderilmemiş gibi davranmaya çevirir.
 *
 * Web formları boş inputları '', Electron tarafı null olarak gönderebiliyor. Katı
 * `.optional()` alanlar (nullable olmayan) bu değerleri reddettiği için kayıt
 * isteği doğrulama hatasına düşüyordu; üstelik iki zod kopyası farklı olduğundan
 * hata 400 değil 500 olarak görünüyordu.
 *
 * `keepEmptyString: true` → '' korunur: UPDATE ve push payloadlarında '' "alanı
 * temizle" anlamına gelir, düşürülürse bulutta eski değer taşınmaya devam eder.
 */
export function omitEmptyFields<T extends z.ZodTypeAny>(
  schema: T,
  options: { keepEmptyString?: boolean } = {},
) {
  return z.preprocess((value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
    const cleaned: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val === null || val === undefined) continue;
      if (val === '' && !options.keepEmptyString) continue;
      cleaned[key] = val;
    }
    return cleaned;
  }, schema);
}
