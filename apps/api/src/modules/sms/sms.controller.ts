import { Body, Controller, Get, Put, Post, Query, UseGuards } from '@nestjs/common';
import { SmsService } from './sms.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import type { JwtPayload } from '@otoservis/types';

@Controller('sms')
@UseGuards(PermissionsGuard)
export class SmsController {
  constructor(private readonly smsService: SmsService) {}

  // NetGSM hesap bilgileri + mesaj şablonu (şifre maskelenmiş döner)
  @Get('config')
  async getConfig(@CurrentUser() user: JwtPayload) {
    return this.smsService.getConfig(user.tenantId);
  }

  @Put('config')
  async saveConfig(@CurrentUser() user: JwtPayload, @Body() body: any) {
    return this.smsService.saveConfig(user.tenantId, {
      usercode: typeof body?.usercode === 'string' ? body.usercode : undefined,
      password: typeof body?.password === 'string' && body.password.length > 0 ? body.password : undefined,
      senderTitle: typeof body?.senderTitle === 'string' ? body.senderTitle : undefined,
      template: typeof body?.template === 'string' ? body.template : undefined,
    });
  }

  // Kiracının aktif bakım türleri (filtre kutusu)
  @Get('maintenance-types')
  async maintenanceTypes(@CurrentUser() user: JwtPayload) {
    return this.smsService.listMaintenanceTypes(user.tenantId);
  }

  // Vadesi gelen bakım listesi + mesaj önizlemesi.
  //   ?maintenanceTypeId=  sadece o bakım türü
  //   ?scope=overdue|soon|all   gecikmiş / +yaklaşan / +yakın dönem
  @Get('maintenance-due')
  async maintenanceDue(@CurrentUser() user: JwtPayload, @Query() query: any) {
    const scopeRaw = typeof query?.scope === 'string' ? query.scope : '';
    const scope = (['overdue', 'soon', 'all'] as const).includes(scopeRaw as any)
      ? (scopeRaw as 'overdue' | 'soon' | 'all')
      : 'overdue';
    const maintenanceTypeId =
      typeof query?.maintenanceTypeId === 'string' && query.maintenanceTypeId
        ? query.maintenanceTypeId
        : undefined;
    return this.smsService.getMaintenanceDueList(user.tenantId, { scope, maintenanceTypeId });
  }

  // Seçili (veya seçim gelmezse tüm gecikmiş) araç/bakım türlerine SMS gönderir.
  @Post('maintenance-due/send')
  async sendMaintenanceDue(@CurrentUser() user: JwtPayload, @Body() body: any) {
    const items = Array.isArray(body?.items)
      ? body.items
          .filter((i: any) => i?.vehicleId && i?.maintenanceTypeId)
          .map((i: any) => ({ vehicleId: String(i.vehicleId), maintenanceTypeId: String(i.maintenanceTypeId) }))
      : undefined;
    return this.smsService.sendMaintenanceDue(user.tenantId, user.sub ?? null, items);
  }
}
