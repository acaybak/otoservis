import { Body, Controller, Get, Put, Post, UseGuards } from '@nestjs/common';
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

  // Bakım vadesi geçmiş (OVERDUE) araç/müşteri listesi + mesaj önizlemesi
  @Get('maintenance-due')
  async maintenanceDue(@CurrentUser() user: JwtPayload) {
    return this.smsService.getMaintenanceDueList(user.tenantId);
  }

  // Seçili (veya tüm) gecikmiş araçlara SMS gönderir
  @Post('maintenance-due/send')
  async sendMaintenanceDue(@CurrentUser() user: JwtPayload, @Body() body: any) {
    const vehicleIds = Array.isArray(body?.vehicleIds) ? body.vehicleIds : undefined;
    return this.smsService.sendMaintenanceDue(user.tenantId, user.sub ?? null, vehicleIds);
  }
}
