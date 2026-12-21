# keytrack

A private work and learning tracker for an apprentice. It has five modules: a progress log of
on-the-job tasks, learning and reflection with an all-time chart, a college tracker for
assignments, coursework and notes, a photo vault, a diary, and a project vault. It starts empty,
with no sample data. There is no sign-in: anyone who can open the app can
read and edit everything, so keep it private (see "Access" below).

Built with Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS 4, PostgreSQL through
Drizzle, S3-compatible storage (MinIO locally, Cloudflare R2 in production) and Zod.

- `PRD.md` describes what to build, `ARCHITECTURE.md` how it fits together, and `CLAUDE.md` the
  project rules.
- `docs/decisions.md` records every place the build departs from or interprets those docs.

## Requirements

- Node.js 22 or newer
- pnpm 12 (`npm install -g pnpm`)
- Nothing else for the database: local development uses PGlite, a Postgres that runs inside Node
- Optional: Docker Desktop, if you want real Postgres or MinIO for uploads

If the repo is inside OneDrive, exclude `node_modules` and `.next` from sync, or move the repo out.
See `docs/decisions.md`.

## Local setup

```bash
pnpm install
cp .env.example .env.local      # works as is; see below
pnpm db:migrate                 # apply migrations in drizzle/
pnpm dev                        # http://localhost:3000
```

### Database: PGlite or Postgres

`DATABASE_URL=pglite:<folder>` stores the database in that folder with nothing installed. Keep two
things in mind:

- Only one process can open the folder. Stop `pnpm dev` before running `db:migrate`.
- Keep the folder out of OneDrive or any other sync tool, or sync can corrupt it. If the repo is in
  OneDrive, use a path outside it, for example
  `DATABASE_URL=pglite:C:/Users/<you>/AppData/Local/keytrack/pglite`.

To use real Postgres instead, run `pnpm dev:infra` (Docker) and set
`DATABASE_URL=postgres://keytrack:keytrack@localhost:5432/keytrack`, or paste a Neon URL.

### Storage

Uploads need S3-compatible storage. `pnpm dev:infra` starts MinIO on port 9000, matching the
defaults in `.env.example`. Without it, everything except uploading photos and files works.

Every variable has a one-line description in `.env.example`.

## Scripts

| Command                             | Purpose                                                             |
| ----------------------------------- | ------------------------------------------------------------------- |
| `pnpm dev`                          | Development server                                                  |
| `pnpm build` / `pnpm start`         | Production build and server                                         |
| `pnpm typecheck`                    | Generate route types, then `tsc --noEmit`                           |
| `pnpm lint`                         | ESLint with zero warnings allowed                                   |
| `pnpm format` / `pnpm format:check` | Prettier                                                            |
| `pnpm test`                         | Vitest unit and component tests                                     |
| `pnpm test:e2e`                     | Playwright smoke test at 375, 768 and 1280px, dark and light        |
| `pnpm check:copy`                   | Fails on dashes in copy, raw colours, pill shapes and `console.log` |
| `pnpm dev:infra`                    | Start Postgres and MinIO in Docker                                  |
| `pnpm db:generate`                  | Create a migration after editing `src/lib/db/schema.ts`             |
| `pnpm db:migrate`                   | Apply migrations to Postgres or PGlite                              |

Before finishing a change, run `typecheck`, `lint`, `format:check`, `test`, `check:copy` and
`build`. CI runs the same checks on every push.

### End-to-end test

`pnpm exec playwright install chromium` once, then `pnpm test:e2e`. The test starts the dev server
if one is not already running.

- The test adds a progress entry, checks that the entry count rises by one, then deletes the entry.

## Editing content

Everything is edited in the app.

- **Progress:** add an entry from Progress or Home for each on-the-job task, learning takeaway or
  reflection. Pick its area, list the skills it used (comma separated), and tick "Mark as milestone"
  to pin it on the chart. Progress is counted in entries, not points. Select a row to edit or delete
  it.
- **College:** add an assignment, coursework or notes with its module or unit, date, status and
  grade. Each item opens on its own page, where you can attach PDFs, documents, slides or
  screenshots, and keep Markdown notes. Deleting an item also deletes its files.
- **Evidence (College, Evidence tab):** export your evidence or learning journal from OneFile as a
  spreadsheet, save it as CSV, then use **Import**. Check the column match and preview, then
  import. Importing the same export again updates entries rather than duplicating them. You can also
  use **Add evidence** for an entry made outside OneFile. Each entry has photos (with **Take photo**
  on a phone) and documents, plus its criteria or KSBs and off-the-job hours.
- **Photos:** upload by drag and drop, the file picker, or the camera on a phone. Files go straight
  to storage. Select a photo to open the lightbox, then edit its caption and location, or delete it.
  Deleting a photo also deletes the stored file.
- **Diary:** write in Markdown. Drafts are saved on the device as you type and sent to the server
  after a short pause, when you leave the editor, or on Cmd+S (Ctrl+S on Windows).
- **Projects:** create a project, then add files, choose a cover photo, and keep a Markdown build log.

To take a full copy of your data, use **Export data** in the sidebar, or open `/api/export?format=json`
or `/api/export?format=md`.

## Going to production

### Database: Neon

1. Create a Neon project and copy the pooled connection string into `DATABASE_URL`. Keep
   `?sslmode=require` on the end.
2. Run `pnpm db:migrate` with that `DATABASE_URL`, from your machine or a deploy step.

### Storage: Cloudflare R2

1. Create a bucket, for example `keytrack`, and an R2 API token with object read and write access to
   it.
2. Set `S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com`, `S3_REGION=auto`, `S3_BUCKET`,
   `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`.
3. Connect a custom domain to the bucket, for example `media.xanti.dev`, and set
   `S3_PUBLIC_BASE_URL=https://media.xanti.dev`. Photos load from this domain.
4. Keep `projects/` and `college/` private. Their files are served only through short-lived signed
   links. One way to do this is a WAF rule on the custom domain that blocks paths under `/projects/`
   and `/college/`.
5. Add a CORS policy so the browser can upload directly:

   ```json
   [
     {
       "AllowedOrigins": ["https://xanti.dev"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["Content-Type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

   Use the exact origin of `NEXT_PUBLIC_BASE_URL`.

### App

- `NEXT_PUBLIC_BASE_URL` is the full public URL, for example `https://xanti.dev` or
  `https://track.xanti.dev`. Nothing else hardcodes the base path.

### Access

The app has no sign-in. Every page, every edit and delete, uploads, and `/api/export` are open to
anyone who can reach the URL. Before putting it online, put the whole site behind access control at
the host, for example Cloudflare Access or Vercel deployment protection, so only you can open it.
Uploads are rate limited per client, but that only slows misuse down.

The app runs on any Node.js host that supports Next.js 16, such as Vercel. Set every variable from
`.env.example` in the host's environment settings. Never commit `.env` files.
