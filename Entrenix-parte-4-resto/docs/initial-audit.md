# Initial technical audit

Status: static inspection only; runtime behavior not verified.

## Existing modules
- storage.js: IndexedDB, sharded persistence, optional cloud sync, backup and restore.
- engine.js: load progression, estimated 1RM, PRs, equipment alternatives, adherence, recovery, macro totals.
- v-live.js: active sessions, rest timer, exercise substitutions and technique instructions.
- v-nutri.js: diary, food catalog, recipes, weekly plan and shopping list.
- v-fit.js: Open Food Facts lookup, quick logging and food suggestions.
- v-bia.js: manual body composition records including Arboleaf-style fields.
- index.html: additional modules for onboarding, AI, memory, legal, supplements, administration and PWA.

## Risks and next steps
1. Hard-coded dietary restrictions in v-nutri.js and engine.js must become per-user settings with backwards-compatible migration.
2. Verify cloud access controls, API key handling, backup/restore and offline behavior before commercial release.
3. Add regression tests before altering persistence or nutrition calculations.
4. Design canonical health records with provenance, units, timestamps and permissions. Do not mix restricted provider data with AI inputs.
5. Evaluate Capacitor for native HealthKit and Health Connect access. Device validation required.
6. Add diary and temporary lifestyle modes without destructive changes to existing plans.
7. Audit personal information and secrets in public repository history before commercial development.

See issue #1. No existing runtime files changed by this audit.
