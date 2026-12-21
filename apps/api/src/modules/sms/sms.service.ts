import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

// =============================================================================
// BAKIM HATIRLATMA SMS (NetGSM)
// -----------------------------------------------------------------------------
// Müşterilerin ve araçlarının bakım periyotları (VehicleMaintenance +
// MaintenanceType + Vehicle.km) üzerinden "vadesi geçmiş" (OVERDUE) araçları
// bulur ve ilgili müşteriye NetGSM ile SMS gönderir.
//
// - Kiracı bazlı hesap bilgileri TenantSetting (key: "sms.netgsm") içinde tutulur.
// - Her gönderim AuditLog'a yazılır (migration gerektirmez).
// - NetGSM "bireysel gönderim" GET API'si kullanılır: yalnızca kullanıcı kodu,
//   şifre ve gönderen adı yeterlidir. endpoint/payload değişirse yalnızca
//   sendOne() metodu güncellenmelidir.
// =============================================================================

export interface SmsConfigDto {
  configured: boolean;
  usercode: string;
  senderTitle: string;
  template: string;
  hasPassword: boolean;
}

export type MaintenanceStatus = 'OVERDUE' | 'DUE_SOON' | 'UPCOMING';

export interface DueListOptions {
  // Belirli bir bakım türüne (örn. "Yağ Bakımı") göre daralt.
  maintenanceTypeId?: string;
  // overdue: sadece vadesi geçenler, soon: geçenler + yaklaşanlar, all: + yakın dönem.
  scope?: 'overdue' | 'soon' | 'all';
}

export interface MaintenanceTypeOption {
  id: string;
  name: string;
}

export interface MaintenanceDueItem {
  // Araç + bakım türü birleşik anahtarı (seçim/gönderim için).
  key: string;
  vehicleId: string;
  maintenanceTypeId: string;
  status: MaintenanceStatus;
  customerId: string | null;
  customerName: string;
  phone: string | null;
  hasPhone: boolean;
  plate: string;
  brand: string | null;
  model: string | null;
  maintenanceTypeName: string;
  nextDueDate: string | null;
  nextDueKm: number | null;
  overdueKm: number | null;
  overdueDays: number | null;
  daysRemaining: number | null;
  kmRemaining: number | null;
  message: string;
}

interface NetGsmSettings {
  usercode?: string;
  password?: string;
  senderTitle?: string;
  template?: string;
}

const SETTING_KEY = 'sms.netgsm';
const NETGSM_SEND_URL = 'https://api.netgsm.com.tr/sms/send/get/';
const DEFAULT_TEMPLATE =
  'Sayın {musteri}, {plaka} plakalı aracınızın {bakim} bakımı gecikmiştir. Randevu için bizi arayın. {servis}';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  constructor(private readonly prisma: PrismaService) {}

  // -------------------------------------------------------------------------
  // AYARLAR (TenantSetting)
  // -------------------------------------------------------------------------

  async getConfig(tenantId: string): Promise<SmsConfigDto> {
    const s = await this.getRawSettings(tenantId);
    return {
      configured: Boolean(s.usercode && s.password && s.senderTitle),
      usercode: s.usercode || '',
      senderTitle: s.senderTitle || '',
      template: s.template || DEFAULT_TEMPLATE,
      hasPassword: Boolean(s.password),
    };
  }

  async saveConfig(
    tenantId: string,
    data: { usercode?: string; password?: string; senderTitle?: string; template?: string },
  ): Promise<SmsConfigDto> {
    const existing = await this.getRawSettings(tenantId);
    const next: NetGsmSettings = {
      usercode: data.usercode?.trim() ?? existing.usercode,
      senderTitle: data.senderTitle?.trim() ?? existing.senderTitle,
      template: (data.template ?? existing.template ?? '').trim() || DEFAULT_TEMPLATE,
      // Boş şifre gönderilirse mevcut değer korunur.
      password: data.password ? data.password : existing.password,
    };

    await this.prisma.tenantSetting.upsert({
      where: { tenantId_key: { tenantId, key: SETTING_KEY } },
      update: { value: next as any },
      create: { tenantId, key: SETTING_KEY, value: next as any },
    });

    return this.getConfig(tenantId);
  }

  private async getRawSettings(tenantId: string): Promise<NetGsmSettings> {
    const row = await this.prisma.tenantSetting.findFirst({
      where: { tenantId, key: SETTING_KEY },
    });
    return (row?.value as NetGsmSettings) || {};
  }

  // -------------------------------------------------------------------------
  // VADESİ GEÇMİŞ BAKIM LİSTESİ
  // -------------------------------------------------------------------------

  // Kiracının aktif bakım türleri (filtre kutusu için).
  async listMaintenanceTypes(tenantId: string): Promise<MaintenanceTypeOption[]> {
    const rows = await this.prisma.maintenanceType.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    return rows;
  }

  async getMaintenanceDueList(
    tenantId: string,
    opts: DueListOptions = {},
  ): Promise<MaintenanceDueItem[]> {
    const scope = opts.scope || 'overdue';
    const allowed: Record<string, MaintenanceStatus[]> = {
      overdue: ['OVERDUE'],
      soon: ['OVERDUE', 'DUE_SOON'],
      all: ['OVERDUE', 'DUE_SOON', 'UPCOMING'],
    };
    const accept = new Set<string>(allowed[scope] || allowed.overdue);

    const where: any = {
      tenantId,
      OR: [{ lastKm: { not: null } }, { lastDate: { not: null } }],
    };
    if (opts.maintenanceTypeId) where.maintenanceTypeId = opts.maintenanceTypeId;

    const [tenant, rows] = await Promise.all([
      this.prisma.tenant.findUnique({ where: { id: tenantId }, select: { name: true } }),
      this.prisma.vehicleMaintenance.findMany({
        where,
        include: {
          maintenanceType: { select: { id: true, name: true, intervalKm: true, intervalDays: true } },
          vehicle: {
            select: {
              id: true,
              plate: true,
              brand: true,
              model: true,
              km: true,
              vehicleOwners: {
                include: { customer: { select: { id: true, firstName: true, lastName: true, phone: true } } },
                take: 1,
              },
            },
          },
        },
      }),
    ]);

    const config = await this.getRawSettings(tenantId);
    const template = (config.template || DEFAULT_TEMPLATE).trim() || DEFAULT_TEMPLATE;
    const now = Date.now();

    // Araç başına birden fazla bakım türü ayrı birer satır olarak döner; böylece
    // firma örneğin yalnızca "Yağ Bakımı" vadesi gelenleri seçebilir.
    const out: MaintenanceDueItem[] = [];

    for (const row of rows) {
      const v = row.vehicle;
      const type = row.maintenanceType;
      if (!v || !type) continue;

      const intervalKm = row.intervalKm ?? type.intervalKm ?? null;
      const intervalDays = row.intervalDays ?? type.intervalDays ?? null;

      // public.service ile birebir aynı vade hesabı
      const currentKm = v.km ?? row.lastKm ?? 0;
      const nextDueKm = row.lastKm != null && intervalKm != null ? row.lastKm + intervalKm : null;
      const nextDueDate =
        row.lastDate && intervalDays != null
          ? new Date(row.lastDate.getTime() + intervalDays * 86400000)
          : null;
      const kmRemaining = nextDueKm != null ? nextDueKm - currentKm : null;
      const daysRemaining = nextDueDate ? Math.ceil((nextDueDate.getTime() - now) / 86400000) : null;

      let status: MaintenanceStatus | 'OK' = 'OK';
      if ((kmRemaining !== null && kmRemaining <= 0) || (daysRemaining !== null && daysRemaining <= 0)) {
        status = 'OVERDUE';
      } else if ((kmRemaining !== null && kmRemaining <= 1000) || (daysRemaining !== null && daysRemaining <= 7)) {
        status = 'DUE_SOON';
      } else if ((kmRemaining !== null && kmRemaining <= 5000) || (daysRemaining !== null && daysRemaining <= 30)) {
        status = 'UPCOMING';
      }

      if (!accept.has(status)) continue;

      const customer = v.vehicleOwners?.[0]?.customer ?? null;
      const normalizedPhone = this.normalizeTrPhone(customer?.phone);
      const customerName = customer
        ? `${customer.firstName || ''} ${customer.lastName || ''}`.trim()
        : 'Değerli Müşterimiz';

      out.push({
        key: `${v.id}__${type.id}`,
        vehicleId: v.id,
        maintenanceTypeId: type.id,
        status: status as MaintenanceStatus,
        customerId: customer?.id ?? null,
        customerName,
        phone: normalizedPhone,
        hasPhone: Boolean(normalizedPhone),
        plate: v.plate,
        brand: v.brand ?? null,
        model: v.model ?? null,
        maintenanceTypeName: type.name || 'periyodik bakım',
        nextDueDate: nextDueDate ? nextDueDate.toISOString() : null,
        nextDueKm,
        overdueKm: kmRemaining !== null && kmRemaining < 0 ? Math.abs(kmRemaining) : null,
        overdueDays: daysRemaining !== null && daysRemaining < 0 ? Math.abs(daysRemaining) : null,
        daysRemaining,
        kmRemaining,
        message: this.renderTemplate(template, {
          musteri: customerName.split(' ')[0] || customerName,
          ad: customer?.firstName || 'Müşterimiz',
          plaka: v.plate,
          marka: v.brand || '',
          model: v.model || '',
          bakim: type.name || 'periyodik bakım',
          tarih: nextDueDate ? this.formatDateTr(nextDueDate) : '',
          km: nextDueKm != null ? nextDueKm.toLocaleString('tr-TR') : '',
          servis: tenant?.name || 'Servisimiz',
        }),
      });
    }

    // En acilden (gecikmiş) başlayıp yaklaşanlara doğru sırala.
    const rank: Record<string, number> = { OVERDUE: 0, DUE_SOON: 1, UPCOMING: 2, OK: 3 };
    out.sort((a, b) => {
      const r = rank[a.status] - rank[b.status];
      if (r !== 0) return r;
      return (b.overdueDays ?? 0) + (b.overdueKm ?? 0) - ((a.overdueDays ?? 0) + (a.overdueKm ?? 0));
    });

    return out;
  }

  // -------------------------------------------------------------------------
  // GÖNDERİM
  // -------------------------------------------------------------------------

  async sendMaintenanceDue(
    tenantId: string,
    userId: string | null,
    items?: { vehicleId: string; maintenanceTypeId: string }[],
  ): Promise<{ total: number; success: number; failed: number; skipped: number; results: any[] }> {
    const settings = await this.getRawSettings(tenantId);
    if (!settings.usercode || !settings.password || !settings.senderTitle) {
      throw new BadRequestException(
        'NetGSM hesap bilgileri eksik. Önce SMS ayarlarında kullanıcı kodu, şifre ve gönderen adını kaydedin.',
      );
    }

    // Tüm kapsamı çekip seçilen (araç + bakım türü) anahtarlarıyla eşleştir.
    const due = await this.getMaintenanceDueList(tenantId, { scope: 'all' });
    let chosen: MaintenanceDueItem[];
    if (Array.isArray(items) && items.length > 0) {
      const set = new Set(items.map((i) => `${i.vehicleId}__${i.maintenanceTypeId}`));
      chosen = due.filter((d) => set.has(d.key));
    } else {
      // Geriye uyum: seçim gelmezse tüm gecikmiş bakım türleri gönderilir.
      chosen = due.filter((d) => d.status === 'OVERDUE');
    }

    // Aynı kişiye aynı metinle mükerrer SMS atmamak için telefon+mesaj bazında tekle.
    const seen = new Set<string>();
    const sendable: MaintenanceDueItem[] = [];
    let skipped = 0;
    for (const item of chosen) {
      if (!item.hasPhone) {
        skipped += 1;
        continue;
      }
      const dedupKey = `${item.phone}__${item.message}`;
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);
      sendable.push(item);
    }

    const results: any[] = [];
    let success = 0;
    let failed = 0;

    for (const item of sendable) {
      const r = await this.sendOne(settings, item.phone as string, item.message);
      if (r.ok) success += 1;
      else failed += 1;

      // Yardımcı kayıt: audit yazımı gönderimi asla bozmamalı.
      try {
        await this.prisma.auditLog.create({
          data: {
            tenantId,
            userId: userId || null,
            action: 'SMS_SENT',
            entity: 'VEHICLE',
            entityId: item.vehicleId,
            newValue: {
              provider: 'netgsm',
              ok: r.ok,
              code: r.code,
              phone: item.phone,
              customerId: item.customerId,
              maintenanceTypeId: item.maintenanceTypeId,
              maintenanceTypeName: item.maintenanceTypeName,
              message: item.message,
            } as any,
          },
        });
      } catch (err) {
        this.logger.warn(`SMS audit kaydı yazılamadı (araç ${item.vehicleId}): ${(err as Error).message}`);
      }

      results.push({
        key: item.key,
        vehicleId: item.vehicleId,
        plate: item.plate,
        maintenanceTypeName: item.maintenanceTypeName,
        customerName: item.customerName,
        phone: item.phone,
        ok: r.ok,
        code: r.code,
        error: r.ok ? undefined : r.raw || this.mapNetGsmError(r.code),
      });
    }

    return { total: chosen.length, success, failed, skipped, results };
  }

  private async sendOne(
    settings: NetGsmSettings,
    receiver: string,
    text: string,
  ): Promise<{ ok: boolean; code?: string; raw?: string }> {
    const url = new URL(NETGSM_SEND_URL);
    url.searchParams.set('usercode', settings.usercode as string);
    url.searchParams.set('password', settings.password as string);
    url.searchParams.set('title', settings.senderTitle as string);
    url.searchParams.set('text', text);
    url.searchParams.set('receiver', receiver);
    url.searchParams.set('class', '1');
    url.searchParams.set('personalinfo', '0');

    try {
      const res = await fetch(url.toString());
      const body = (await res.text()).trim();
      const ok = body.toUpperCase().startsWith('SUCCESS');
      if (!ok) {
        this.logger.warn(`NetGSM gönderim hatası: ${body}`);
        // NetGSM hata gövdesi genelde "51", "52" gibi bir koddur.
        const codeMatch = body.match(/\d+/);
        return { ok: false, code: codeMatch ? codeMatch[0] : undefined, raw: body };
      }
      return { ok: true, raw: body };
    } catch (err) {
      this.logger.error(`NetGSM istek hatası: ${(err as Error).message}`);
      return { ok: false, raw: 'NetGSM sunucusuna ulaşılamadı' };
    }
  }

  // -------------------------------------------------------------------------
  // YARDIMCILAR
  // -------------------------------------------------------------------------

  private normalizeTrPhone(raw?: string | null): string | null {
    if (!raw) return null;
    let digits = String(raw).replace(/\D/g, '');
    if (!digits) return null;
    if (digits.startsWith('90')) digits = digits.slice(2);
    if (digits.startsWith('0')) digits = digits.slice(1);
    return digits.length >= 10 ? digits : null;
  }

  private formatDateTr(d: Date): string {
    return d.toLocaleDateString('tr-TR');
  }

  private renderTemplate(template: string, vars: Record<string, string>): string {
    let out = template;
    for (const [key, value] of Object.entries(vars)) {
      out = out.split(`{${key}}`).join(value ?? '');
    }
    // Uzun SMS'i engel olmak için azami 500 karakter.
    return out.slice(0, 500).trim();
  }

  private mapNetGsmError(code?: string): string {
    switch (code) {
      case '51':
        return 'Geçersiz kullanıcı kodu veya şifre.';
      case '52':
        return 'Mesaj metni eksik.';
      case '53':
        return 'Geçersiz mesaj tipi.';
      case '61':
        return 'Alıcı bulunamadı (telefon numarası geçersiz).';
      case '71':
        return 'Yetersiz bakiye veya gönderim limiti aşıldı.';
      default:
        return code ? `NetGSM hatası (kod: ${code}).` : 'Mesaj gönderilemedi.';
    }
  }
}
