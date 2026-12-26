# HireFlow demo seed (demo-seed branch only)

Idempotent demo data for the AI-shortlisting demo: one published
**Backend Developer (Node.js)** job (`DEMO-BE-NODE-001`) in the seeded
**HireFlow Demo** org, 6 invented demo candidates (`@hireflow.test`)
with applications, expected rule scores 94 / 83 / 69 / 47 / 27 / 4.

This folder exists only on the `demo-seed` branch of the fork
(`smsamiulhasansaim/HireFlow-Backend`). It is not part of the `samiul`
branch or PR #3.

## Render startup (recommended route)

Point the Render service at branch `demo-seed` and set:

- Build Command: `npm ci --include=dev && npx prisma migrate deploy && npm run build`
- Start Command: `node dist/prisma/seed.js && node demo-seed/seed-demo-data.mjs && node dist/src/server.js`

`dist/prisma/seed.js` is `prisma/seed.ts` compiled by the build; it
creates/resets the HireFlow Demo org and role accounts
(`recruiter@hireflow.test` etc.). `seed-demo-data.mjs` then upserts the
demo job/candidates/applications and resets those 6 applications to
APPLIED. Both are idempotent, so every Render wake/redeploy is safe.
Set env `DEMO_SEED=0` to skip the demo job/candidates at startup.

Login for the demo: `recruiter@hireflow.test` with the seed password
documented in the repo demo guide (dev-only seed account).

## Manual run

```bash
npm run prisma:generate
npx prisma migrate deploy
npm run prisma:seed
node demo-seed/seed-demo-data.mjs            # DATABASE_URL from env
node demo-seed/seed-demo-data.mjs --dry-run  # plan only, no DB
API_BASE_URL=https://<backend-host>/api/v1 node demo-seed/verify-demo.mjs
```

No users/passwords are created by `seed-demo-data.mjs`; if the org or
recruiter is missing it stops and says to run the prisma seed first.
All people are invented demo profiles; links are `example.test`.
