# Pathfinder Combat Builder

Private Pathfinder 1e encounter and session builder for combat-simulator style play.

## What is in the MVP

- Pathfinder encounter calculator with APL adjustment and XP budgets
- Thematic encounter/session generation for 1 to 3 fights
- Monster library search and filtering
- Combat-relevant skill check generation
- Local seed data first, with Supabase schema and client stubs ready for persistence

## Development

```bash
npm install
npm run dev
```

## Environment

Copy `.env.example` to `.env.local` and fill in Supabase values when you are ready to wire persistence.

## Data import

The `scripts/import/` folder is reserved for development-only EPUB/PDF import jobs.
Production builds should use structured Supabase tables or the local seed catalog.
