# FC 27 progression and shop

Edit `economy-config.js` to tune prices, rewards, XP, stock, and pity. All
amounts below are the default values.

## Progression

- New clubs start with 3,000 Coins and one legacy Bronze Pack.
- Objectives reset at 00:00 UTC daily and Monday 00:00 UTC weekly. Milestones
  persist across seasons. Three daily objectives are shown from a rotating
  pool. A reroll costs 500 Coins, once per day, or twice with Premium.
- Objectives pay 25–300 XP and 150–2,000 Coins. Premium adds 10% to
  objective XP, rounded to the nearest whole XP. This bonus applies once and
  does not stack with itself. Match XP is separate.
- Each of 30 levels requires another 100 XP. Level 30 requires 3,000 XP.
  Premium costs 10,000 Coins and unlocks past eligible rewards immediately.
- Full Free track: 6,000 Coins, 12 Squad Battle Tokens, 6 Standard Packs,
  and 6 titles. Full Premium track: 4,800 Coins, 18 tokens, 6 Specialist
  Packs, 6 Volatile Packs, and 6 titles. Titles are cosmetic and can be equipped
  in Club. Premium is a local, Coin-based unlock.
- Seasons last 28 days, anchored at 2026-01-01 00:00 UTC. At rollover,
  pass XP, pass claims, and Premium reset. Club, currencies, titles, and
  milestone progress remain. Claim eligible rewards before rollover.
- Kickoff and Co-op base match rewards are 100/150/250 Coins for loss/draw/win,
  plus 20 per goal up to four; difficulty adds 8% per step. XP is 40/65/100,
  plus 10 per goal up to four and 25 for a clean sheet. Squad Battles uses
  its existing rank scoring, with XP equal to 35% of base points, minimum 25.

## Shop

Each new pack contains one player. Base probabilities are Bronze / Silver /
Gold / Promo. Specialist pulls favor midfield positions in each pool.

| Pack | Coins | Tokens | Base odds |
| --- | ---: | ---: | --- |
| Standard | 1,200 | 2 | 55% / 32% / 12% / 1% |
| Midfield Specialist | 4,200 | 5 | 25% / 43% / 28% / 4% |
| Volatile | 8,500 | 9 | 55% / 15% / 23% / 7% |

Every five consecutive Bronze/Silver pulls of a given pack add 3 to its
Gold weight, capped at 15 extra weight. Weights are then normalized to 100%.
Gold or Promo resets that pack's pity counter. The Store shows current odds.
Each pack has four purchases per UTC day shared across Coins and Tokens.
Refreshing all stock costs 1,500 Coins, increasing by 1,500 per refresh that day.
Existing unopened legacy packs remain openable.

## Verification

Run `node tests/check-economy.cjs` and `node tests/check-ultimate-team.cjs`.
The economy test covers claim duplication, reroll costs and limits, stock
refresh, normalized odds, pity, retroactive Premium claims, save restoration,
and season rollover. In the browser, check keyboard/controller focus, narrow
screen scrolling, pack reveal, and the optional sound/haptics toggle in Club.
