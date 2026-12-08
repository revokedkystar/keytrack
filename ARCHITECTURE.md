# System Architecture: keytrack (`xanti.dev`)

## 1. High-Level Overview

**keytrack** is a single-user personal command centre built as a full-stack **Next.js (App Router)** web application. It combines cumulative progress visualisations, a lab/workshop photo gallery, a chronological diary and rough-notes editor, and a project/asset vault behind lightweight owner authentication. The interface follows an Apple (macOS and iOS) design language: translucent materials, large titles, grouped lists, rounded continuous corners, and system typography. See `CLAUDE.md` for the full design rules.

```text
+-------------------------------------------------------------------+
|                        Client (Next.js App)                       |
|  Shell: macOS-style sidebar + toolbar (desktop)                   |
|         iOS-style tab bar + large titles (mobile)                 |
|  - Dashboard (All-Time Progress Chart + Quick Module Cards)       |
|  - Progress Tracker  |  Photo Gallery  |  Diary  |  Project Vault |
+---------------------------------+---------------------------------+
                                  |
                         HTTPS / Server Actions
                         & Route Handlers (/api)
                                  |
+---------------------------------v---------------------------------+
|                      Backend & Security Layer                     |
|  - Next.js Middleware (Session / Passcode / Auth Guard)           |
|  - Zod Input Validation & Media Metadata Processing               |
+----------------+---------------------------------+----------------+
                 |                                 |
    Structured Data (SQL / ORM)           Binary Assets (Signed URLs)
                 |                                 |
+----------------v----------------+ +--------------v----------------+
|      Relational Database        | |        Object Storage         |
|  (PostgreSQL via Drizzle)       | |  (Cloudflare R2 / S3 / Blob)  |
|  - ProgressLogs                 | |  - /photos/ (lab & shop)      |
|  - DiaryEntries                 | |  - /projects/ (files/zips)    |
|  - Projects & ProjectAssets     | |  - /thumbnails/               |
|  - MediaItems & Tags            | |                               |
+---------------------------------+ +-------------------------------+
```

---

## 2. Tech Stack

- **Framework**: Next.js (App Router, React Server Components, Server Actions)
- **Language**: TypeScript (strict mode)
- **Styling & UI**: Tailwind CSS driven by CSS variable design tokens in a single file (`src/styles/tokens.css`). Apple-style system: dark theme default with a light theme, black and white base, Apple system red accent (`#ff453a` dark, `#ff3b30` light), translucent blurred materials, hairline separators, rounded continuous corners (10 to 24px), no pill buttons, no gradients, no emoji.
- **Typography**: System font stack (`-apple-system`, `SF Pro`) with `Inter` via `next/font` as the non-Apple fallback, tabular numerals for all metrics.
- **Icons**: `lucide-react` at 1.5px stroke, chosen to read like SF Symbols.
- **Motion**: CSS transitions with spring-style easing; `prefers-reduced-motion` and `prefers-reduced-transparency` respected.
- **Data Visualisation**: Recharts (default) or custom SVG for the All-Time Progress Chart, styled like Apple Health (rounded card, round line caps, flat low-opacity area fill).
- **Database & ORM**: PostgreSQL (for example Neon or Supabase) with Drizzle ORM (default). Do not mix with Prisma.
- **File & Image Storage**: S3-compatible object storage (Cloudflare R2 or Vercel Blob) using presigned upload URLs.
- **Authentication**: Single-owner session auth (Auth.js credentials/passkey or signed HTTP-only cookie middleware) to keep private entries and editing locked to `@h4tfi3ld` while allowing optional public read views.
- **Tooling**: ESLint, Prettier, Vitest, Playwright, pnpm.

---

## 3. Directory & Folder Structure

```text
keytrack/
├── src/
│   ├── app/
│   │   ├── (public)/                  # Optional public-facing views or login
│   │   │   └── login/page.tsx
│   │   ├── (dashboard)/               # Core application shell
│   │   │   ├── layout.tsx             # Sidebar + toolbar (desktop), tab bar (mobile)
│   │   │   ├── page.tsx               # Home: All-Time Progress Chart & overview
│   │   │   ├── progress/page.tsx      # Detailed progress logs & milestone charts
│   │   │   ├── photos/page.tsx        # Lab/shop photo vault & lightbox viewer
│   │   │   ├── diary/page.tsx         # Chronological notes & diary editor
│   │   │   └── projects/page.tsx      # Project dump, build logs & file assets
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/route.ts
│   │   │   ├── upload/presign/route.ts # Generates presigned URLs for photos/files
│   │   │   └── export/route.ts         # JSON/Markdown backup export endpoint
│   │   └── globals.css                # Imports tokens.css and Tailwind layers
│   ├── styles/
│   │   └── tokens.css                 # Light/dark tokens: colours, radii, type scale, blur, motion
│   ├── components/
│   │   ├── shell/                     # App chrome
│   │   │   ├── Sidebar.tsx            # Translucent macOS-style sidebar (desktop)
│   │   │   ├── Toolbar.tsx            # Slim top toolbar: search + primary action
│   │   │   ├── TabBar.tsx             # Translucent iOS-style bottom tab bar (mobile)
│   │   │   ├── LargeTitle.tsx         # Large title that collapses on scroll
│   │   │   └── ThemeToggle.tsx        # System / light / dark
│   │   ├── ui/                        # Primitives: Button (filled, tinted, plain, destructive),
│   │   │                              # Input, SegmentedControl, Toggle, GroupedList, ListRow,
│   │   │                              # Card, Tag, Modal, Sheet (bottom sheet on mobile), Menu
│   │   ├── charts/
│   │   │   ├── AllTimeProgressChart.tsx
│   │   │   └── SummaryCard.tsx        # Big numeric summary tiles (Health-style)
│   │   ├── photos/
│   │   │   ├── PhotoGrid.tsx          # Edge-to-edge grid with 2px gaps
│   │   │   ├── PhotoUploader.tsx
│   │   │   └── LightboxModal.tsx      # Full-screen dark viewer, swipe + zoom
│   │   ├── diary/
│   │   │   ├── DiaryEditor.tsx
│   │   │   └── EntryFeed.tsx          # List/editor split, Apple Notes pattern
│   │   └── projects/
│   │       ├── ProjectCard.tsx
│   │       └── AssetDropzone.tsx
│   ├── lib/
│   │   ├── db/
│   │   │   ├── index.ts               # Database client singleton
│   │   │   ├── schema.ts              # Tables & relations
│   │   │   └── seed.ts                # Initial realistic seed data (idempotent)
│   │   ├── fonts.ts                   # next/font setup (Inter fallback)
│   │   ├── storage.ts                 # S3/R2 upload & delete helpers
│   │   ├── auth.ts                    # Owner session verification
│   │   └── validators.ts              # Zod schemas for all forms/actions
│   └── actions/                       # Next.js Server Actions (CRUD mutations)
│       ├── progress.actions.ts
│       ├── photo.actions.ts
│       ├── diary.actions.ts
│       └── project.actions.ts
├── public/
│   ├── placeholders/                  # Clean monochrome placeholder assets
│   └── icons/                         # apple-touch-icon, favicons, web manifest icons
├── docs/
│   └── decisions.md                   # Log of ambiguous choices and why
├── .env.example
├── middleware.ts                      # Protects write routes & private views
├── package.json
└── tsconfig.json
```

---

## 4. Design System Architecture

All visual decisions flow from tokens so the Apple look stays consistent and can be changed in one place.

- **Tokens** (`src/styles/tokens.css`): colour roles (`--bg`, `--bg-grouped`, `--surface`, `--surface-elevated`, `--separator`, `--text`, `--text-secondary`, `--accent`), radii (`--radius-control` 10px, `--radius-card` 16px, `--radius-sheet` 24px), blur (`--material-blur`), type scale (large title, title, headline, body, subheadline, footnote, caption), and motion (`--ease-spring`, `--duration-fast`, `--duration-base`). Mapped into the Tailwind theme so components use named utilities and never raw values.
- **Themes**: dark default, light supported. Applied through a `data-theme` attribute on `<html>`, initialised from `prefers-color-scheme` and overridable by `ThemeToggle`. Stored in a cookie so the first paint has no flash.
- **Materials**: translucent surfaces (sidebar, toolbar, tab bar, sheets) use `backdrop-filter: blur(20px)` over a semi-transparent surface token, with an opaque fallback under `prefers-reduced-transparency` or when `backdrop-filter` is unsupported.
- **Shell behaviour**: at 768px and above, sidebar plus toolbar. Below 768px, tab bar with safe-area padding (`env(safe-area-inset-bottom)`), large titles, and bottom sheets in place of centred modals.
- **App-like meta**: `theme-color` for both schemes, `apple-mobile-web-app-capable`, `apple-touch-icon`, `viewport-fit=cover`, and a web manifest so the site can be added to the iPhone home screen.
- **Components** compose tokens only. A component that needs a new value adds a token first.

---

## 5. Database Schema

### `progress_logs`

Tracks daily or milestone-based work, self-improvement, and skill progression.

- `id`: `uuid` (PK)
- `date`: `timestamp` (indexed, defaults to `now()`)
- `category`: `varchar` (for example `engineering`, `coding`, `fitness`, `general`)
- `title`: `varchar`
- `metric_value`: `numeric` (points, hours, or weighted progress score)
- `cumulative_total`: `numeric` (precomputed or queried running sum for fast chart rendering)
- `notes`: `text` (optional context)
- `created_at` / `updated_at`: `timestamp`

### `media_items` (Photo Storage)

Stores metadata for lab, workshop, and shop snapshots.

- `id`: `uuid` (PK)
- `title`: `varchar`
- `caption`: `text`
- `storage_key`: `varchar` (object key in R2/S3)
- `public_url`: `varchar`
- `media_type`: `enum` (`image`, `video`)
- `location_tag`: `varchar` (for example `lab`, `workshop`, `desk`, `build`)
- `taken_at`: `timestamp`
- `created_at`: `timestamp`

### `diary_entries` (Notes & Diary)

Stores chronological reflections and rough notes.

- `id`: `uuid` (PK)
- `entry_date`: `date` (indexed)
- `title`: `varchar`
- `content_md`: `text` (Markdown-formatted entry body)
- `tags`: `text[]`
- `is_pinned`: `boolean`
- `created_at` / `updated_at`: `timestamp`

### `projects` and `project_assets` (Project Dump & Storage)

Stores ongoing or completed builds, repository links, and uploaded files.

**`projects`**
- `id`: `uuid` (PK)
- `slug`: `varchar` (unique)
- `title`: `varchar`
- `summary`: `text`
- `status`: `enum` (`idea`, `in_progress`, `completed`, `archived`)
- `repo_url`: `varchar` (nullable)
- `live_url`: `varchar` (nullable)
- `cover_media_id`: `uuid` (FK to `media_items.id`, nullable)
- `created_at` / `updated_at`: `timestamp`

**`project_assets`**
- `id`: `uuid` (PK)
- `project_id`: `uuid` (FK to `projects.id`, cascade delete)
- `file_name`: `varchar`
- `file_size_bytes`: `bigint`
- `mime_type`: `varchar`
- `storage_key`: `varchar`
- `created_at`: `timestamp`

---

## 6. Core Data Flows

1. **All-Time Progress Visualisation (`/` and `/progress`)**
   - A Server Component fetches ordered `progress_logs` aggregated by day or week.
   - It computes the cumulative trajectory so the All-Time Progress Chart renders on first paint with no client loading spinner.
   - Submitting a new progress entry calls the `createProgressLog()` Server Action, which validates via Zod, inserts into PostgreSQL, recomputes `cumulative_total`, and calls `revalidatePath('/')` and `revalidatePath('/progress')`.
   - Range changes (1M, 3M, 1Y, All) use the segmented control and update a search param, so the server re-renders with the right slice.

2. **Direct-to-Storage Photo & Asset Uploads (`/photos` and `/projects`)**
   - The client selects images or project files and requests a short-lived presigned PUT URL from `/api/upload/presign`, which validates MIME type and size.
   - The browser uploads the binary directly to R2/S3, avoiding Next.js body size limits.
   - On completion, the client invokes `registerMediaItem()` or `attachProjectAsset()` to persist metadata in PostgreSQL.

3. **Diary & Rough Notes Workflow (`/diary`)**
   - Desktop shows a list and editor split view (Apple Notes pattern). Mobile uses push navigation from list to editor.
   - The editor supports Markdown input, instant tag filtering, and quick inline edits after creation.
   - Drafts autosave to `localStorage` before committing to PostgreSQL via Server Action.

---

## 7. Security, Deployment & Domain Routing

- **Domain**: Hosted on Vercel (or a self-hosted container) and mapped to `xanti.dev`, or a subdomain such as `track.xanti.dev` if `xanti.dev` hosts a separate portfolio root. The base URL is configurable through `NEXT_PUBLIC_BASE_URL`, so this decision can be made later without code changes.
- **Access Control**:
  - All `POST`/`PUT`/`DELETE` Server Actions and `/api/upload/presign` verify an active owner session cookie before executing, in addition to the check in `middleware.ts`.
  - Read access is controlled by one environment variable, `PUBLIC_READ_ONLY=true|false`, so you decide whether visitors can see the All-Time Progress Chart and showcase projects or whether the whole app requires login.
- **Data Ownership**: The `/api/export` route bundles all database records as Markdown and JSON files so your diary, logs, and project notes remain portable.
- **Environment**: Every variable is documented in `.env.example`. Secrets are never committed.
