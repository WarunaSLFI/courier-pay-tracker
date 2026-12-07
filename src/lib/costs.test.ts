import { describe, expect, test } from 'vitest';
import { costsToCsv } from './costs';
import { costSchema } from './schemas';

describe('costSchema', () => {
  const schema = costSchema('2026-12-07');
  const valid = { date: '2026-12-07', category: 'fuel', amount: '42.456', note: '  Neste  ' };

  test('accepts a cost and cleans it up', () => {
    expect(schema.parse(valid)).toEqual({
      date: '2026-12-07',
      category: 'fuel',
      amount: 42.46,
      reimbursed: false,
      note: 'Neste',
    });
    expect(schema.parse({ ...valid, reimbursed: 'on' }).reimbursed).toBe(true);
  });

  test.each([
    [{ date: '2026-12-08' }, 'The date cannot be in the future'],
    [{ date: '7.12.2026' }, 'Enter a valid date'],
    [{ category: 'holiday' }, 'Choose a category'],
    [{ amount: '0' }, 'The amount must be more than €0'],
    [{ amount: '-3' }, 'The amount must be more than €0'],
    [{ amount: 'ten' }, 'Enter the amount as a number, e.g. 12.40'],
    [{ amount: '5000.01' }, 'A cost can be at most €5000'],
  ])('rejects %j', (change, message) => {
    const result = schema.safeParse({ ...valid, ...change });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(message);
  });
});

describe('costsToCsv', () => {
  test('writes a header and one row per cost, oldest first', () => {
    const csv = costsToCsv([
      { date: '2026-12-05', category: 'parking', amount: 3, reimbursed: true, note: '' },
      { date: '2026-11-02', category: 'fuel', amount: 42.5, reimbursed: false, note: 'Neste, Hervanta' },
    ]);
    expect(csv).toBe(
      'date,category,amount_eur,reimbursed,note\r\n' +
        '2026-11-02,Fuel or charging,42.50,no,"Neste, Hervanta"\r\n' +
        '2026-12-05,Parking,3.00,yes,\r\n',
    );
  });

  test('quotes double quotes and defuses spreadsheet formulas in notes', () => {
    const csv = costsToCsv([
      { date: '2026-12-01', category: 'other', amount: 1, reimbursed: false, note: '=HYPERLINK("http://x")' },
      { date: '2026-12-02', category: 'other', amount: 1, reimbursed: false, note: 'Size "XL" bag' },
    ]);
    expect(csv).toContain(`,"'=HYPERLINK(""http://x"")"\r\n`);
    expect(csv).toContain(',"Size ""XL"" bag"\r\n');
  });
});
