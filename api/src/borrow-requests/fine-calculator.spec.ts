import { describe, expect, it } from 'vitest';
import { calculateFine } from './fine-calculator.js';

describe('calculateFine', () => {
  it('returns 0 when returned on time', () => {
    const due = new Date('2026-01-10T00:00:00Z');
    const returned = new Date('2026-01-10T00:00:00Z');
    expect(calculateFine(due, returned)).toBe(0);
  });

  it('returns 0 when returned early', () => {
    const due = new Date('2026-01-10T00:00:00Z');
    const returned = new Date('2026-01-08T00:00:00Z');
    expect(calculateFine(due, returned)).toBe(0);
  });

  it('charges for each day late', () => {
    const due = new Date('2026-01-10T00:00:00Z');
    const returned = new Date('2026-01-13T00:00:00Z');
    expect(calculateFine(due, returned)).toBe(30);
  });

  it('charges a full day for a partial day late', () => {
    const due = new Date('2026-01-10T00:00:00Z');
    const returned = new Date('2026-01-10T01:00:00Z');
    expect(calculateFine(due, returned)).toBe(10);
  });

  it('uses a custom daily rate', () => {
    const due = new Date('2026-01-10T00:00:00Z');
    const returned = new Date('2026-01-12T00:00:00Z');
    expect(calculateFine(due, returned, 25)).toBe(50);
  });
});