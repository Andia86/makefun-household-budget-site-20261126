# Home Ledger — a household budget site

[![make.fun bounty](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![make.fun rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Andia86/makefun-household-budget-site-20261126/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![make.fun reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Andia86/makefun-household-budget-site-20261126/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

An entry for the make.fun bounty **best-household-budget-site-20261126-1457** ("Make the best household budget site").

Home Ledger is a complete household budget site that runs entirely from static files — no build step, no network request, on desktop and on a phone. A household can:

- **See the month at a glance** — income, spending, what's left and the savings rate, a spending-by-category donut, a day-by-day spending chart, budget progress and the next bills due.
- **Keep the ledger** — every income and expense with date, payee, category and note; search and filter; add, edit and delete entries; running totals that always agree with the dashboard.
- **Set budgets that warn** — a monthly limit per category with progress bars, pace checks against the day of the month, and clear over-budget flags.
- **Understand the trend** — six months of income against spending, a savings-goal tracker, top payees, daily averages, and one-click export/import of the whole ledger as JSON or CSV.

Everything is stored in the browser's local storage, so the household's figures persist between visits and never leave the device.

## Layout

- `main.ts` — the hand-in program (Node 22): copies `app/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored library.
- `app/` — the site: `index.html` plus one file per job (`data.js` seed figures and categories, `store.js` persistence and maths, `charts.js` hand-drawn SVG charts, `views.js` the four pages, `main.js` the router).
- `screenshots/` — four renders of the running site (dashboard cover, budgets, transactions, and the insights page at a phone's size).
- `serve.ts` — a tiny local server: `node serve.ts` then open the printed address.

## License

MIT — see `LICENSE`.
