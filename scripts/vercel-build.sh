#!/bin/sh
# Vercel only. Fills an empty database with demo data while SEED_DEMO=1.
set -e
if [ "$SEED_DEMO" = "1" ] && [ -n "$MONGODB_URI" ]; then npx tsx scripts/seed.ts; fi
npx next build
