const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c=vm.createContext({console,localStorage:{getItem:()=>null,setItem:()=>{}}});
for(let f of ['rosters.js','appearance-samples.js','likeness.js','playstyles.js',
  'futbin-future-stars.js','future-stars.js','fc27-promo-metadata.js','economy-config.js','objectives.js','ut-core.js'])
  vm.runInContext(fs.readFileSync(__dirname+'/../'+f,'utf8'),c);
assert.equal(c.FUTBIN_FUTURE_STARS.length,46);
assert.equal(c.FUTURE_STARS_PLAYERS[2].statsSource,'FUTBIN tracker snapshot');
assert.equal(c.FC27_PROMO_METADATA[2].nation,'England');
let rio=c.UltimateTeam.pool.get('future-stars|2');
assert.equal(rio.nation,'England');
assert.equal(rio.player.heightCm,170);
assert.equal(rio.player.eaId,80376);
assert(rio.player.appearance.skinToneHex!=='#aaa49e');
assert.equal(c.UltimateTeam.pool.get('future-stars|11').player.name.includes('Bonny'),true);
console.log('PASS FC27 promo identity and FUTBIN snapshot');
