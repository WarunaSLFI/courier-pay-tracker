// Work cost categories and the CSV export. Pure functions, no database.

export const COST_CATEGORIES = {
  fuel: 'Fuel or charging',
  parking: 'Parking',
  phone: 'Phone and data',
  maintenance: 'Bike or car repairs',
  equipment: 'Equipment',
  other: 'Other',
} as const;

export type CostCategory = keyof typeof COST_CATEGORIES;

export const costCategoryKeys = Object.keys(COST_CATEGORIES) as [CostCategory, ...CostCategory[]];

export function costCategoryLabel(category: string): string {
  return COST_CATEGORIES[category as CostCategory] ?? category;
}

export type CsvCost = { date: string; category: string; amount: number; reimbursed: boolean; note: string };

/**
 * One CSV field. Quotes are doubled, and text that a spreadsheet would run as a formula
 * (starting with =, +, -, @ or a tab) gets a leading apostrophe, so a note can't run code.
 */
function csvField(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** The costs as CSV, oldest first, with a header row. Amounts use a dot and two decimals. */
export function costsToCsv(costs: CsvCost[]): string {
  const rows = [...costs]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((c) =>
      [c.date, costCategoryLabel(c.category), c.amount.toFixed(2), c.reimbursed ? 'yes' : 'no', c.note]
        .map(csvField)
        .join(','),
    );
  return ['date,category,amount_eur,reimbursed,note', ...rows].join('\r\n') + '\r\n';
}
