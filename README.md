# Mythoria

A WoW-inspired idle MMO that runs in one HTML file. Open `index.html` in a browser, or deploy it to Cloudflare Pages.

Current version: 294

Production: https://mythoria-idle.pages.dev (Cloudflare Pages, automatic deployment from the `main` branch).

Legacy Netlify address: https://mythoria-idle.netlify.app (older build; retain it for local-save migration).

Leaderboard checks: `node tests/leaderboards-unit.cjs` and `CHROMIUM_PATH=/path/to/chromium node tests/leaderboards-smoke.cjs` (Playwright required for the latter). The tests use isolated fixtures, not real player scores.

Dungeon reward checks: `CHROMIUM_PATH=/path/to/chromium node tests/dungeon-loot-smoke.cjs` (Playwright required). Tests run without real player data.

Mythic+ checks: `CHROMIUM_PATH=/path/to/chromium node tests/mythic-affix-smoke.cjs` and `CHROMIUM_PATH=/path/to/chromium node tests/mythic-benchmark.cjs` (set `CONFIGS` and `SEEDS` for a larger local benchmark). Fixtures exercise the real automated combat loop and block production requests.

Mobile layout checks: `CHROMIUM_PATH=/path/to/chromium node tests/mobile-layout-smoke.cjs` (Playwright required). Runs entirely offline across phone and desktop viewports.

Multiplayer reconnect checks: `CHROMIUM_PATH=/path/to/chromium node tests/multiplayer-reconnect-smoke.cjs` (Playwright required). Simulated Firebase disconnections, presence re-registration, party roster, room-join retries and live group grace; production network requests are blocked.

Database budget checks: `CHROMIUM_PATH=/path/to/chromium node tests/database-budget-smoke.cjs` (Playwright required). Tests selected-board caching, server-verified scores, cooldowns and quota failure recovery without production requests.

Gear protection checks: `node tests/gear-protection-unit.cjs` and `CHROMIUM_PATH=/path/to/chromium node tests/gear-protection-smoke.cjs` (Playwright required for the latter). Tests full inventories, protected overflow, socket core preservation, confirms, and local persistence with no production requests. Normal drop rates, upgrade costs and combat balance are unchanged.

Gear comparison checks: `CHROMIUM_PATH=/path/to/chromium node tests/gear-comparison-smoke.cjs`. Tests full-loadout estimates, set gains/losses, transferred cores, trade-off protection, and phone/desktop layout. No production data or leaderboard formula changes.

Crafting probability checks: `node tests/crafting-odds-unit.cjs` and `CHROMIUM_PATH=/path/to/chromium node tests/crafting-odds-smoke.cjs`. Tests 700,000 offline rarity rolls and actual phone/desktop labels, including the catalyst toggle and exhaustion. Set `BASELINE` to the prior HTML to verify generator source is unchanged.

Zone 1 battle art: `CHROMIUM_PATH=/path/to/chromium node tests/zone1-art-smoke.cjs` (Playwright). Checks all seven Emberfall creatures, image decoding, signature charges/pounces/hops/claw rakes/hammerfists, spell projectiles in performance mode, hit animations, and reversion outside the starting zone. Set `PREVIEW_DIR` to save iPhone-sized screenshots. The Briarclaw Lynx and Mossback Troll replace the Thornback Stag and Briar Rat with identical encounter tuning. Eight coordinated stylized fantasy WebP assets are embedded in the standalone build; no additional network calls or gameplay changes.

Startup checks: `CHROMIUM_PATH=/path/to/chromium node tests/startup-smoke.cjs` (Playwright required). Tests hidden pre-boot prompt, mobile touch, desktop keyboard, delayed and failed fonts, real hero selection and local update mail without production requests.
