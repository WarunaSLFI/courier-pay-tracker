import 'server-only';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';

// DATABASE_URL may end with "?schema=name" so several apps can share one
// Postgres database, each in its own schema.
function createClient() {
  const url = new URL(process.env.DATABASE_URL ?? '');
  const schema = url.searchParams.get('schema') ?? undefined;
  url.searchParams.delete('schema');

  const adapter = new PrismaPg({ connectionString: url.toString() }, { schema });
  return new PrismaClient({ adapter });
}

// Reuse one client during development (hot reload would create many otherwise).
const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createClient> };

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
