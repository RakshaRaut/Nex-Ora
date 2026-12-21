import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrganizationId } from '../../common/decorators/organization.decorator';
import { OrganizationGuard } from '../../common/guards/organization.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { FinanceService } from './finance.service';

@ApiTags('Finance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganizationGuard)
@Controller('finance')
export class FinanceController {
  constructor(private finance: FinanceService) {}
  @Get('accounts')
  accounts(@OrganizationId() organizationId: string) {
    return this.finance.accounts(organizationId).then((data) => ({ success: true, data }));
  }
  @Post('accounts')
  createAccount(@OrganizationId() organizationId: string, @Body() dto: any) {
    return this.finance.createAccount(organizationId, dto).then((data) => ({ success: true, data }));
  }
  @Post('journal-entries')
  createJournal(@OrganizationId() organizationId: string, @Body() dto: any) {
    return this.finance.createJournal(organizationId, dto).then((data) => ({ success: true, data }));
  }
  @Get('reports/trial-balance')
  trialBalance(@OrganizationId() organizationId: string) {
    return this.finance.trialBalance(organizationId).then((data) => ({ success: true, data }));
  }
}
