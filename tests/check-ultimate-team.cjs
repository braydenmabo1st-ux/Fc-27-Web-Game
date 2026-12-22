const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const p=require('node:path').resolve(__dirname,'..');
let storage=new Map(),ctx=vm.createContext({console,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}});
for(let f of ['rosters.js','likeness.js','playstyles.js','economy-config.js','objectives.js','ut-core.js']){
  // The catalog is available without rendering any badges.
  vm.runInContext(fs.readFileSync(p+'/'+f,'utf8'),ctx,{filename:f});
}
const run=s=>vm.runInContext(s,ctx);
let ut=ctx.UltimateTeam,s=ut.get();
assert.equal(ut.pool.size>1000,true);
assert.equal(Object.keys(ut.formationData).length,19);
assert(Object.values(ut.formationData).every(f=>f.roles.length===11&&f.xy.length===11));
assert.equal(ut.SQUAD_BATTLES_RANKS.length,12);
assert.equal(ut.SQUAD_BATTLES_RANKS.map(r=>r.id).join(','),'bronze_3,bronze_2,bronze_1,silver_3,silver_2,silver_1,gold_3,gold_2,gold_1,elite_3,elite_2,elite_1');
assert.equal(ut.SQUAD_BATTLES_RANKS[11].packRewards[0].type,'elite');
let counts=Object.fromEntries(ut.tiers.map(t=>[t,[...ut.pool.values()].filter(c=>c.tier===t).length]));
assert(Object.values(counts).every(n=>n>0));
assert.equal(s.squad.length,23);
assert.equal(ut.item(s.squad[0]).position,'GK');
assert.equal(ut.item(s.squad[11]).position,'GK');
assert.equal(new Set(s.squad.map(id=>ut.item(id).playerId)).size,23);
assert.equal(s.formation,'4-2-3-1');assert.equal(ut.chemistry().total<=33,true);
assert.equal(ut.setFormation('4-3-3'),true);assert.equal(s.formation,'4-3-3');
assert.equal(ut.setManager('mgr:spain'),true);assert.equal(s.managerId,'mgr:spain');
assert.equal(ut.buildSquad('highest','all'),true);assert.equal(s.squad.length,23);
let coins=s.coins,tokenPulls=ut.openTokenPack('bronze',()=>.01);assert.equal(tokenPulls.length,5);assert.equal(s.coins,coins);assert.equal(s.squadBattleTokens,0);
s.packTokens.bronze=0;coins=s.coins;let pulls=ut.openPack('bronze',()=>.95);
assert.equal(pulls.length,5);assert(pulls.every(p=>p.card.tier==='silver'));
assert.equal(s.coins,coins-675);assert(pulls.slice(1).every(p=>p.duplicate));
assert.throws(()=>ut.assign(0,pulls[0].id),/Goalkeepers/);
assert.equal(ut.assign(1,pulls[0].id),true);
let deck=ut.deck();assert.equal(deck.length,4);
assert.equal(Array.from(deck,d=>d.tierLabel).join(','),'Bad,OK,Decent,Hard');
assert(deck.every(d=>d.cards.length===18&&d.cards.every(c=>c.overall>=d.minOverall&&c.overall<=d.maxOverall)));
assert(deck.every(d=>new Set(d.cards.map(c=>c.league)).size===4),'Each opponent mixes all four leagues / international pool');
assert.equal(new Set(deck[0].cards.map(c=>c.playerId)).size,18);
let teams=ut.prepareBattle(deck[0].id,'Ultimate');
assert.equal(teams[0].players.length,18);assert.equal(teams[1].players.length,18);
assert.equal(teams[0].shape.length,11);assert.equal(teams[0].shape[0][0],50-ut.formationData['4-3-3'].xy[0][1]);
let reward=ut.finish([3,0]);assert(reward.points>100&&reward.coins>0);
assert.equal(s.matchesPlayed,1);assert.equal(reward.rank,'Bronze 1');assert(reward.tokensEarned>0);assert(s.claimedRanks.includes('bronze_2'));assert.equal(s.highestRank,'bronze_1');
 s.squadBattleTokens=6;let elitePulls=ut.openTokenPack('elite',()=>.5);assert(elitePulls.every(p=>p.card.overall>=85));assert.equal(s.squadBattleTokens,1);
assert.equal(ut.deck()[0].played,true);assert.equal(ut.finish([3,0]),null);
assert.throws(()=>ut.prepareBattle(deck[0].id,'Beginner'));
assert.throws(()=>ut.refresh(),/all 4 opponents/i,'Reset is gated until all four are played');
while(ut.deck().some(d=>!d.played)){let next=ut.deck().find(d=>!d.played);ut.prepareBattle(next.id,'World Class');ut.finish([2,1])}
assert.equal(s.matchesPlayed,4);let pointsAfterFirstDeck=s.points;ut.refresh();assert(ut.deck().every(d=>!d.played));assert.equal(s.points,pointsAfterFirstDeck);
while(s.matchesPlayed<12){let next=ut.deck().find(d=>!d.played);if(!next){ut.refresh();next=ut.deck().find(d=>!d.played)}ut.prepareBattle(next.id,'Ultimate');let ranked=ut.finish([2,0]);assert.equal(ranked.ranked,true);assert(ranked.points>0)}
assert.equal(s.matchesPlayed,12);
while(ut.deck().some(d=>!d.played)){let next=ut.deck().find(d=>!d.played);ut.prepareBattle(next.id,'Ultimate');ut.finish([2,0])}
ut.refresh();let replay=ut.deck()[0],rankPoints=s.points,tokens=s.squadBattleTokens;ut.prepareBattle(replay.id,'Ultimate');let unranked=ut.finish([4,0]);
assert.equal(unranked.unranked,true);assert.equal(unranked.points,0);assert.equal(s.points,rankPoints);assert.equal(s.squadBattleTokens,tokens);assert.equal(ut.deck()[0].played,true);
let before=s.points;while(ut.deck().some(d=>!d.played)){let next=ut.deck().find(d=>!d.played);ut.prepareBattle(next.id,'Beginner');ut.finish([0,1])}ut.refresh();assert.equal(ut.deck()[0].played,false);assert.equal(s.points,before);
assert.throws(()=>ut.importCards({version:9,cards:[]}));
let c=[...ut.pool.values()][0];assert.equal(ut.importCards({version:1,cards:[{teamId:c.teamId,playerId:c.playerId,league:c.league,overall:64}]}),1);
assert.equal(ut.pool.get(c.key).tier,'bronze');
let saved=JSON.parse([...storage.values()][0]);ut.restore(saved);assert.equal(ut.get().points,before);
let keepInventory=ut.get().inventory.length,keepTokens=ut.get().squadBattleTokens;ut.get().dailyPoints=620;ut.get().dailyMatches=3;ut.get().cycleKey='2000-01-01';ut.get().matchesPlayed=7;assert.equal(ut.rolloverDaily(),true);assert.equal(ut.get().matchesPlayed,0);assert.equal(ut.get().dailyPoints,0);assert.equal(ut.get().inventory.length,keepInventory);assert.equal(ut.get().squadBattleTokens,keepTokens);let daily=ut.claimDaily();assert.equal(daily.coins,62);assert.equal(daily.tokens,1);assert.equal(ut.get().packTokens.bronze>0,true);assert(ut.nextResetAt()>new Date());
console.log(JSON.stringify({result:'PASS',pool:ut.pool.size,tiers:counts,deck:deck.length,squad:s.squad.length,chemistry:ut.chemistry().total,reward,save:true,import:true,duplicates:true}));

