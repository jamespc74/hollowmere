# Warrior illustrated preview

Based on production v293; preview only, with `?warriorPrototype=1`. Nothing is activated on production. No saves, game mechanics, multiplayer, leaderboard, Firebase or economy changes.

- Twelve curated appearances: two for each race/body combination. Both combat stances and four visible armor states are represented. The shield stance is painted as one complete upper body, with the natural shield arm and strap visibly integrated. The sword-grip artwork attaches at the cuff; the two matching human examples use the exact approved complete painted weapon. A shield is part of the stance presentation, not a separate equipped item.
- Actual weapon, leg, boot, chest and head tiers determine the visuals. Three standard gear appearance tiers; earned special skins keep their original art until matching versions exist. Named set-specific art is future work.
- Midnight slate, cool ivory and saturated amber interface with the dedicated moonlit sanctuary. Full silhouette fits between gear slots and on short phones. Character creation uses curated random appearances, high-detail portrait art and fixed footer navigation.
- Efficient separate on-demand body packs; normal v293 startup does not load the art. Test using `PREVIEW_SOURCE=$PWD PREVIEW_DIR=/tmp/warrior-preview CHROMIUM_PATH=/path/to/chromium node tests/warrior-coherent-smoke.cjs` with Playwright installed. Isolated checks tested all 384 body/stance/tier/helm configurations at 390x844, 320x568, 1280x800, preserved equipment and wardrobe settings, and confirmed normal non-preview startup.
- Latest suggested clothing color: midnight navy instead of burgundy, awaiting visual confirmation and application across all relevant tiers. The branch remains a preview.

Do not merge or publish without explicit approval. Verify production activation, versioned update mail, assets, and Discord announcement before reporting a release.
