# Mythoria

A WoW-inspired idle MMO that runs in one HTML file. Open `index.html` in a browser, or deploy it to Cloudflare Pages.

Current version: 283

Production: https://mythoria-idle.pages.dev (Cloudflare Pages, automatic deployment from the `main` branch).

Legacy Netlify address: https://mythoria-idle.netlify.app (older build; retain it for local-save migration).

Leaderboard checks: `node tests/leaderboards-unit.cjs` and `CHROMIUM_PATH=/path/to/chromium node tests/leaderboards-smoke.cjs` (Playwright required for the latter). The tests use isolated fixtures, not real player scores.

Dungeon reward checks: `CHROMIUM_PATH=/path/to/chromium node tests/dungeon-loot-smoke.cjs` (Playwright required). Tests run without real player data.
