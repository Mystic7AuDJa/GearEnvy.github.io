# Changelog

## 1.9.1 - 2026-12-10

- ASPD is worth nothing to Black Mage and White Mage (casters' attacks aren't sped up)
- M.DMG for casters no longer rises with ASPD

## 1.9.0 - 2026-12-10

- M.DMG only adds to basic attacks and ultimate hits, for Black Mage and White Mage
- M.DMG value depends on your ultimate and ASPD (about 0.2 to 0.6 of an M.ATK, was a fixed 0.67)
- ASPD is worth more to a Black or White Mage carrying M.DMG
- M.DMG no longer counts for Bard and Chemist

## 1.8.0 - 2026-12-10

- Theme button in the header: Auto (follows your device), Light, Dark; saved per browser

## 1.7.1 - 2026-12-10

- New chocobo icon for the header, browser tab, phone home screen and link previews

## 1.7.0 - 2026-12-10

- AVOID adds to the class's own roll: parry for Samurai, block for Knight, dodge for others
- Built-in class dodge/parry/block from the guide counted, so AVOID is worth more on tanks
- Avoidance only protects against boss normal attacks (assumed half of boss damage)
- Cards and the Discord block say "parry +3" / "block +3" instead of "AVOID +3"

## 1.6.0 - 2026-12-10

- Fight length setting (default 120s): skills counted in whole uses per fight
- Picked skills show uses per fight and the AGI needed for one more
- AGI in gear scoring counts extra uses of your picked skills, not a smooth percentage
- Gear cards and the Discord block note "+1 Third Eye per fight" when an item crosses a breakpoint
- Ultimates spread over the fight length instead of a fixed 60s

## 1.5.0 - 2026-12-10

- Builds: Tank, Healer, Bruiser, Glass Cannon, Support (plus Auto)
- Each build keeps the class's main stat first, then fills in with its own weights
- Build sets the skill focus; new Healing and Support focus for the planner
- Build and its weights go into share links and the Discord block

## 1.4.0 - 2026-12-10

- AGI speeds up skills: cooldown = base / (1 + AGI / (AGI + 200)), fitted to in-game cooldowns
- Skills panel shows your real cooldowns when your stat line is pasted
- ASPD only counts toward basic attacks; AGI is scored as skill speed
- CRIT counted as 1% crit chance per point
- Remedy's shield and Esuna's heal hit one ally, not the whole party

## 1.3.0 - 2026-12-07

- Skills panel: best !skill1/!skill2/!skill3/!ultimate for your class, level and focus
- All ten classes' skills from the Nov 30 raid guide, ranked with reasons
- Rods, bows, harps, spears and staves are two-handed (blocks shields)
- Chemists can use Bronze shields
- Missing ATK/DEF on pasted lines filled from the guide's material tables
- Share links and the Discord block include level, focus and skill picks

## 1.2.0 - 2026-12-06

- Reads GilgamEXP item inspects (name line + stats line), on one or two lines
- Uses the bot's "useable by" list for who can wear an item
- Shows rarity and the [★] high-roll mark on cards
- "I put this on" writes a clean gear-menu line for any input format

## 1.1.0 - 2026-12-06

- Avoidance (AVOID / DODGE / PARRY / EVASION) counted as flat 1% dodge/parry per point
- Avoidance valued as effective HP instead of a fixed weight; the DODGE weight box is gone

## 1.0.0 - 2026-12-06

- Stat model fitted to Samurai gear sheets (HP, ATK, M.ATK, DEF, MDEF)
- Reads `/inv` lines, gear-menu lines and hand-typed lines; strips Discord colour codes
- Verdicts: ENVY IT / MEH / PASS / CAN'T WEAR, with stat changes per item
- Best loadout from everything pasted
- Stat-line check that flags missing or mistyped worn items
- "I put this on" updates the worn list and stat line
- Editable weights per role, saved in the browser
- Share links (state in the URL) and a Discord copy block under 2000 characters
