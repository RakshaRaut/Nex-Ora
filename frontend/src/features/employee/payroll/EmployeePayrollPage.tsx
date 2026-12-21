import { useState } from 'react';
import { Banknote, CalendarClock, Download, ReceiptText, ShieldAlert, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/utils';
import { PageHeader } from '@/components/common';
import { Button, Drawer, EmptyState, Skeleton } from '@/components/ui/primitives';
import { DataTable, InfoRow, StatTile, type Column } from '@/components/ui/table';
import { usePayrollOverview, usePayslip, usePayslips } from '../hooks/useEmployeeData';
import { employeeErrorMessage } from '../services/errors';
import { DEFAULT_EMPLOYEE_PERMISSIONS } from '../permissions';
import { PageSkeleton, PaymentStatusBadge, QueryError } from '../components/shared';
import { formatDateLong, formatDateShort } from '../lib/dates';
import type { Payslip } from '../types';

export function EmployeePayrollPage() {
  const permissions = DEFAULT_EMPLOYEE_PERMISSIONS;
  const overview = usePayrollOverview();
  const payslips = usePayslips();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const payslip = usePayslip(selectedId);

  if (!permissions.viewPayroll) {
    return (
      <div className="animate-fade-up">
        <PageHeader title="My Payroll" description="Payslips and salary details." />
        <div className="surface-card">
          <EmptyState
            icon={<ShieldAlert className="h-5 w-5" aria-hidden="true" />}
            title="Payroll access is restricted"
            description="Your account does not have permission to view payroll information. Contact People Operations if you need access."
          />
        </div>
      </div>
    );
  }

  if (overview.isLoading || payslips.isLoading) return <PageSkeleton cards={4} />;
  if (overview.isError || payslips.isError || !overview.data || !payslips.data) {
    return (
      <QueryError
        message={employeeErrorMessage(overview.error ?? payslips.error)}
        onRetry={() => {
          void overview.refetch();
          void payslips.refetch();
        }}
      />
    );
  }

  const data = overview.data;
  const slips = [...payslips.data].sort((a, b) => b.periodStart.localeCompare(a.periodStart));

  const downloadPayslip = (slip: Payslip) => {
    const lines = [
      `Nexora — Payslip ${slip.period}`,
      `Employee ID: ${slip.employeeId}`,
      `Period: ${formatDateShort(slip.periodStart)} – ${formatDateShort(slip.periodEnd)}`,
      `Payment date: ${formatDateShort(slip.paymentDate)}`,
      `Status: ${slip.status}`,
      '',
      'EARNINGS',
      `Basic salary: ${formatCurrency(slip.basic, { cents: true })}`,
      ...slip.allowances.map((line) => `${line.label}: ${formatCurrency(line.amount, { cents: true })}`),
      `Bonuses: ${formatCurrency(slip.bonuses, { cents: true })}`,
      `Other earnings: ${formatCurrency(slip.otherEarnings, { cents: true })}`,
      `Gross pay: ${formatCurrency(slip.gross, { cents: true })}`,
      '',
      'DEDUCTIONS',
      ...slip.deductions.map((line) => `${line.label}: ${formatCurrency(line.amount, { cents: true })}`),
      `Total deductions: ${formatCurrency(slip.totalDeductions, { cents: true })}`,
      '',
      `NET PAY: ${formatCurrency(slip.net, { cents: true })}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `payslip-${slip.id}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    toast.success('Payslip downloaded', { description: `${slip.period} · ${slip.id}` });
  };

  const columns: Column<Payslip>[] = [
    {
      key: 'period',
      header: 'Period',
      sortValue: (row) => row.periodStart,
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.period}</p>
          <p className="mt-0.5 font-mono text-[10px] text-faint">{row.id}</p>
        </div>
      ),
    },
    {
      key: 'paymentDate',
      header: 'Payment date',
      sortValue: (row) => row.paymentDate,
      render: (row) => formatDateShort(row.paymentDate),
    },
    {
      key: 'gross',
      header: 'Gross',
      align: 'right',
      sortValue: (row) => row.gross,
      render: (row) => <span className="num">{formatCurrency(row.gross)}</span>,
    },
    {
      key: 'deductions',
      header: 'Deductions',
      align: 'right',
      sortValue: (row) => row.totalDeductions,
      render: (row) => <span className="num text-muted">{formatCurrency(row.totalDeductions)}</span>,
    },
    {
      key: 'net',
      header: 'Net pay',
      align: 'right',
      sortValue: (row) => row.net,
      render: (row) => <span className="num font-semibold text-ink">{formatCurrency(row.net)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (row) => row.status,
      render: (row) => <PaymentStatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <Button
          variant="secondary"
          size="sm"
          onClick={(event) => {
            event.stopPropagation();
            setSelectedId(row.id);
          }}
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" /> Compensation
          </>
        }
        title="My Payroll"
        description="Your salary structure, year-to-date totals and monthly payslips. Figures are calculated on the server and visible only to you."
      />

      <section className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile
          label="Basic salary"
          value={formatCurrency(data.basicSalary)}
          hint="Per month"
          icon={<Wallet className="h-4 w-4" aria-hidden="true" />}
          tone="accent"
        />
        <StatTile
          label="Total allowances"
          value={formatCurrency(data.totalAllowances)}
          hint={`Gross monthly: ${formatCurrency(data.grossMonthly)}`}
          icon={<Banknote className="h-4 w-4" aria-hidden="true" />}
          tone="success"
        />
        <StatTile
          label="Next payroll"
          value={formatDateShort(data.nextPayrollDate)}
          hint={`Current status: ${data.paymentStatus}`}
          icon={<CalendarClock className="h-4 w-4" aria-hidden="true" />}
          tone="info"
        />
        <StatTile
          label="YTD earnings"
          value={formatCurrency(data.ytdEarnings)}
          hint={`YTD deductions: ${formatCurrency(data.ytdDeductions)}`}
          icon={<ReceiptText className="h-4 w-4" aria-hidden="true" />}
          tone="warning"
        />
      </section>

      <section>
        <div className="mb-3">
          <p className="eyebrow">Payslips</p>
          <h2 className="mt-1 text-[16px] font-semibold tracking-[-0.02em] text-ink">Monthly statements</h2>
        </div>
        <DataTable
          rows={slips}
          columns={columns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.id} ${row.period} ${row.status}`}
          placeholder="Search by period or status…"
          pageSize={8}
          onRowClick={(row) => setSelectedId(row.id)}
          initialSort={{ key: 'period', direction: 'desc' }}
          emptyTitle="No payslips yet"
          emptyDescription="Your payslips appear here after each monthly payroll run."
        />
      </section>

      <Drawer
        open={selectedId !== null}
        onClose={() => setSelectedId(null)}
        eyebrow={payslip.data?.id ?? 'Payslip'}
        title={payslip.data ? `Payslip · ${payslip.data.period}` : 'Payslip details'}
        footer={
          payslip.data ? (
            <Button variant="primary" onClick={() => downloadPayslip(payslip.data as Payslip)}>
              <Download className="h-4 w-4" aria-hidden="true" /> Download statement
            </Button>
          ) : undefined
        }
      >
        {payslip.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 rounded-2xl" />
            <Skeleton className="h-40 rounded-2xl" />
            <Skeleton className="h-40 rounded-2xl" />
          </div>
        ) : payslip.isError || !payslip.data ? (
          <QueryError message={employeeErrorMessage(payslip.error)} onRetry={() => void payslip.refetch()} />
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[12px] text-muted">Payment date</p>
                <p className="text-[13.5px] font-medium text-ink">{formatDateLong(payslip.data.paymentDate)}</p>
              </div>
              <PaymentStatusBadge status={payslip.data.status} />
            </div>

            <dl>
              <InfoRow label="Employee ID">
                <span className="font-mono">{payslip.data.employeeId}</span>
              </InfoRow>
              <InfoRow label="Pay period">
                {formatDateShort(payslip.data.periodStart)} – {formatDateShort(payslip.data.periodEnd)}
              </InfoRow>
              <InfoRow label="Gross pay">{formatCurrency(payslip.data.gross, { cents: true })}</InfoRow>
              <InfoRow label="Total deductions">{formatCurrency(payslip.data.totalDeductions, { cents: true })}</InfoRow>
            </dl>

            <div className="rounded-2xl border border-line bg-surface-2/60 p-4">
              <p className="eyebrow mb-2">Earnings</p>
              <dl>
                <InfoRow label="Basic salary">{formatCurrency(payslip.data.basic, { cents: true })}</InfoRow>
                {payslip.data.allowances.map((line) => (
                  <InfoRow key={line.label} label={line.label}>
                    {formatCurrency(line.amount, { cents: true })}
                  </InfoRow>
                ))}
                {payslip.data.bonuses > 0 ? (
                  <InfoRow label="Bonuses">{formatCurrency(payslip.data.bonuses, { cents: true })}</InfoRow>
                ) : null}
                {payslip.data.otherEarnings > 0 ? (
                  <InfoRow label="Other earnings">{formatCurrency(payslip.data.otherEarnings, { cents: true })}</InfoRow>
                ) : null}
                <InfoRow label="Gross pay">{formatCurrency(payslip.data.gross, { cents: true })}</InfoRow>
              </dl>
            </div>

            <div className="rounded-2xl border border-line bg-surface-2/60 p-4">
              <p className="eyebrow mb-2">Deductions</p>
              <dl>
                {payslip.data.deductions.map((line) => (
                  <InfoRow key={line.label} label={line.label}>
                    {formatCurrency(line.amount, { cents: true })}
                  </InfoRow>
                ))}
                <InfoRow label="Total deductions">{formatCurrency(payslip.data.totalDeductions, { cents: true })}</InfoRow>
              </dl>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl bg-accent-soft px-4 py-3.5">
              <span className="text-[13px] font-semibold text-accent">Net pay</span>
              <span className="num text-[20px] font-semibold text-accent">
                {formatCurrency(payslip.data.net, { cents: true })}
              </span>
            </div>

            <p className="rounded-xl bg-surface-2 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted">
              If a payslip line looks wrong, raise a Payroll request from Help and Support.
            </p>
          </div>
        )}
      </Drawer>
    </div>
  );
}
