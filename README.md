# Education Desktop

Desktop app for running one or more schools: teachers, subjects, levels and
classes per school, with timetable generation and gap analysis on the roadmap.

**Stack:** Electron · React 18 · Redux Toolkit · Tailwind · Prisma 7 · PostgreSQL

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set `DATABASE_URL` to your PostgreSQL database.
3. Apply the database migrations and generate the Prisma client:
   ```bash
   npx prisma migrate deploy
   npx prisma generate
   ```
4. (Optional) Load demo data into a "Demo School":
   ```bash
   npm run seed
   ```
5. Start the app:
   ```bash
   npm run dev
   ```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Run the app with hot reload |
| `npm run build` | Type-check, bundle and package the installer (`release/`) |
| `npm run lint` | ESLint (zero warnings allowed) |
| `npm run seed` | Seed demo data |

## Project layout

```
electron/
  main.ts          app window + menu
  preload.ts       exposes window.api to the renderer
  api/             typed wrappers around ipcRenderer.invoke (one file per domain)
  ipc/             ipcMain handlers — all database access lives here
    scope.ts       school-scoping helpers (requireSchoolId, assertSameSchool)
  prisma.ts        Prisma client
prisma/
  schema.prisma    data model
  migrations/      SQL migrations
src/
  api/             Redux async thunks calling window.api
  redux/           store + slices
  hooks/           form/list hooks used by screens
  screens/ form/ components/
```

## Multi-school model

Every top-level record (teacher, subject, level, class, classroom, time slot,
timetable entry) belongs to a school. The active school is picked in the header
and every list/create call is scoped to it. Records from different schools can
never be linked together, and a school can only be deleted once it is empty.
