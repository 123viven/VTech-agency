# VTech Enterprise

A responsive Vite frontend for a data and digital services marketplace, with Supabase authentication, project requests, and opt-in expert profiles.

## Preview mode

Without Supabase configuration, the site runs as a preview. Authentication, project submission, and expert profiles require the Supabase setup below. The expert directory does not show fictional sample profiles.

## Requirements

- Node.js 20.19+ or a current supported Node.js release
- npm
- A Supabase project for real authentication and persistence

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Open the local URL printed by Vite. On Windows, copy `.env.example` to `.env` manually if `cp` is unavailable.

## Backend setup

Follow `SETUP.md` before accepting real users or project data.

## Build for deployment

```bash
npm run build
npm run preview
```

## Current implementation status

- Responsive home, services, experts, process, and dashboard screens: implemented.
- Expert search: searches real, opt-in profiles from Supabase; the directory is empty until experts publish their profile.
- Sign-up/login: Supabase Auth integration, requires project configuration.
- Project creation/list: Supabase integration, requires schema migration and config.
- Expert self-service profile editor and public-directory opt-in: implemented, requires both Supabase migrations.
- Admin panel, matching automation, real email notifications, payments, uploads, chat UI, and production monitoring: not implemented yet.
- The expert directory displays only profiles that experts explicitly publish.
- Migration `002_launch_safety.sql` limits project assignment/status changes to admins and enforces public-profile opt-in. All policies still need testing against separate roles before launch.

This project is a solid starter, not a claim of production certification.
