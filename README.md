# CivicLens

CivicLens is a mobile-first civic issue reporting app. Residents can report
problems with a photo and location, follow issues on a map and feed, and get
notifications. Staff can review reports and update their status.

It is a client-side demo/prototype: data lives in IndexedDB/localStorage with
seeded sample issues. There is no production backend or server-side auth.

## Features

- Map view with OpenStreetMap tiles and issue markers
- Report flow with photo capture/upload, GPS/location pin, category, severity,
  duplicate check, and optional Open311 submission
- Feed, notifications, issue detail, comments, votes, and follow states
- Staff queue/status demo and privacy/export screens
- Offline-capable PWA service worker with bounded tile cache and safe push links
- Image validation (JPEG/PNG/WebP, 10 MB max) and fail-closed EXIF stripping:
  if the browser cannot re-encode a photo, the photo is rejected instead of
  being stored with its original metadata

## Quick start

Requires Node.js 22 or newer.

```bash
npm ci
npm run dev       # local dev server
npm run typecheck
npm test
npm run build
npm run preview
```

## Security and privacy notes

- **Demo auth only:** the session token in `src/data/db.ts` is stored in
  `sessionStorage` (legacy `localStorage` tokens are migrated and removed).
  This is not real access control; a real deployment needs server-side auth.
- **Rate limiting is client-side only** and can be bypassed by a user; enforce
  limits on a trusted server for real use.
- **Photos:** only JPEG/PNG/WebP up to 10 MB are accepted. EXIF stripping fails
  closed if decoding or canvas re-encoding fails.
- **Service worker:** caches only successful responses, bounds tile cache size,
  parses push payloads defensively, and only opens same-origin paths.
- **No secrets in the repo:** Open311 and notification behavior is
  configurable/optional; do not commit API keys.

## Project layout

- `src/screens/` — map, feed, report, notifications, profile, and issue detail
- `src/components/` — shared UI
- `src/data/` — mock/seed data, IndexedDB helpers, notifications, Open311
- `src/utils/` — image validation and helpers
- `public/` — manifest and service worker
- `.github/workflows/ci.yml` — typecheck, tests, audit, and build on Node 22

## License

No license file is included in this repository yet.
