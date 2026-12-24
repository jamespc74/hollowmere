# Mythoria visual direction: Moonlit dark fantasy

**Design principle:** vibrant against darkness, grounded materials, sharp illustrated detail. The hero, monster, item or spell should be the point of highest contrast, not the surrounding UI.

## The shared palette

| Role | Color | Use |
|---|---|---|
| Midnight charcoal | `#07121B` | Main background, deepest shadows |
| Deep navy | `#0E1C29` | Panels, equipment slots, cards |
| Slate blue | `#172A39` | Raised panels, navigation, structural depth |
| Blue-gray edge | `#405968` | Quiet borders and separators |
| Amber gold | `#DF9A31` | Primary controls, trim, active accents |
| Luminous gold | `#FFC45A` | Important values, titles and rune glow |
| Cool ivory | `#E6F0F5` | Primary readable text |
| Blue-gray | `#9FB9CA` | Supporting text |
| Moonlit teal | `#2BA8B5` | Environmental rim lighting and magical atmosphere |
| Natural oatmeal linen | `#BFB4A1` | Undyed textile sleeves and basic shirts |
| Neutral charcoal cloth | `#292C2E` | Trousers, tabards and other textile shadows |
| Weathered wood and leather | `#544637` | Real material details, never the general UI panel color |

These swatches describe lighting/material roles, not flat fills for painted assets. Preserve material texture, highlights and depth.

## Character and equipment art
- Hand-painted, richly detailed dark fantasy; coherent head, neck, torso and anatomically correct grips. Shield arm, strap, hand and shield must read as one continuous painting; blade must clear the leg. No pasted heads, cut-off fingers, fake hilt connections or floating equipment.
- Base clothing: natural linen shirt, charcoal trousers, real leather boots/bracers. High-tier armor: steel or blackened steel with readable gold/silver metal, neutral cloth underlayers. Avoid crimson velvet or saturated costume-colored fabric as the standard. Shield backs are practical weathered wood or charcoal-stained wood/leather; gold/silver metal trim matches the tier.
- Gear upgrades change genuine materials, silhouettes and embellishment, not only tint; named sets and cosmetics retain distinct identities.
- Character art fits fully in an equipment stage, including both weapons, with breathing room and sharp detail on small phones. Item slots depict the actual object only at aligned sizes.

## Environments, beasts and magic
- Dedicated character sanctuary: a stormy medieval castle courtyard, crenellated charcoal-stone towers and Gothic arches, cool slate-blue moonlight, warm torchlight, fog, embers and a gold rune aura. Uncluttered stone-paved floor and quiet dark edges. No saturated forest-green or teal cast in the character showcase; teal remains available for biome lighting and magical effects.
- Zone environments retain biome identity, but share the same value range, lighting quality, texture sharpness and art direction. Warm lava, green forest, frost blue and other biome colors belong to the world and spell effects, not unrelated UI themes.
- Make combat effects clear and purposeful; preserve visual readability around HP bars, damage, targets and party members.

## Interface rules
- Midnight slate panels and cool ivory text throughout the new visual direction. Gold is an intentional accent, not a brown panel fill.
- Rarity colors remain small semantic indicators (item borders, gems, rarity labels), not full-screen backgrounds.
- Preserve the current game's layout/functionality unless an approved design replaces it; mobile and desktop tests, actual gear swaps, detailed zoom and visual review before release.
- This direction is the standard for future art work. Existing live screens and other zones are not automatically recolored: roll out matched, reviewed upgrades in stages.

- Round the hero card, inset equipment area, gear slots and controls. Use a compact clear name header without the legacy cartoon crest; earned crests remain available in existing profile contexts. On phones pin the navigation bar at the viewport bottom and leave a visible buffer above it; shorter phones must scroll completely clear of the bar.

- Approved header layout: show name and level/class directly; one closed-by-default **Hero options** disclosure contains subclass, season, journal, switch hero, race/combat style, and helm/armor display toggles. Preserve original control actions; compact equipment heading displays current combat style. Keep the larger art, stats, and actions clear of the pinned bottom navigation. This is the pattern for future classes. Verified by the hero options smoke test.
