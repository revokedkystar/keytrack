# Build Prompt: keytrack (Personal Progress, Diary & Lab/Project Vault)

## Overview
Build **keytrack**, a personal self-improvement, progress tracking, diary/notes, and project/photo vault web application for `@h4tfi3ld` (contact: `hatfij08@gmail.com`; related domain: `xanti.dev`; Instagram and Twitter: `@h4tfi3ld`). The app acts as a personal hub to record, store, and visualise progress and data over time, upload projects, log quick lab, workshop, or shop photos, and keep diary and note entries. There is no hard launch deadline.

## Core Pages & Navigation
1. **Home (`/`)**:
   - Primary focal point: **All-Time Progress Chart** visualising cumulative and long-term progress and logged activity over time.
   - Quick-access overview cards or modules leading into Progress Tracking, Photo Storage, Notes/Diary, and Project Dump/Storage, plus links to `xanti.dev`, Instagram (`@h4tfi3ld`), and Twitter (`@h4tfi3ld`).
2. **Progress Tracking (`/progress`)**:
   - Interactive all-time and filtered progress charts, milestones and metrics logging, and visual progress history.
3. **Photo Storage (`/photos`)**:
   - Gallery and storage view for quick uploads such as lab, workshop, and shop photos, with tags, dates, captions, and clean inspection or lightbox views.
4. **Notes & Diary (`/diary` or `/notes`)**:
   - Chronological personal diary and quick rough-notes log with support for drafting and polishing entries and filtering by date or tag.
5. **Project Dump & Storage (`/projects`)**:
   - Repository and dump area for uploading and organising ongoing or completed personal projects, files and assets, and build logs.

## Required Features & Functionality
- **Photo and Media Gallery and Upload Flow**: Easy uploading and browsing of personal photos (such as lab or shop snaps) alongside clean placeholder or stock media where needed for initial layout and empty states.
- **Self-Editing and Content Management**: Ability to add, edit, and manage progress entries, diary notes, photos, and project items easily after launch.
- **Copy and Tone**: Clear, concise, structured copy written from rough personal notes; keep UI labels crisp, functional, and scannable.

## Visual Direction, UI & Constraints
- **Colour Palette**: Primary **black** (`#000000`) and **white** (`#ffffff`) with **red** secondary accents. High contrast, crisp borders, and clean data visualisations.
- **Aesthetic and Layout**: Clean, modern, minimal, and structured, inspired by the clarity and layout density of Asana (`/product/ai`), Monday.com, and Jira (clear hierarchy, intuitive workflows, everything easy to find without clutter).
- **Avoid**: Do **not** make it feel clunky, crowded, or cheap like a basic goal tracker (`clockify.me/goal-tracker`). Do **not** use purple gradients, pill-shaped buttons, emoji icons, or em dashes in UI copy.

## Suggested Tech Stack & Architecture
- **Framework**: Next.js (App Router) with TypeScript and Tailwind CSS.
- **Charts and Visualisation**: Clean charting library (such as Recharts, Chart.js, or custom SVG) for the all-time progress chart.
- **Data and Storage**: Structured schema for Progress Entries, Diary/Notes, Projects, and Photo Assets, wired cleanly so persistence, authentication, and storage (such as a database and object storage) can be connected or swapped smoothly.
- **Deliverables**: Provide a clean folder structure, mock or seed personal data so all views and charts work out of the box, responsive desktop and mobile layouts, and clear notes on wiring up real storage and editing.