const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let c=vm.createContext({console,localStorage:{getItem:()=>null,setItem:()=>{}}});
for(let f of ['rosters.js','likeness.js','playstyles.js','future-stars.js','economy-config.js','objectives.js','ut-core.js'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f,'utf8'),c);
let bonny=c.UltimateTeam.pool.get('future-stars|11');
assert(bonny.player.appearance.skinToneHex!=='#aaa49e');
assert(bonny.player.appearance.hairStyle!=='bald');
assert(bonny.player.name.includes('Bonny'));
console.log('PASS promo appearance binding');
