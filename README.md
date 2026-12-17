# TaskHub

Task management + real-time collaboration platform (Next.js App Router + Socket.IO + Prisma + MariaDB/MySQL).

## Stack
- Next.js 15 (App Router) + TypeScript
- Tailwind CSS + shadcn/ui + Lucide
- Prisma ORM (MariaDB/MySQL)
- Socket.IO (real-time chat)
- Zod + React Hook Form

## Local dev
1. Copy `.env.example` to `.env` and adjust `DATABASE_URL`.
2. Install & setup:
   ```bash
   npm install
   npx prisma generate
   npx prisma migrate deploy
   npm run db:seed
   ```
3. Run:
   ```bash
   npm run dev
   ```

## Production (aaPanel + MariaDB)
See `deploy/DEPLOY_TASKHUB_tasklist.ferryibnu.site.xlsx` (full) or `deploy/DEPLOY_RINGKAS_aaPanel_MariaDB.xlsx` (ringkas).
SQL:
- `deploy/taskhub_schema.sql` (schema)
- `deploy/taskhub_seed_admin.sql` (minimal admin seed)

Default admin (seed): `admin / Admin123!` (change after login).
