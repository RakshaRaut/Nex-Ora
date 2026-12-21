import { describe, expect, it } from 'vitest';
import { clamp, formatCurrency, formatDate, formatNumber, formatPercent, initials, uid } from '@/lib/utils';
import { buildSearchIndex } from '@/data/demo';

describe('format helpers', () => {
  it('formats currency in full and compact forms', () => {
    expect(formatCurrency(1284500)).toBe('$1,284,500');
    expect(formatCurrency(1284500, { compact: true })).toBe('$1.3M');
    expect(formatCurrency(12.5, { cents: true })).toBe('$12.50');
  });

  it('formats numbers and percents', () => {
    expect(formatNumber(12345)).toBe('12,345');
    expect(formatPercent(12.4)).toBe('+12.4%');
    expect(formatPercent(-3.5)).toBe('-3.5%');
  });

  it('formats dates and returns a dash for invalid input', () => {
    expect(formatDate('2026-12-18', 'short')).toBe('Dec 18, 2026');
    expect(formatDate('2026-12-18', 'long')).toBe('December 18, 2026');
    expect(formatDate('2026-12-18', 'day')).toBe('Dec 18');
    expect(formatDate('not-a-date')).toBe('—');
  });
});

describe('misc helpers', () => {
  it('builds initials from a name', () => {
    expect(initials('Aarav Mehta')).toBe('AM');
    expect(initials('Liam O’Connor')).toBe('LO');
  });

  it('clamps values into range', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(-4, 0, 10)).toBe(0);
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('creates unique ids with a prefix', () => {
    const first = uid('row');
    const second = uid('row');
    expect(first).toMatch(/^row-/);
    expect(first).not.toBe(second);
  });
});

describe('search index', () => {
  it('includes every supported record group', () => {
    const index = buildSearchIndex();
    const groups = new Set(index.map((item) => item.group));
    expect(groups).toEqual(new Set(['Employees', 'Products', 'Customers', 'Suppliers', 'Orders', 'Invoices', 'Assets']));
    expect(index.length).toBeGreaterThan(20);
  });

  it('finds a product by SKU', () => {
    const product = buildSearchIndex().find((item) => item.subtitle.includes('PMP-CX-450'));
    expect(product?.href).toBe('/inventory?view=products');
  });
});
