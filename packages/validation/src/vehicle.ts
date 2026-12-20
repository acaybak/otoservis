import { z } from 'zod';
import { omitEmptyFields } from './common';

// Boş alanlar (''/null) create şemasında düşürülür, bu yüzden required_error
// üzerinden Türkçe mesaj verilir: aksi halde "Required" (İngilizce) döner.
const vehicleBaseSchema = z.object({
  plate: z
    .string({ required_error: 'Plaka zorunludur.', invalid_type_error: 'Plaka zorunludur.' })
    .min(1, 'Plaka zorunludur.')
    .max(20, 'Plaka en fazla 20 karakter olabilir.'),
  brand: z.string().max(100).optional(),
  model: z.string().max(100).optional(),
  year: z.number().int().min(1900, 'Model yılı geçersiz.').max(2100, 'Model yılı geçersiz.').optional(),
  vin: z.string().max(17).optional(),
  engineNo: z.string().max(50).optional(),
  km: z.number().int().min(0).optional(),
  fuelType: z.enum(['GASOLINE', 'DIESEL', 'LPG', 'ELECTRIC', 'HYBRID']).optional(),
  transmission: z.enum(['MANUAL', 'AUTOMATIC', 'SEMI_AUTOMATIC']).optional(),
  color: z.string().max(50).optional(),
  notes: z.string().optional(),
  customerId: z.string({ required_error: 'Müşteri seçimi geçersiz.' }).uuid('Müşteri seçimi geçersiz.').optional(),
});

export const createVehicleSchema = omitEmptyFields(vehicleBaseSchema);

/**
 * Masaüstü sync push payload'ı (CREATE ve UPDATE aynı satır anlığıdır).
 * `null` düşürülür (alan hiç doldurulmamış), `''` korunur (kullanıcı alanı
 * temizledi → bulutta da temizlenmeli).
 */
export const syncVehicleSchema = omitEmptyFields(vehicleBaseSchema, { keepEmptyString: true });

export const updateVehicleSchema = z.object({
  plate: z.string().min(1).max(20).optional(),
  brand: z.string().max(100).nullable().optional(),
  model: z.string().max(100).nullable().optional(),
  year: z.number().int().min(1900).max(2100).nullable().optional(),
  vin: z.string().max(17).nullable().optional(),
  engineNo: z.string().max(50).nullable().optional(),
  km: z.number().int().min(0).nullable().optional(),
  fuelType: z.enum(['GASOLINE', 'DIESEL', 'LPG', 'ELECTRIC', 'HYBRID']).nullable().optional(),
  transmission: z.enum(['MANUAL', 'AUTOMATIC', 'SEMI_AUTOMATIC']).nullable().optional(),
  color: z.string().max(50).nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const vehicleSearchSchema = z.object({
  q: z.string().min(1).optional(),
  plate: z.string().optional(),
  brand: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(1000).default(20),
});

export type CreateVehicleDto = z.infer<typeof createVehicleSchema>;
export type SyncVehicleDto = z.infer<typeof syncVehicleSchema>;
export type UpdateVehicleDto = z.infer<typeof updateVehicleSchema>;
export type VehicleSearchDto = z.infer<typeof vehicleSearchSchema>;
