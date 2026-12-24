# Cornerstone School — School Management System (LMS + ERP)

Phase 1 Foundation: Complete PostgreSQL + Prisma schema (all 3 phases), secure HTTP-only JWT authentication & RBAC, persistent volume upload storage, Dokploy Docker configuration, `WorkspaceShell` portal layouts, and the full 9-page Warm Academic Editorial public website.

## Tech Stack
- **Frontend:** React 19 + TypeScript + Tailwind CSS v4 + React Router + Lucide Icons
- **Backend:** Express + TypeScript (`server.ts`) + Zod validation + bcryptjs + HTTP-only signed JWT cookies + Multer local volume storage
- **Database (Production / Dokploy VPS):** PostgreSQL + Prisma ORM (`prisma/schema.prisma`, `prisma/seed.ts`)
- **Sandbox Preview Persistence:** Zero-config local JSON data engine (`src/server/store.ts`) mirroring the exact seeded dataset when PostgreSQL is not provisioned locally.

## Seeded Demo Login Credentials
| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Super Admin** | Dr. Eleanor Vance | `admin@cornerstoneschool.edu` | `Admin@Cornerstone2026` |
| **Sub-Admin** | Marcus Holloway | `registrar@cornerstoneschool.edu` | `Registrar@2026` |
| **Teacher** | Dr. Hannah Brooks | `dr.hannah.brooks@cornerstoneschool.edu` | `Teacher@2026` |
| **Teacher** | Tariq Mahmood | `mr.tariq.mahmood@cornerstoneschool.edu` | `Teacher@2026` |
| **Student (Sibling 1)** | Amina Farooq (`FAM-FAROOQ-2026`) | `amina.farooq@student.cornerstoneschool.edu` | `Student@2026` |
| **Student (Sibling 2)** | Zain Farooq (`FAM-FAROOQ-2026`) | `zain.farooq@student.cornerstoneschool.edu` | `Student@2026` |
| **Student** | Clara Bennett | `clara.bennett@student.cornerstoneschool.edu` | `Student@2026` |
| **Student** | Omar Siddiqui | `omar.siddiqui@student.cornerstoneschool.edu` | `Student@2026` |
| **Student** | Maya Lin | `maya.lin@student.cornerstoneschool.edu` | `Student@2026` |

## Local Development Setup
```bash
cp .env.example .env
npm install
npm run dev
```
The server starts on `http://localhost:3000` with `/api/health` active.

## Dokploy VPS Deployment (PostgreSQL + Prisma)
1. Provision a PostgreSQL service in Dokploy and set `DATABASE_URL`, `JWT_SECRET`, `UPLOAD_DIR=/app/uploads`, and `NEXT_PUBLIC_APP_URL` in Environment Variables.
2. Mount a persistent volume to `/app/uploads` so admission documents, gallery photos, and assignments survive redeployments.
3. Install Prisma packages (`npm install prisma @prisma/client`) and run migrations + seed in your Dokploy release command:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   npx prisma db seed
   ```
4. Dokploy builds using the included multi-stage `Dockerfile` and monitors `/api/health`.
