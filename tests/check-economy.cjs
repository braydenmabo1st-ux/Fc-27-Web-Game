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
}
s.coins=100000;
for(let i=0;i<C.dailyStock;i++)U.buyPack('standard');
assert.throws(()=>U.buyPack('standard'),/sold out/);
before=s.coins;let refresh=U.refreshShop();
assert.equal(s.coins,before-refresh);assert.equal(O.stockPrice(s),C.stockRefreshCost+C.stockRefreshStep);
U.buyPack('standard');
let initial=U.packOdds('standard').gold;
for(let i=0;i<C.pityStep;i++)U.openOwnedPack('standard',()=>0);
assert(U.packOdds('standard').gold>initial,'Pity increases gold odds');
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
