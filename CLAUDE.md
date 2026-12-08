# CLAUDE.md: keytrack

Project rules for coding agents. Read this first, then `PRD.md` (what to build) and `ARCHITECTURE.md` (how it is wired). If these files disagree, this file wins on style and quality, `ARCHITECTURE.md` wins on structure, `PRD.md` wins on product behaviour.

## Project summary

keytrack is a single-user personal hub for `@h4tfi3ld` (progress tracking, photo vault, diary/notes, project dump). Built with Next.js App Router, TypeScript (strict), Tailwind CSS, PostgreSQL via Drizzle (or Prisma, pick one and never mix), S3-compatible storage (Cloudflare R2), Zod validation, owner-only auth. Target domain: `xanti.dev` (root vs subdomain is undecided, so never hardcode the base path; use `NEXT_PUBLIC_BASE_URL`).

## Decisions already made

- Diary route is `/diary` (the PRD allows `/notes`; use `/diary` only).
- Visual language is Apple-style (macOS, iOS, iPadOS): see "Styling and UI rules". Black and white remain the base, red remains the only accent.
- Red accent follows Apple system red: `#ff453a` on dark, `#ff3b30` on light. Base background `#000000` (dark) and `#ffffff` (light). Dark is the default theme, light is supported.
- One ORM. Default to Drizzle unless the repo already uses Prisma.
- Single owner. No multi-user features, no roles, no sign-up flow.
- Reads can be public via `PUBLIC_READ_ONLY=true`; all writes always require the owner session.

## Folder layout

Follow `ARCHITECTURE.md` exactly. Do not invent new top-level folders.

```text
src/
  app/
    (public)/login/page.tsx
    (dashboard)/            layout.tsx, page.tsx, progress/, photos/, diary/, projects/
    api/                    auth/[...nextauth], upload/presign, export
  components/
    ui/                     primitives only (Button, Input, Modal, Card, Tag, Table)
    charts/                 AllTimeProgressChart.tsx and other chart components
    photos/  diary/  projects/   feature components, one folder per module
  lib/
    db/                     index.ts, schema.ts, seed.ts
    storage.ts  auth.ts  validators.ts
  actions/                  *.actions.ts, one file per module
public/placeholders/
middleware.ts
```

Placement rules:
- Feature components live in their module folder. Shared primitives live in `components/ui`. Nothing imports from another feature's folder; promote to `ui` instead.
- Pages are thin Server Components that fetch data and compose components. No business logic in `page.tsx`.
- All mutations go through Server Actions in `src/actions`. Route handlers are only for presign, auth, and export.
- All DB access goes through `src/lib/db`. Components never import the DB client directly; only pages and actions do.
- All Zod schemas live in `lib/validators.ts`. Types are inferred from schemas (`z.infer`), not hand-duplicated.
- Use the `@/` import alias for `src/`. No deep relative imports (`../../..`).

## Naming

- Files: components `PascalCase.tsx`; everything else `kebab-case.ts` or the pattern in the tree (`progress.actions.ts`).
- Components and types `PascalCase`; functions and variables `camelCase`; constants `SCREAMING_SNAKE_CASE`.
- DB columns `snake_case`; TypeScript fields `camelCase`. Map once at the schema layer.
- Server Actions are verbs: `createProgressLog`, `updateDiaryEntry`, `deleteProject`, `registerMediaItem`, `attachProjectAsset`.
- Booleans read as questions: `isPinned`, `hasCover`.

## TypeScript rules

- `strict: true`. No `any`, no `@ts-ignore`. Use `unknown` and narrow, or `@ts-expect-error` with a written reason.
- Explicit return types on exported functions and Server Actions.
- Prefer `type` for data shapes, `interface` only when extending.
- No default exports except where Next.js requires them (`page.tsx`, `layout.tsx`, route handlers).
- No enums; use string unions or Zod enums (`'idea' | 'in_progress' | 'completed' | 'archived'`).
- Dates: store as `timestamp`/`date`, pass across the server/client boundary as ISO strings, format only at the UI edge.

## React and Next.js rules

- Server Components by default. Add `'use client'` only for interactivity (charts, editors, uploader, lightbox) and keep client islands small.
- Fetch data in Server Components. No `useEffect` data fetching, no client loading spinners for first paint (the All-Time Progress Chart must render on first paint).
- After every mutation, call `revalidatePath` for each affected route (e.g. `/` and `/progress` after a progress log change).
- Every Server Action: verify owner session, validate input with Zod, mutate, revalidate, return a typed result (`{ ok: true, data } | { ok: false, error }`). Never throw raw errors to the client.
- Every route segment with data gets `loading.tsx` and `error.tsx`; every list has a designed empty state.
- Uploads go direct to storage with presigned PUT URLs, then register metadata via a Server Action. Never stream files through Next.js route bodies.

## Styling and UI rules

Design direction: Apple-style, like a native macOS app on desktop and an iOS app on mobile (think Apple Notes, Photos, Health, Fitness). Calm, spacious, precise, with content first and chrome kept quiet. The PRD constraints still apply: black and white base, red as the only accent, information density closer to Asana or Jira than a toy, and never a basic goal-tracker look.

Colour and surfaces:
- Dark theme is default, light theme supported via `prefers-color-scheme` and a manual toggle. Both use tokens only.
- Dark tokens: background `#000000`, elevated surface `#1c1c1e`, second elevation `#2c2c2e`, separator `rgba(255,255,255,0.12)`, primary text `#ffffff`, secondary text `rgba(235,235,245,0.6)`.
- Light tokens: background `#ffffff`, grouped background `#f2f2f7`, surface `#ffffff`, separator `rgba(60,60,67,0.18)`, primary text `#000000`, secondary text `rgba(60,60,67,0.6)`.
- Accent is Apple system red only (`#ff453a` dark, `#ff3b30` light). Use it for selection, active tab, destructive actions, and the chart highlight. No large red fills except a single primary button at most per view.
- Define everything as CSS variables and Tailwind theme tokens in one place. No raw hex or rgba values in components.
- Depth comes from elevation steps and hairline separators (0.5 to 1px), not heavy borders or hard shadows. Shadows are soft and used only on floating layers (menus, sheets, popovers).
- Translucent materials: sidebar, topbar, tab bar, and sheets use `backdrop-blur` (about 20px) with a semi-transparent surface colour, like macOS vibrancy. Provide an opaque fallback when blur is unsupported or reduced transparency is requested.

Typography:
- System font stack so Apple devices render San Francisco: `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", Inter, system-ui, sans-serif`. Use `Inter` as the non-Apple fallback via `next/font`. Monospace: `ui-monospace, "SF Mono", Menlo, monospace`.
- iOS-style hierarchy: large title (about 34px, bold) at the top of each page that collapses to a compact title on scroll, then title, headline (17px semibold), body (17px on mobile, 15px on desktop), subheadline, footnote, caption. Define these as named text styles, not ad hoc sizes.
- Tight tracking on large titles (about -0.02em). Use tabular numbers (`tabular-nums`) for all metrics, dates, and chart labels.

Shape and components:
- Continuous, generous corner radii like Apple: 10px for buttons and inputs, 12px for small cards, 16 to 20px for cards and panels, 24px for sheets and the lightbox. Nested radii must be concentric (outer radius minus padding).
- Buttons are rounded rectangles, never pill shaped. No `rounded-full` on buttons, tags, or inputs (`rounded-full` is only for avatars and small status dots).
- Button hierarchy: filled (accent), tinted (accent at about 15% opacity with accent text), plain (text only), destructive. Height 36px desktop, 44px mobile.
- Lists use iOS inset grouped style: rounded containers, hairline dividers inset from the leading edge, disclosure chevrons, large tap rows.
- Use segmented controls (not tabs with underlines) for range and view switching, such as chart ranges and grid or list toggles.
- Toggles, steppers, and pickers mimic iOS controls. Prefer native `<input>` behaviours underneath for accessibility.
- Modals on desktop are centred panels with blur backdrop. On mobile they become bottom sheets with a grabber handle, swipe-to-dismiss, and a detent at half height where it makes sense.
- Desktop shell: macOS-style sidebar (translucent, grouped sections, SF-style icons, selected row as a soft tinted rounded rectangle) plus a slim toolbar with a search field and the primary action. Mobile shell: bottom tab bar (translucent, 5 items max, safe-area padding) with large titles.
- Photo grid is edge-to-edge with 2px gaps like Apple Photos; the lightbox is a full-screen dark view with pinch or double-tap zoom, swipe between photos, and a blurred caption bar.
- Diary list and editor follow the Apple Notes pattern: list on the left, editor on the right on desktop; push navigation on mobile.
- Progress views echo Apple Health and Fitness: big numeric summary cards, soft rounded chart cards, subtle gridlines, rounded line caps, a scrubbing tooltip that follows the pointer or finger.

Icons and imagery:
- One consistent line icon set (lucide-react) at 1.5px stroke and 20px default, chosen to read like SF Symbols. No emoji, no emoji-style icons, no filled cartoon icons.
- No gradients anywhere (and never purple), including backgrounds, buttons, and chart fills. Chart area fills use flat accent at low opacity.

Motion and interaction:
- Spring-style easing (for example `cubic-bezier(0.32, 0.72, 0, 1)`), 200 to 350ms. Animate opacity, transform, and blur only.
- Subtle press states: scale to about 0.97 on press, tint change on hover (desktop only). No bouncing or attention-seeking effects.
- Respect `prefers-reduced-motion` and `prefers-reduced-transparency` by removing motion and swapping blur for opaque surfaces.
- Use haptic-like restraint: no confetti, no celebratory animations.

Layout, responsiveness, and accessibility:
- Spacing on a 4px scale; page gutters 16px mobile, 24px tablet, 32px desktop; content max width about 1200px. Respect safe areas with `env(safe-area-inset-*)`.
- Consistent page header: large title, one-line description, primary action at the trailing edge.
- Design desktop and mobile together. Collapse sidebar to bottom tab bar under 768px with no horizontal scroll. Touch targets at least 44px.
- Visible focus rings (2px accent, offset 2px), WCAG AA contrast in both themes (check secondary text on blur surfaces), labelled inputs, keyboard-operable lightbox (Esc, arrows), `alt` text from photo captions, charts with a text summary or data table fallback.
- Add the right meta for an app-like feel: `theme-color` for both schemes, `apple-mobile-web-app-capable`, an apple-touch-icon, and `viewport-fit=cover`.

Copy rules:
- No em dashes or en dashes in UI copy. Use commas, colons, or full stops.
- Labels are short, functional, and scannable ("Add entry", "Upload photos", "Export data"). Sentence case, in the plain Apple tone: direct, calm, no jargon.
- Error messages say what happened and what to do next. No jokes, no exclamation marks.
- Empty states state what the module is for and offer one clear action.

## Charts

- Use Recharts (default) or custom SVG. Do not mix libraries.
- All-Time Progress Chart: cumulative line over time, optional category filter and range (1M, 3M, 1Y, All), milestones as marked points. Axes labelled, tooltip with date, value, and cumulative total.
- Colours from the theme tokens, high contrast on black. Do not rely on colour alone to carry meaning.
- Apple Health style: rounded card container, light gridlines, 2.5px rounded line with round caps, flat low-opacity area fill (no gradient), tabular numerals on axes, and a range segmented control above the chart.
- Aggregation (daily/weekly, cumulative sums) happens on the server, not in the browser.

## Data and storage rules

- Schema follows `ARCHITECTURE.md` section 4 (`progress_logs`, `media_items`, `diary_entries`, `projects`, `project_assets`). Changes go through a migration, never manual edits.
- `cumulative_total` must be recomputed whenever a log is created, edited, or deleted.
- Storage keys are namespaced (`photos/`, `projects/`, `thumbnails/`) and never user-controlled strings; generate with a UUID plus a sanitised extension.
- Validate MIME type and size server-side before issuing a presigned URL. Deleting a record deletes its storage object.
- Seed data (`lib/db/seed.ts`) must make every page and chart work out of the box with realistic personal data (lab, workshop, and shop photos use monochrome placeholders from `public/placeholders/`). Seed is idempotent.
- Provide an `/api/export` route returning JSON and Markdown of all records. Keep it working when schema changes.

## Security

- Secrets only in env vars; maintain `.env.example` with every variable and a one-line description. Never commit `.env`.
- Owner session is checked in `middleware.ts` and again inside every action and `/api/upload/presign` (defence in depth).
- Validate all input with Zod on the server. Treat Markdown content as untrusted: sanitise on render.
- Rate-limit login and presign endpoints.
- Do not log diary content, tokens, or signed URLs.

## Quality gates

Run these before declaring any task done, and fix failures rather than silencing them:

```bash
pnpm typecheck     # tsc --noEmit
pnpm lint          # eslint, zero warnings
pnpm format:check  # prettier
pnpm test          # vitest
pnpm build         # next build must pass
```

- Tests: unit tests for validators, aggregation and cumulative-sum logic, and storage key helpers. Component tests for the uploader, diary editor, and chart data mapping. At least one end-to-end smoke path (login, add progress log, see chart update) with Playwright when the app is runnable.
- No dead code, no commented-out blocks, no `console.log` left behind. `TODO` comments must include a short reason.
- Comments explain why, not what. Keep functions small and single-purpose; split files over about 250 lines.
- Prefer boring, readable code over clever abstractions. No new dependency without a one-line justification in the PR/commit message.
- Check the UI at 375px, 768px, and 1280px widths, in both dark and light themes, before finishing a UI task. Also check with reduced motion and reduced transparency enabled.

## Git and workflow

- Small, focused commits. Conventional Commits: `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`, `test:`.
- Never commit secrets, build output, or `node_modules`.
- When a task touches schema, validators, action, and UI, change them in that order so each layer type-checks against the one below it.
- If a requirement is ambiguous or conflicts across the docs, pick the most conservative reading, note the decision in `docs/decisions.md`, and continue.
- Keep `README.md` current with setup steps and, per the PRD deliverables, clear notes on wiring up real storage, database, auth, and editing.

## Definition of done

A task is done when: it matches the PRD, follows the structure above, passes all quality gates, has loading, error, and empty states, works on mobile and desktop in both themes, feels native to Apple platforms (blur materials, large titles, grouped lists, rounded continuous corners, system typography), and contains no purple gradients, pill buttons, emoji, or em dashes in UI copy.
