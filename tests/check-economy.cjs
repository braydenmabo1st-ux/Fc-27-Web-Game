const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path'),root=path.resolve(__dirname,'..'),storage=new Map();
const ctx=vm.createContext({console,structuredClone,localStorage:{
  getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)
}});
for(const file of ['rosters.js','likeness.js','playstyles.js','futbin-future-stars.js',
  'future-stars.js','thunderstruck.js','economy-config.js','objectives.js','ut-core.js'])
  vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx,{filename:file});
const U=ctx.UltimateTeam,O=ctx.FC27Objectives,C=ctx.FC27_ECONOMY,s=U.get();
assert.equal(s.coins,C.startingCoins);
const task=O.list(s).find(x=>x.tier==='daily');
assert(task);
U.awardMatch([3,0]);
U.onObjectiveProgress(task.event,task.target);
let before=s.coins,sp=s.sp;
let reward=U.onObjectiveClaim(task.id);
assert(reward&&s.coins===before+reward.coins&&s.sp===sp+reward.xp);
assert.equal(U.onObjectiveClaim(task.id),null,'Duplicate claim blocked');
let daily=O.list(s).find(x=>x.tier==='daily'&&!s.objectives.claimed[x.id]);
before=s.coins;U.objectiveReroll(daily.id);
assert.equal(s.coins,before-C.dailyRerollCost);
let another=O.list(s).find(x=>x.tier==='daily'&&!s.objectives.claimed[x.id]);
assert.throws(()=>U.objectiveReroll(another.id),/limit/);
for(let key of Object.keys(C.packs)){
  let odds=Object.values(U.packOdds(key));
  assert(Math.abs(odds.reduce((a,b)=>a+b,0)-1)<1e-9);
  assert(U.packOdds(key).thunderstruck+U.packOdds(key)['future-stars']+U.packOdds(key)['thunderstruck-icons']>0,key+' has promo odds');
}
assert(U.packOdds('standard')['thunderstruck-icons']>=.01,'Standard pack has at least 1% icon odds');
assert(U.packOdds('jumbo')['thunderstruck-icons']>U.packOdds('standard')['thunderstruck-icons']);
assert(U.packOdds('prime')['thunderstruck-icons']>U.packOdds('jumbo')['thunderstruck-icons']);
assert(U.packOdds('thunderGuaranteed')['thunderstruck-icons']>=.09,'Thunderstruck guarantee retains an Icon chance');
assert(U.packOdds('pickThunder')['thunderstruck-icons']>U.packOdds('thunderGuaranteed')['thunderstruck-icons'],'Higher-tier Thunderstruck picks improve Icon odds');
assert.equal(U.packOdds('futureGuaranteed')['thunderstruck-icons'],0,'Future Stars-only guarantees do not contain Thunderstruck Icons');
assert(U.packOdds('three85')['thunderstruck-icons']>0,'Rating guarantees with promo odds include a real Icon chance');
let iconPull=U.openPack('standard',()=>.999,'token');
assert.equal(iconPull[0].card.rarity,'thunderstruck');
assert.equal(iconPull[0].card.promo?.isIcon,true);
for(let [key,rarity] of [['futureGuaranteed','future-stars'],['thunderGuaranteed','thunderstruck']]){
  let pulls=U.openPack(key,()=>.5,'token');
  assert.equal(pulls.length,3);
  assert(pulls.some(p=>p.card.rarity===rarity),key+' guarantees its promo');
}
let guaranteedIcon=U.openPack('thunderGuaranteed',()=>0,'token');
assert(guaranteedIcon.some(p=>p.card.promo?.isIcon),'Thunderstruck guarantee can roll an Icon in its guaranteed slot');
let guaranteedStars=U.openPack('futureGuaranteed',()=>0,'token');
assert(guaranteedStars.every(p=>p.card.rarity==='future-stars'),'Future Stars-only guarantee stays in its own promo pool');
assert(Object.hasOwn(C.packs,'future_stars'));
assert(Object.hasOwn(C.packs,'thunderstruck'));
assert(Object.hasOwn(C.packs,'thunderstruck_icons')===false, 'Icon guarantees are excluded from the active store');
assert(Object.keys(C.packs).every(key=>Object.hasOwn(U.packs,key)), 'Every configured pack is registered in core');
let fsPick=U.openPack('pickFuture',()=>0,'token');
assert.equal(fsPick[0].choices.length,3);
assert(fsPick[0].choices.every(c=>c.rarity==='future-stars'));
let tsPick=U.openPack('pickThunder',()=>0,'token');
assert.equal(tsPick[0].choices.length,3);
assert(tsPick[0].choices.some(c=>c.promo?.isIcon),'Thunderstruck player picks can include Icons');
let dual=U.openPack('dual',()=>.5,'token');
assert(dual.some(p=>p.card.rarity==='future-stars'));
assert(dual.some(p=>p.card.rarity==='thunderstruck'));
let rated=U.openPack('three85',()=>0,'token');
assert.equal(rated.length,3);
assert(rated.every(p=>p.card.overall>=85));
assert(rated.some(p=>p.card.isPromo),'Rating upgrade has a promo chance');
assert(rated.some(p=>p.card.promo?.isIcon),'Rating upgrade promo slots can roll Thunderstruck Icons');
s.coins=100000;
for(let i=0;i<C.dailyStock;i++)U.buyPack('standard');
assert.doesNotThrow(()=>U.buyPack('standard'),'Shop packs are not stock capped');
before=s.coins;let refresh=U.refreshShop();
assert.equal(s.coins,before-refresh);assert.equal(O.stockPrice(s),C.stockRefreshCost+C.stockRefreshStep);
U.buyPack('standard');
let initial=U.packOdds('standard').gold;
for(let i=0;i<C.pityStep;i++)U.openOwnedPack('standard',()=>0);
assert.equal(U.packOdds('standard').gold,initial,'Configured pack odds remain transparent');
U.openPack('standard',()=>.999,'token');
assert.equal(s.objectives.pity.standard,0,'Promo resets pity');
s.sp=C.levelXp*3;
assert.equal(U.claimSeason(2,true),false);
U.unlockPremium();assert(U.claimSeason(2,true),'Retroactive premium claim');
assert.equal(U.claimSeason(2,true),false);
let snapshot=U.exportSave();U.restore(snapshot);
assert.equal(U.get().sp,snapshot.sp);
assert.equal(U.get().objectives.rerolls,1);
assert.equal(U.claimSeason(2,true),false);
assert.equal(U.get().objectives.pity.standard,0);
let clock=O.calendar(),copy=structuredClone(U.get());
O.sync(copy,clock.seasonEnd+1);
assert.equal(copy.sp,0);assert.equal(copy.premiumPassUnlocked,false);
assert.equal(copy.inventory.length,U.get().inventory.length);
console.log('PASS objectives, rerolls, stock, odds, pity, premium claims, persistence and rollover');

(async()=>{
  ctx.TextEncoder=TextEncoder;
  vm.runInContext(fs.readFileSync(path.join(root,'account-store.js'),'utf8'),ctx);
  const accounts=ctx.AccountStore;
  let a=await accounts.create('TestClubA','test-pass-a');accounts.transition(a.id);
  U.awardMatch([3,0]);let savedCoins=U.get().coins;
  let b=await accounts.create('TestClubB','test-pass-b');accounts.transition(b.id);
  assert.equal(U.get().coins,C.startingCoins);
  a=await accounts.signIn('TestClubA','test-pass-a');accounts.transition(a.id);
  assert.equal(U.get().coins,savedCoins,'Account switch preserves latest progress');
  console.log('PASS account save switching');
})().catch(e=>{console.error(e);process.exitCode=1});
