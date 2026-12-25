# USD₹

A minimal, offline-ready USD to INR converter, financial calculator, and hourly-to-monthly salary planner built as a Progressive Web App.

**Live App:** [sahuadarsh0.github.io/usd-inr](https://sahuadarsh0.github.io/usd-inr/)

---

## Visuals

### Mobile Experience

| Calculator + Tax Math (Light) | Hourly Salary Mode `$/h` (Dark) | History Sheet | Walkthrough |
| :---: | :---: | :---: | :---: |
| ![Mobile Calculator](docs/screenshots/mobile-calculator.png) | ![Mobile Hourly Salary](docs/screenshots/mobile-salary-dark.png) | ![Mobile History](docs/screenshots/mobile-history.png) | ![Mobile Walkthrough](docs/screenshots/preview.gif) |

### Desktop Experience

![Desktop Calculator](docs/screenshots/desktop-calculator.png)

---

## Functionalities

- **Live Spot Rate Header**: Always displays the current `1$ = ₹XX.XX` exchange rate at the top with a live/cached status dot and one-tap refresh. Automatically falls back across three no-key FX providers (`open.er-api.com` → `frankfurter.dev` → `@fawazahmed0/currency-api`) and caches the latest rate locally for offline use.
- **Calculator-Enabled Numeric Input**: Type or tap full arithmetic expressions (`+`, `−`, `×`, `÷`, `%`, `()`) directly inside the USD field. Non-numeric text is stripped automatically, and pasted formatted amounts like `$1,250.50` are cleaned on the fly.
- **Financial Percentage Semantics**: Evaluate markups, GST, tips, or discounts inline (`1200+18%` → `$1,416.00`, `200-15%` → `$170.00`) with real-time INR updates as you type.
- **Hourly Rate to Monthly INR (`$/h`)**: Switch from the top bar into salary mode, enter an hourly USD rate (e.g., `$40/hr`), and tune **hours/week** (`40h/w`), **daily hours** (`8h/d`), and **workdays/week** (`5d/w`) with smooth value transitions and hold-to-repeat steppers. Displays monthly USD & INR totals alongside daily, weekly, and annual INR breakdowns (`₹/d`, `₹/wk`, `₹/yr`).
- **Indian Rupee Formatting**: Formats output using `en-IN` lakh/crore comma grouping (`₹1,30,824.94`) with a compact `Lakh` / `Crore` badge for larger amounts.
- **One-Tap Copy & History**: Tap the INR figure or copy icon (`⧉`) to copy the exact numeric INR result, and press `=` to save calculations into the History drawer (`⏱`) for quick recall.
- **Phone-Only Home Screen Prompt**: Detects mobile browsers (iOS & Android) and surfaces a slim install bar on phones without cluttering desktop browsers or already-installed standalone apps.
- **Light & Dark Themes**: Respects system appearance and switches cleanly from the top bar (`☀` / `☾`).

---

## Use Cases

- **Remote Engineers & Freelancers**: Estimate monthly take-home pay in INR from hourly USD contracts (e.g., `$40/hr × 40h/w` across `5d/w` → `₹6.41 Lakh/mo`) and test schedule changes like `6d/w` or `35h/w` instantaneously.
- **SaaS, Cloud & AI API Billing**: Add multi-service USD invoices together and apply GST or taxes (`120+49+18%`) to see exact INR expenditure in one step.
- **International Shopping & Travel**: Check split bills, shipping fees, and discounts (`89.99×2-10%`) on a phone with offline support when roaming or on weak connections.
- **Invoice & Client Quoting**: Quickly convert project line items and copy clean INR figures into UPI, spreadsheets, or client messages.

---

## License

[MIT](LICENSE)


