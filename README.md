# USD₹

Live USD to INR converter and calculator PWA.

- **Top Live Rate**: Shows `1$ = ₹XX.XX` at the top with automatic fallback across `open.er-api.com`, `frankfurter.dev`, and `currency-api` plus offline caching.
- **Install on Phone**: Appears on iOS and Android browsers (native one-tap install on Android; Share → Add to Home Screen guide on iOS), hidden on desktop and when installed.
- **Calculator Input**: Numeric-only input supporting `+`, `−`, `×`, `÷`, `%`, `()` with safe recursive-descent evaluation (`1200+18%` → `$1,416.00`) and tactile keypad.
- **Indian Rupee Formatting**: `en-IN` lakh/crore grouping, compact `Lakh`/`Crore` badge, tap-to-copy, calculation history, and light/dark themes.

## Development

```bash
npm install
npm run dev      # Dev server
npm test         # Vitest unit tests
npm run lint     # Oxlint
npm run build    # Type-check & build to dist/
npm run preview  # Preview dist/
```

