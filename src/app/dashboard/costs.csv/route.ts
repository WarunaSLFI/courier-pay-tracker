import { getCosts, getCurrentUser } from '@/lib/dal';
import { costsToCsv } from '@/lib/costs';
import { localDate } from '@/lib/hours';

/** GET /dashboard/costs.csv?year=2026: the signed-in user's costs for one year, as a CSV file. */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  const year = new URL(request.url).searchParams.get('year') ?? localDate(new Date()).slice(0, 4);
  if (!/^\d{4}$/.test(year)) return new Response('Choose a year like 2026', { status: 400 });

  const costs = await getCosts(user.id, `${year}-01-01`, `${Number(year) + 1}-01-01`);
  return new Response(costsToCsv(costs), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="work-costs-${year}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
