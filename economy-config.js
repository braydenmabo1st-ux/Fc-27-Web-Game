// All progression and shop balance values live here.
globalThis.FC27_ECONOMY = {
  startingCoins: 3000,
  premiumCost: 10000,
  premiumXpMultiplier: 1.1,
  seasonDays: 28,
  seasonEpoch: '2026-01-01T00:00:00Z',
  levelXp: 100,
  levels: 30,
  dailyRerollCost: 500,
  dailyRerolls: 1,
  premiumExtraRerolls: 1,
  dailyStock: 4,
  stockRefreshCost: 1500,
  stockRefreshStep: 1500,
  pityStep: 5,
  pityGoldWeight: 3,
  pityMaxBonus: 15,
  matchCoins: { win: 250, draw: 150, loss: 100, goal: 20, maxGoals: 4 },
  matchXp: { win: 100, draw: 65, loss: 40, cleanSheet: 25, goal: 10 },
  difficultyCoinStep: 0.08,
  battle: { xpFactor: 0.35, minXp: 25, winCoins: 350, drawCoins: 225, lossCoins: 150, goalCoins: 25, maxGoals: 5 },
  chemistryWinThreshold: 22,
  // One player per pack. Weights sum to 100. Specialist favors midfielders.
  packs: {
    standard: { name: 'Standard Pack', coins: 1200, tokens: 2, weights: [55, 32, 12, 1] },
    specialist: { name: 'Midfield Specialist Pack', coins: 4200, tokens: 5, weights: [25, 43, 28, 4], positions: ['CM','CDM','CAM','LM','RM'] },
    volatile: { name: 'Volatile Pack', coins: 8500, tokens: 9, weights: [55, 15, 23, 7] }
  },
  daily: [
    { id:'daily-clean', title:'Lock it down', detail:'Win a match without conceding.', event:'cleanWin', target:1, xp:35, coins:250 },
    { id:'daily-score', title:'Clinical finishing', detail:'Score three or more goals in a match.', event:'threeGoals', target:1, xp:35, coins:250 },
    { id:'daily-win', title:'Match winner', detail:'Win two matches.', event:'win', target:2, xp:40, coins:300 },
    { id:'daily-shop', title:'Scout wisely', detail:'Buy a pack from the rotating shop.', event:'shopBuy', target:1, xp:25, coins:150 },
    { id:'daily-draw', title:'Stay solid', detail:'Finish a match without conceding.', event:'cleanSheet', target:1, xp:30, coins:200 },
    { id:'daily-play', title:'Match practice', detail:'Complete two matches.', event:'match', target:2, xp:30, coins:200 }
  ],
  weekly: [
    { id:'weekly-clean', title:'Defensive masterclass', detail:'Win three matches without conceding.', event:'cleanWin', target:3, xp:120, coins:900 },
    { id:'weekly-win', title:'Winning habits', detail:'Win five matches.', event:'win', target:5, xp:120, coins:900 },
    { id:'weekly-score', title:'Attacking patterns', detail:'Score at least three goals in three matches.', event:'threeGoals', target:3, xp:120, coins:900 },
    { id:'weekly-chem', title:'Club connections', detail:'Win two matches with at least 22 squad chemistry.', event:'chemWin', target:2, xp:120, coins:900 }
  ],
  milestone: [
    { id:'milestone-clean', title:'Fortress', detail:'Earn ten clean-sheet wins.', event:'cleanWin', target:10, xp:250, coins:1800 },
    { id:'milestone-win', title:'Club champion', detail:'Win twenty matches.', event:'win', target:20, xp:300, coins:2000 },
    { id:'milestone-score', title:'Attacking identity', detail:'Score at least three goals in ten matches.', event:'threeGoals', target:10, xp:250, coins:1800 }
  ],
  // Repeating reward patterns keep the full 30-level track easy to tune.
  freeRewards: [
    { type:'coins', amount:400 }, { type:'pack', pack:'standard' },
    { type:'coins', amount:600 }, { type:'tokens', amount:2 },
    { type:'cosmetic', name:'Club Spotlight' }
  ],
  premiumRewards: [
    { type:'cosmetic', name:'Aurora Crest' }, { type:'pack', pack:'specialist' },
    { type:'coins', amount:800 }, { type:'tokens', amount:3 },
    { type:'pack', pack:'volatile' }
  ]
};
