import { Module } from '@nestjs/common';
import { SmsController } from './sms.controller';
import { SmsService } from './sms.service';
import { PermissionsGuard } from '../../common/guards/permissions.guard';

@Module({
  controllers: [SmsController],
  providers: [SmsService, PermissionsGuard],
  exports: [SmsService],
})
export class SmsModule {}
