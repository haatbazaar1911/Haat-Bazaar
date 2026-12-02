# Haat Bazaar

**Apne Bazaar Se, Apne Ghar Tak.**

A mobile-first, multilingual hyperlocal marketplace for rural India. This repository contains the initial Next.js project scaffold. The production marketplace workflows, Supabase schema, authentication, row-level security, and deployment configuration are still to be implemented and verified.

## Stack
- Next.js App Router and TypeScript
- Tailwind CSS
- Supabase (planned: PostgreSQL, Auth, Storage, Realtime)
- PWA-first; Android TWA can be considered later

## Local development
1. Install Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in Supabase values when configured.
4. Run `npm run dev`.

See the project source for the current scaffold. Do not put Supabase service-role keys in browser-exposed environment variables.
