# Going online (free)

| Piece | Where | Setup |
|---|---|---|
| Server (`server/`) | Render, free web service | `render.yaml` at the repository root: Render → New → Blueprint |
| Keep the server awake | Cloudflare Worker with a Cron Trigger | [`cloudflare-keepalive/worker.js`](cloudflare-keepalive/worker.js) |
| Email from your Gmail | Google Apps Script relay | [`gmail-relay/README.md`](gmail-relay/README.md) |
| Database | Prisma Postgres | `DATABASE_URL` |

## The database is never changed by a deploy

Render only starts the server. When the database needs the newer tables, run the
migrations once, on purpose, from a computer that has `DATABASE_URL` in `server/.env`:

```
cd server
npx prisma migrate status    # what is missing (changes nothing)
npx prisma migrate deploy    # adds what is missing; existing rows are kept
```

Until the database has every migration, the parts of the server that use the newer
tables (students, attendance, exams, …) answer with errors.
