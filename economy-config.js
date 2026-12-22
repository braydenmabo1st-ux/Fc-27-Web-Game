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
  promoPools:['future-stars','thunderstruck','thunderstruck-icons'],
  // Per-player-slot Icon odds for packs that can include Thunderstruck.
  // Future Stars-only guarantees never use this table because they have no
  // Thunderstruck slot or pool.
  iconDropRates:{
    standard:0.01, jumbo:0.025, prime:0.05, promoChance:0.09,
    promoGuarantee:0.12, upgrade:0.03, stormSurge:0.06,
    highPick:0.19, elite:0.30
  },
  packTiers:{
    standard:'standard', jumbo:'jumbo', prime:'prime', specialist:'standard', volatile:'prime',
    future_stars:'promoChance', thunderstruck:'promoChance',
    futureGuaranteed:'promoGuarantee', thunderGuaranteed:'promoGuarantee', promoGuaranteed:'promoGuarantee', dual:'promoGuarantee',
    pickFuture:'promoChance', pickThunder:'highPick', pickPromo:'highPick',
    two84:'upgrade', three85:'upgrade', five85:'upgrade', ten85:'highPick', three86:'highPick', five83:'upgrade'
  },
  packs: {
    standard:{name:'Standard Pack',coins:1200,tokens:2,count:3,weights:[55,32,10.24,0.8,0.96,1]},
    jumbo:{name:'Jumbo Pack',coins:4500,tokens:5,count:6,weights:[25,38,29,5.8,0.2,2]},
    prime:{name:'Prime Pack',coins:9000,tokens:10,count:8,weights:[8,22,46,16,4,4]},
    future_stars:{name:'Future Stars Chance Pack',coins:6500,tokens:7,count:4,weights:[15,25,35,22,2,1],promoPool:'future-stars'},
    thunderstruck:{name:'Thunderstruck Chance Pack',coins:7000,tokens:8,count:4,weights:[15,25,32,20,6,2],promoPool:'thunderstruck'},
    futureGuaranteed:{name:'Guaranteed Future Stars Pack',coins:14000,tokens:14,count:2,weights:[0,0,0,100,0,0],guarantees:['future-stars']},
    thunderGuaranteed:{name:'Guaranteed Thunderstruck Pack',coins:16000,tokens:16,count:2,weights:[0,0,0,0,100,0],guarantees:['thunderstruck']},
    promoGuaranteed:{name:'Guaranteed Promo Pack',coins:12500,tokens:12,count:2,weights:[0,0,0,40,60,0],guarantees:['promo']},
    dual:{name:'Future Stars + Thunderstruck Pack',coins:15000,tokens:15,count:0,weights:[0,0,0,50,50,0],guarantees:['future-stars','thunderstruck']},
    pickFuture:{name:'1 of 3 Future Stars Pick',coins:18000,tokens:18,count:0,weights:[0,0,0,100,0,0],guarantees:['future-stars'],pick:3},
    pickThunder:{name:'1 of 3 Thunderstruck Pick',coins:20000,tokens:20,count:0,weights:[0,0,0,0,100,0],guarantees:['thunderstruck'],pick:3},
    pickPromo:{name:'1 of 3 Promo Player Pick',coins:17500,tokens:18,count:0,weights:[0,0,0,35,65,0],guarantees:['promo'],pick:3},
    two84:{name:'2 × 84+ Upgrade',coins:10000,tokens:10,count:0,promoChance:.03,weights:[0,0,100,0,0,0],guarantees:['84+','84+']},
    three85:{name:'3 × 85+ Upgrade',coins:16500,tokens:16,count:0,promoChance:.05,weights:[0,0,100,0,0,0],guarantees:['85+','85+','85+']},
    five85:{name:'5 × 85+ Upgrade',coins:26000,tokens:25,count:0,promoChance:.07,weights:[0,0,100,0,0,0],guarantees:['85+','85+','85+','85+','85+']},
    ten85:{name:'10 × 85+ Club Builder',coins:48000,tokens:45,count:0,promoChance:.12,weights:[0,0,100,0,0,0],guarantees:Array(10).fill('85+')},
    three86:{name:'3 × 86+ Upgrade',coins:22000,tokens:22,count:0,promoChance:.1,weights:[0,0,100,0,0,0],guarantees:['86+','86+','86+']},
    five83:{name:'5 × 83+ Upgrade',coins:12000,tokens:12,count:0,promoChance:.04,weights:[0,0,100,0,0,0],guarantees:['83+','83+','83+','83+','83+']},
    specialist:{name:'Midfield Specialist Pack',coins:4200,tokens:5,count:3,weights:[25,43,27,3,1,1]},
    volatile:{name:'Volatile Pack',coins:8500,tokens:9,count:5,weights:[55,15,20,5,2,3]}
  },
  promoTokenRewards:{milestone:2,iconMilestone:3,weekly:1},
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
  promo: [
    {id:'promo-lineup',title:'Promo chemistry',detail:'Win two matches with a Future Stars or Thunderstruck player in your squad.',event:'promoWin',target:2,xp:160,coins:700,pack:'future_stars'},
    {id:'promo-finishing',title:'Storm finish',detail:'Score three goals in a match with a Thunderstruck player selected.',event:'promoThreeGoals',target:1,xp:180,coins:800,pack:'thunderstruck'},
    {id:'promo-pursuit',title:'Special card scout',detail:'Open three packs from the promo store.',event:'promoPackOpen',target:3,xp:100,coins:500}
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
