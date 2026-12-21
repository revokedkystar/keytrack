# Decisions

Places where the PRD, ARCHITECTURE.md and CLAUDE.md were silent, disagreed, or did not match the
framework version in the repo. Each entry gives the decision and the reason. Where the docs were
ambiguous, the most conservative reading was chosen, as CLAUDE.md asks.

## Framework

**No `middleware.ts` or `proxy.ts`.** With sign-in removed there is nothing for request
middleware to check, so the file the docs describe is not needed.

**Cache Components stay on.** `cacheComponents: true` was already set. Each page is a static shell
(large title, chart frame, skeletons) with the data streamed in under `<Suspense>`, so the
All-Time Progress Chart renders in the first HTML response without client fetching. Reads are cached
with `'use cache'` and `cacheTag`. Mutations call `updateTag` for those tags as well as
`revalidatePath` for each affected route, as CLAUDE.md requires.

**Pathname reads sit behind a boundary.** The sidebar and tab bar read `usePathname()` inside a
small `ActivePath` boundary whose fallback is the same navigation with nothing selected. Without it
the whole shell would become dynamic.

## Access

**No sign-in.** The owner asked for the sign-in feature to be removed. This overrides the owner-only
rules in PRD.md, ARCHITECTURE.md and CLAUDE.md: there is no session, no login page, no
`/api/auth` routes, and no owner check in pages, Server Actions, `/api/upload/presign` or
`/api/export`. Every module, the diary included, can be read and edited by anyone who can reach
the app. Keeping it private is the host's job (README, "Access").

**`rate_limits` is a table beyond ARCHITECTURE.md section 4.** It stores fixed-window counters for
the presign endpoint, keyed by a hash of the client IP. With no sign-in it is the only guard on
uploads. A database-backed limiter works on serverless hosts, where in-memory counters do not survive
between requests.

## Data and storage

**PGlite for local development.** Docker is not always available, so `DATABASE_URL=pglite:<folder>`
runs Postgres compiled to WebAssembly inside Node. `src/lib/db/client.ts` picks the driver from the
URL, so the app, migrations and seed share one code path. Production stays on Postgres (Neon); PGlite
is single-process and not meant for a deployed server. `pnpm db:migrate` uses Drizzle's runtime
migrator instead of `drizzle-kit migrate`, because drizzle-kit cannot open a PGlite folder from
`DATABASE_URL`. Both record migrations in the same table.

**Progress is counted in entries, not points.** The owner asked for a work and learning tracker for
an apprenticeship rather than a points system. Each log counts as one entry, and `cumulative_total`
is the running count. Migration `0001` drops `metric_value`. The areas are On the job (`work`),
Learning and Reflection. Entries carry a list of skills, which feed the "Skills covered" figure and
the top skills list. The streak counts weeks rather than days, because apprentices do not log at
weekends.

**No sample data.** The owner asked for the app to start empty, so the seed script, its data and
`public/placeholders/` are gone. This overrides the CLAUDE.md rule that seed data must fill every
page: each page shows its empty state until real entries exist.

**College is a sixth module.** It is not in the PRD. `college_items` holds assignments, coursework
and notes with a module or unit, date, status and optional grade. `college_files` holds attachments.
Both are added by migration `0002`. The single date means the due date while work is open and the
hand-in date once it is submitted, so open items past their date are flagged as overdue.

**OneFile evidence is imported from a CSV export.** OneFile has no API that an apprentice can use,
so College has an Evidence view that reads a CSV export. Column names vary by provider and report,
so the importer guesses the match from the header names and the owner confirms it, with a preview,
before anything is saved. Excel files must be saved as CSV first, which avoids adding a spreadsheet
parsing dependency. Dates are read day-first (UK). A bare number of hours is read as hours.
`college_evidence` has a unique index on (`source`, `external_ref`), so importing the same export
again updates entries instead of duplicating them. That update overwrites edits to imported fields,
because OneFile stays the source of truth. Rows without a reference are skipped when an imported
entry with the same title and date exists. Rows go to the server in batches of 100 to stay under
the Server Action body limit. Photos and documents for an entry live in `college_evidence_files`,
under the private `college/` storage namespace. Photos show as thumbnails through short-lived signed
links. HEIC photos are listed as downloads because most browsers cannot display them. Added by
migration `0003`.

**The tab bar keeps five items.** CLAUDE.md caps the iOS tab bar at five. With College added, Projects
leaves the tab bar on mobile and appears in the More sheet, because project work is mostly done at a
desk. The desktop sidebar shows all six.

**Dates are handled in UTC.** Day keys, week starts (Monday) and display formatting use UTC so server
aggregation and the rendered labels always agree.

**Photos are public objects, project and college files are private.** Objects under `photos/` are
readable without a signature so `next/image` can optimise them. Files under `projects/` and
`college/` are served only through short-lived presigned GET links, created on request. The file
list and drop zone are shared `ui` components, so both modules use the same upload flow.

**No separate thumbnail pipeline yet.** `next/image` resizes photos on request, which covers the grid
and lightbox. The `thumbnails/` namespace is reserved for a future background job if image
optimisation costs become a problem.

**Diary drafts are kept in the browser.** The editor writes a local draft as you type and commits it
through a Server Action after 3 seconds idle, on blur or on Cmd+S. The local copy is cleared once the
server has it.

## UI

**Custom SVG chart instead of Recharts.** Recharts measures its container in the browser, so the
server-rendered HTML contains an empty chart. That breaks the "render on first paint" rule.
CLAUDE.md allows custom SVG. The chart supports pointer and keyboard scrubbing, and has a
visually hidden data table and a text summary.

**No social links.** The owner asked for every social media link to be removed, so the "Elsewhere"
links are gone from the sidebar, the Home page and the More sheet, along with the handle in the app
description. This overrides the PRD's footer links.

**Copy and style rules are checked mechanically.** `pnpm check:copy` fails on em or en dashes, raw
colour values outside the tokens, `rounded-full` outside dots and switches, and `console.log`.
ESLint enforces named exports, feature-folder isolation and the ban on importing the database from
components.

## Workspace

**The repo lives inside OneDrive.** Syncing `node_modules` and `.next` is slow and can corrupt
pnpm's hard-linked store. Move the repo out of OneDrive, or exclude those folders from sync.
