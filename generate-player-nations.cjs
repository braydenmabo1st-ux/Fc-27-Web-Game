const fs=require('node:fs'),vm=require('node:vm');
const file=process.argv[2];if(!file)throw Error('Pass the FC26 players.csv path');
function parse(text){let rows=[],row=[],field='',quoted=false;for(let i=0;i<text.length;i++){let ch=text[i];if(ch==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted}else if(ch===','&&!quoted){row.push(field);field=''}else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.length>1)rows.push(row);row=[];field=''}else field+=ch}if(field||row.length){row.push(field);rows.push(row)}return rows}
const rows=parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')),head=rows.shift(),col=n=>head.indexOf(n);

let idCol=col('base_id'),nationCol=col('nation_name'),firstCol=col('first_name'),lastCol=col('last_name'),commonCol=col('common_name');
if([idCol,nationCol,firstCol,lastCol,commonCol].some(i=>i<0))throw Error('Expected FC27 dataset columns');
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
let ctx=vm.createContext({});for(let f of ['rosters.js','future-stars.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
let teams=vm.runInContext('ROSTERS',ctx),ids=new Set(teams.flatMap(t=>t.players.map(p=>String(p.eaId||p.id||''))));
let names=new Set(ctx.FUTURE_STARS_PLAYERS.map(p=>norm(p.name))),byId={},byName={},ambiguous=new Set(),nameCandidates=new Map();
const tokens=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
for(let r of rows){
 let id=r[idCol],nation=r[nationCol];if(!nation)continue;
 if(ids.has(id))byId[id]=nation;
 let full=[r[firstCol],r[lastCol]].filter(Boolean).join(' '),common=r[commonCol];
 for(let name of [full,common]){
   let key=norm(name);if(!names.has(key))continue;
   if(byName[key]&&byName[key]!==nation)ambiguous.add(key);else byName[key]=nation;
 }
 for(let p of ctx.FUTURE_STARS_PLAYERS){
   let a=tokens(p.name),b=tokens(full);if(a.length<2||a[0]!==b[0]||!a.slice(1).some(t=>t.length>=4&&b.slice(1).includes(t)))continue;
   let key=norm(p.name),arr=nameCandidates.get(key)||[];arr.push({id,nation});nameCandidates.set(key,arr);
 }
}
for(let key of ambiguous)delete byName[key];
for(let [key,arr] of nameCandidates)if(!byName[key]&&new Set(arr.map(x=>x.id)).size===1)byName[key]=arr[0].nation;
fs.writeFileSync('player-nations.js','// FC27 nationality data: mattabelhom/fc-27-players-dataset, 2026-10-11.\n'+'globalThis.FC27_PLAYER_NATIONS='+JSON.stringify({byId,byName})+';\n');
console.log('Bundled',Object.keys(byId).length,'player IDs and',Object.keys(byName).length,'promo names');
