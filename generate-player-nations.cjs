const fs=require('node:fs'),vm=require('node:vm');
const file=process.argv[2];if(!file)throw Error('Pass the FC26 players.csv path');
function parse(text){let rows=[],row=[],field='',quoted=false;for(let i=0;i<text.length;i++){let ch=text[i];if(ch==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted}else if(ch===','&&!quoted){row.push(field);field=''}else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.length>1)rows.push(row);row=[];field=''}else field+=ch}if(field||row.length){row.push(field);rows.push(row)}return rows}
const rows=parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')),head=rows.shift(),col=n=>head.indexOf(n);
let idCol=col('player_id'),nationCol=col('nationality_name'),shortCol=col('short_name'),longCol=col('long_name');
if([idCol,nationCol,shortCol,longCol].some(i=>i<0))throw Error('Unexpected dataset columns');
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
let ctx=vm.createContext({});for(let f of ['rosters.js','future-stars.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
let teams=vm.runInContext('ROSTERS',ctx),ids=new Set(teams.flatMap(t=>t.players.map(p=>String(p.eaId||p.id||'')))),names=new Set(ctx.FUTURE_STARS_PLAYERS.map(p=>norm(p.name)));
let byId={},byName={},ambiguous=new Set();
for(let r of rows){let id=r[idCol],nation=r[nationCol];if(!nation)continue;if(ids.has(id))byId[id]=nation;
 for(let name of [r[shortCol],r[longCol]]){let key=norm(name);if(!names.has(key))continue;if(byName[key]&&byName[key]!==nation)ambiguous.add(key);else byName[key]=nation}}
for(let key of ambiguous)delete byName[key];
const tokens=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
for(let player of ctx.FUTURE_STARS_PLAYERS){
 let key=norm(player.name);if(byName[key])continue;
 let a=tokens(player.name);if(a.length<2)continue;
 let matches=rows.filter(r=>[r[shortCol],r[longCol]].some(n=>{
   let b=tokens(n);return b[0]===a[0]&&a.slice(1).some(t=>t.length>=4&&b.slice(1).includes(t));
 }));
 let ids=new Set(matches.map(r=>r[idCol]));
 if(ids.size===1&&matches[0][nationCol])byName[key]=matches[0][nationCol];
}
fs.writeFileSync('player-nations.js','// Nationalities from EAFC26-DataHub, data/players.csv (FC26).\n'+'globalThis.FC27_PLAYER_NATIONS='+JSON.stringify({byId,byName})+';\n');
console.log('Bundled',Object.keys(byId).length,'player IDs and',Object.keys(byName).length,'promo names');
