import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { FinanceService } from './finance.service';

describe('FinanceService', () => {
  it('rejects unbalanced journal entries', async () => {
    const prisma = {
      account: { count: jest.fn().mockResolvedValue(1) },
      journalEntry: { create: jest.fn() },
    };
    const service = new FinanceService(prisma as any);

    await expect(
      service.createJournal('org-1', {
        reference: 'JE-1',
        lines: [
          { accountId: 'account-1', debit: '100', credit: '0' },
          { accountId: 'account-1', debit: '0', credit: '90' },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
