// Import the user-supplied compact Thunderstruck gameplay table.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const input = fs.readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, '').trim()
  .replace(/^PlayerOVRPOSPACSHOPASDRIDEFPHYPlayStyles \(Gameplay\)/, '');
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, 'thunderstruck.js'), 'utf8'), context);
const cards = context.THUNDERSTRUCK_PLAYERS;
const pieces = input.split(/\s*\[Preset\]\s*/).filter(Boolean);
if (pieces.length !== cards.length && pieces.length !== cards.length-1) throw Error('Unexpected number of rows: ' + pieces.length);
const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const rows = pieces.map((piece, index) => {
  const m = piece.match(/^(.*?)(\d{2})(GK|CB|LB|RB|CDM|CAM|CM|LM|RM|LW|RW|ST)(\d{12})(.+)$/);
  if (!m) throw Error('Cannot parse row ' + index);
  const card = cards[index], name = normalize(m[1]), expected = normalize(card.name);
  const tokens = card.name.split(' ').map(normalize).filter(t => t.length > 3);
  if (+m[2] !== card.overall || m[3] !== card.position ||
      !(name.includes(expected) || expected.includes(name) || tokens.some(t => name.includes(t)))) {
    throw Error('Identity mismatch at ' + index + ': ' + m[1] + ' / ' + card.name);
  }
  const stats = m[4].match(/\d{2}/g).map(Number);
  const styles = m[5].split(',').map(s => s.trim()).filter(Boolean);
  return { name:card.name, stats, styles };
});
const output = '/* User-provided gameplay presets. Enhanced traits are unspecified. */\n' +
  'globalThis.THUNDER_GAMEPLAY_PRESETS=' + JSON.stringify(rows, null, 2) + ';\n' +
  `for(const row of THUNDER_GAMEPLAY_PRESETS){
    const card=THUNDERSTRUCK_PLAYERS.find(p=>p.name===row.name);
    if(!card)continue;
    const keys=card.position==='GK'?['div','han','kic','ref','spd','pos']:['pac','sho','pas','dri','def','phy'];
    card.stats=Object.fromEntries(keys.map((k,i)=>[k,row.stats[i]]));
    card.playstyles=row.styles.map(s=>({
      'Sweeper Keeper':'rush_out','Long Throw':'far_throw','Reflexes':'far_reach'
    })[s]||s);
    card.playstylesPlus=[];
    card.playstyleStatus='user gameplay preset';
    card.playstyleSource=null;
  }\n`;
fs.writeFileSync(path.join(root,'thunder-gameplay-presets.js'),output);
console.log('Imported '+rows.length+' Thunderstruck gameplay presets.');
