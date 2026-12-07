import { describe, expect, test } from 'vitest';
import { shiftSchema } from './schemas';

// What the shift form sends: every value is a string.
const form = (overrides: Record<string, string> = {}) => ({
  jobId: 'job-1',
  startedAt: '2026-12-01T15:00:00.000Z',
  endedAt: '2026-12-01T19:00:00.000Z',
  km: '',
  pay: '',
  note: '',
  ...overrides,
});

const firstError = (input: Record<string, string>) => {
  const result = shiftSchema.safeParse(input);
  return result.success ? null : result.error.issues[0].message;
};

describe('shiftSchema: pay', () => {
  test('an empty pay field means no pay yet, not €0', () => {
    expect(shiftSchema.parse(form()).pay).toBeNull();
  });

  test('accepts zero for a shift with no orders', () => {
    expect(shiftSchema.parse(form({ pay: '0' })).pay).toBe(0);
  });

  test('reads decimals and rounds to cents', () => {
    expect(shiftSchema.parse(form({ pay: '64.5' })).pay).toBe(64.5);
    expect(shiftSchema.parse(form({ pay: '10.005' })).pay).toBe(10.01);
  });

  test('rejects negative, too large and non-numeric pay', () => {
    expect(firstError(form({ pay: '-1' }))).toBe('Pay cannot be negative');
    expect(firstError(form({ pay: '5000.01' }))).toBe('Pay can be at most €5000 for one shift');
    expect(firstError(form({ pay: 'abc' }))).toBe('Enter the pay as a number, e.g. 64.50');
  });
});

describe('shiftSchema: times', () => {
  test('the shift must end after it starts', () => {
    expect(firstError(form({ endedAt: '2026-12-01T14:00:00.000Z' }))).toBe('The shift must end after it starts');
  });

  test('a shift can be at most 16 hours', () => {
    expect(firstError(form({ endedAt: '2026-12-02T08:00:00.000Z' }))).toBe('A shift can be at most 16 hours');
  });
});
