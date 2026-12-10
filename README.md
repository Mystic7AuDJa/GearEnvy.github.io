# Gear Envy

Is this better? Paste gear from the SevenSins `!raid` game and see if it beats what you're wearing.

**Use it:** https://mystic7audja.github.io/GearEnvy.github.io/

Static page, no sign-in, nothing leaves your browser. The **Theme** button in the header switches
between Auto (your device setting), Light and Dark.

## How to use

1. Pick your class.
2. **What you're wearing:** paste the stat line from your Discord gear view
   (`STR 48 | STA 77 | INT 13 | ... | MDEF 58`), then one line per worn item.
   Item names in the gear dropdowns can't be copied, so type them the way the menu shows them:
   ```
   2H: Fortifying Iron Katana of the Champion | ATK 19 | M.ATK 19 | STR +1 | STA +9 | INT +1 | WIS +1 | DEX +1 | AGI +1
   Helm: Wooden Helm | DEF 1 | MDEF 1
   ```
   The name only needs to end in the item type (`Katana`, `Cap`, `Greaves`, ...). The stats are what count.
3. **Gear you're eyeing:** paste `/inv` output, an item inspect from the GilgamEXP bot, a trade-hall
   post, or type lines. Colour codes and code fences are fine. An item inspect looks like this and
   both lines are read together:
   ```
   Versatile Iron Katana of Evasion [★] (Katana 2H, common):
   ATK 19 | M.ATK 19 | STR +2 DEX +1 | AVOID +8 | useable by: Samurai | (you own 1)
   ```
   When the bot lists `useable by:`, that list decides who can wear it. A `[★]` (high roll) is shown on the card.

Each item gets a verdict:

| Verdict | Means |
|---|---|
| ENVY IT | Upgrade |
| MEH | Sidegrade (within 1% of your total) |
| PASS | Downgrade |
| CAN'T WEAR | Your class can't use it, or a two-hander blocks the offhand |

"I put this on" moves an item into your worn list and recalculates the stat line.
**Copy share link** puts everything in the URL so others see the same comparison.
**Copy for Discord** gives a coloured block (under 2000 characters) with the link.

## Builds

Pick a build in box 1: **Auto** (per-role weights below), **Tank**, **Healer**, **Bruiser**,
**Glass Cannon** or **Support**. Every build puts your class's main stat first (STA for Dragoon,
Knight and Samurai; WIS for Bard, Chemist and White Mage; STR for Freelancer and Ninja; DEX for
Ranger; INT for Black Mage). The main stat gets a bonus worked out for your class and build, so one
point of it is always worth more than one point of anything else. The other stats then fill in by
the build:

| Build | After the main stat | Skill focus |
|---|---|---|
| Tank | DEF, MDEF and HP heavy, some damage, some skill speed | Survival |
| Healer | WIS, MDEF, skill speed (more heals) | Healing |
| Bruiser | damage stat, with real DEF/MDEF | Balanced |
| Glass Cannon | damage stat almost only; DEF/MDEF/HP barely count | Damage |
| Support | skill speed (buff uptime), WIS, MDEF | Support |

"Damage stat" is M.ATK for Black and White Mage and ATK for everyone else. Each build's fill weights
can be changed under **Weights** and go into share links.

## Skill picks

Set your level and a focus (Balanced, Damage, Survival). The Skills panel shows what to put in
`!skill1`, `!skill2`, `!skill3` (Chemist from 50, White Mage from 90) and `!ultimate`, plus every
skill ranked, with locked ones greyed out.

Skill numbers are the raid guide's (edited Nov 30 2026). Each skill becomes value per second:

- **Damage:** total % of weapon (hits + damage over time) / cooldown. Ignoring defense counts as x1.15,
  "+X% under 50% HP" as half of X, "always crits" at the crit multiplier.
- **Party buffs:** +damage, +damage taken on the boss, attack speed and crit, times uptime
  (buff length / cooldown), against a party doing about 900% of your weapon per second.
- **Mitigation:** party damage reduction and boss damage-down, times uptime. Protect/Shell-type
  effects only cover normal attacks or casts, so they count half.
- **Self defense:** dodge, parry and damage reduction uptime. "Dodges the next 2 normal attacks"
  assumes the boss swings every 3 seconds. A second avoidance skill only counts time the first
  doesn't already cover.
- **Healing:** healing power per second; 1% max HP counts as 15% healing power; party heals and
  shields count for 6 people.
- **Ultimates** are once per battle, so their value is spread over a 60 second fight.
- **Fight length:** raids run up to 2 minutes (set under Skills; default 120s, lower it for early
  rounds). Skills are counted in whole uses per fight, first use at 0s, so a cooldown cut only pays
  when it fits another use in before the timer.
- **AGI:** paste your stat line in box 2 and cooldowns shrink by your AGI. Each picked skill shows its
  uses per fight and the AGI where it gets one more (for example "13 uses per 120s fight · 14 at AGI 86").
  Gear scoring values AGI by the extra uses it gives your picked skills, so AGI that doesn't reach the
  next breakpoint is worth nothing, and cards say when an item adds or loses a use. Ninja and Ranger cooldowns in the guide already include class speed; AGI is
  applied on top of those (not yet confirmed in game).

Role weights: DPS mostly damage and party buffs; tanks weigh self defense and party mitigation
heavily; healers weigh healing double. Damage and Survival focus shift those weights.
A few skills can't be reduced to numbers (Mimic, revives, Encore, Zanmaken) and carry a fixed
value with a note. Chocobo Kick is flagged: it kicks you from the raid unless Chonk is fed.

## How it scores

Two parts.

**Stat formulas** (fitted to five Samurai gear sheets; every stat matched exactly):

| Stat | Formula |
|---|---|
| HP | `6 x STA + 30` |
| ATK | `weapon ATK + STR` |
| M.ATK | `weapon M.ATK + INT` |
| DEF | `gear DEF + 2 x STA + round(2/3 x STR)` |
| MDEF | `gear MDEF + 2 x WIS + round(2/3 x INT)` |
| Skill cooldown | `base / (1 + AGI / (AGI + 200))`, ultimates excluded |

The cooldown formula matches seven in-game cooldowns at AGI 71 and 76 to the hundredth of a second.
Attack speed (ASPD) does not change cooldowns.

Combat rules from players: hit damage is `ATK x skill% - boss DEF`,
CRIT is 1% crit chance per point, ASPD speeds up basic attacks only (counted as half your damage),
AGI speeds up skills (the other half). ASPD does nothing for Black Mage and White Mage, whose
attacks are magic. CRIT and ASPD are valued as a percentage of your current ATK
(M.ATK for casters).

**M.DMG** adds a flat amount to each basic attack and each ultimate hit, for Black Mage and White
Mage only (their basic attacks are magic). It doesn't touch skills, so one M.DMG is worth a fraction
of one M.ATK:

`(basic attacks + ultimate hits) / (basic attacks + skill % + ultimate %)` per fight

Basic attacks are assumed every 3 seconds before ASPD, and to be half of non-ultimate damage. That
puts M.DMG at 0.5 of M.ATK with no ultimate, about 0.36 with Flare, 0.3 with Meteor and 0.2 with
Ultima. ASPD doesn't speed up caster attacks, so it doesn't change these numbers. The ultimate is
the one the Skills panel picks for your level.

Avoidance (AVOID, shown as DODGE in older `/inv` output) is 1% per point of your class's own
defensive roll, on top of the built-in rates from the guide:

| Class | AVOID adds to | Built in |
|---|---|---|
| Samurai | parry | 25% parry, 10% dodge |
| Knight | block | 25% block, 5% dodge, 5% parry |
| Dragoon | dodge | 25% dodge, 10% parry |
| Ranger | dodge | 10% dodge |
| Ninja, Freelancer | dodge | 5% dodge, 5% parry |
| Healers, Black Mage | dodge | none |

Dodge, parry and block are separate rolls, and only boss normal attacks can be avoided (casts
can't, except through skills like Smoke Bomb). Avoidance is valued as effective HP: with half of
boss damage assumed to be normal attacks, HP lasts like `HP / (0.5 x hit chance + 0.5)`. Points
are worth more on classes that already avoid a lot.

**Weights:** how much one point of each stat is worth to tanks, melee, ranged, casters and healers.
These are guesses. Open **Weights** on the page to change them; your changes are saved in your browser
and go into share links.

Comparisons use your whole character before and after the swap, so the rounding in DEF/MDEF is exact
when you paste your stat line. Without it the page estimates and says so.

## Known gaps

- Formulas are only confirmed on Samurai. If a Ranger's ATK comes from DEX instead of STR, Ranger
  scores are off. A stat line plus worn items from other classes will settle it. The page warns when
  your stat line doesn't match the formulas.
- DEX doesn't change anything on the gear sheet, so its real effect is unknown (weighted 0.1).
- Necklace and Ring: unless the bot's `useable by:` list is pasted, they're treated as wearable by everyone.
- Prefix and suffix bonuses aren't listed in the guide. When a pasted line has no ATK/DEF numbers,
  the guide's material table fills them in, which misses prefix bonuses (Stalwart adds DEF).
- Skill picks rest on assumptions the guide doesn't state: boss swing speed, healing power, crit
  damage, party size and fight length. They're good for comparing skills within a class, not for
  exact numbers.

## Run locally

ES modules don't load from `file://`, so serve the folder:

```
python -m http.server 8000
```

then open http://localhost:8000. Tests need Node 20+:

```
npm test
```

## Credits

Game by SevenSins. Class, equipment and skill data from TidusZecht's
[raid guide](https://pastebin.com/ci4daCFB) and Belthesar's
[SevenSins Raid Tools](https://belthesar.github.io/sevensins-raid-tools/).
Damage math credits in the guide go to Xyfreak and Rabidamoeba.

Fan-made, not affiliated with SevenSins. MIT licence, see `LICENSE`.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).
