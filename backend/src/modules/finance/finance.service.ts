import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class FinanceService {
  constructor(private prisma: PrismaService) {}

  async accounts(organizationId: string) {
    return this.prisma.account.findMany({ where: { organizationId }, orderBy: { code: 'asc' } });
  }

  async createAccount(organizationId: string, dto: { code: string; name: string; type: string }) {
    const allowed = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'];
    if (!allowed.includes(dto.type.toUpperCase())) throw new BadRequestException('Invalid account type');
    return this.prisma.account.create({ data: { organizationId, code: dto.code, name: dto.name, type: dto.type.toUpperCase() } });
  }

  async createJournal(organizationId: string, dto: { reference: string; description?: string; lines: Array<{ accountId: string; debit: string; credit: string }> }) {
    if (!dto.lines?.length) throw new BadRequestException('Journal entry requires at least one line');
    let debits = new Prisma.Decimal(0);
    let credits = new Prisma.Decimal(0);
    for (const line of dto.lines) {
      const debit = new Prisma.Decimal(line.debit || '0');
      const credit = new Prisma.Decimal(line.credit || '0');
      if (debit.isNegative() || credit.isNegative() || (!debit.isZero() && !credit.isZero())) {
        throw new BadRequestException('Each line must contain either a debit or a credit');
      }
      debits = debits.plus(debit);
      credits = credits.plus(credit);
    }
    if (!debits.equals(credits)) throw new BadRequestException('Journal entry is unbalanced');
    const accountCount = await this.prisma.account.count({ where: { organizationId, id: { in: dto.lines.map((l) => l.accountId) } } });
    if (accountCount !== dto.lines.map((l) => l.accountId).filter((v, i, a) => a.indexOf(v) === i).length) {
      throw new NotFoundException('One or more accounts were not found');
    }
    return this.prisma.journalEntry.create({
      data: {
        organizationId,
        reference: dto.reference,
        description: dto.description,
        status: 'POSTED',
        postedAt: new Date(),
        lines: {
          create: dto.lines.map((line) => ({
            accountId: line.accountId,
            debit: new Prisma.Decimal(line.debit || '0'),
            credit: new Prisma.Decimal(line.credit || '0'),
          })),
        },
      },
      include: { lines: { include: { account: true } } },
    });
  }

  async trialBalance(organizationId: string) {
    const accounts = await this.prisma.account.findMany({
      where: { organizationId },
      include: { lines: { include: { entry: true }, where: { entry: { organizationId, status: 'POSTED' } } } },
    });
    return accounts.map((account) => {
      let debit = new Prisma.Decimal(0);
      let credit = new Prisma.Decimal(0);
      for (const line of account.lines) {
        debit = debit.plus(line.debit);
        credit = credit.plus(line.credit);
      }
      return { accountId: account.id, code: account.code, name: account.name, debit, credit, balance: debit.minus(credit) };
    });
  }
}
