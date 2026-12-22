// Build a compact local identity index from the FC27 community CSV.
const fs=require('node:fs'),vm=require('node:vm');
function parse(text){
  let rows=[],row=[],field='',quoted=false;
  for(let i=0;i<text.length;i++){
    let ch=text[i];
    if(ch==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted}
    else if(ch===','&&!quoted){row.push(field);field=''}
    else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.length>1)rows.push(row);row=[];field=''}
    else field+=ch;
  }
  if(field||row.length){row.push(field);rows.push(row)}return rows;
}
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
let rows=parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,'')),head=rows.shift();
const get=(r,k)=>r[head.indexOf(k)]||'';
let ctx=vm.createContext({});vm.runInContext(fs.readFileSync('future-stars.js','utf8'),ctx);
let index=new Map();
for(let r of rows){
  let full=[get(r,'first_name'),get(r,'last_name')].filter(Boolean).join(' ');
  for(let n of [full,get(r,'common_name'),get(r,'full_name').replace(/^([^,]+),\s*(.+)$/,'$2 $1')]){
    let key=norm(n);if(!key)continue;
    let list=index.get(key)||new Map();list.set(get(r,'base_id'),r);index.set(key,list);
  }
}
let out={};
for(let [i,p] of ctx.FUTURE_STARS_PLAYERS.entries()){
  let matches=index.get(norm(p.name));
  if(matches?.size!==1)continue;
  let r=[...matches.values()][0],id=+get(r,'base_id'),height=+get(r,'height');
  if(!id)continue;
  out[i]={name:p.name,eaId:id,nation:get(r,'nation_name'),club:get(r,'club_name'),
    heightCm:height>140&&height<220?height:null};
}
fs.writeFileSync('fc27-promo-metadata.js','// FC27 community dataset, 2026-10-11. Unique exact normalized name matches.\n'+
  'globalThis.FC27_PROMO_METADATA='+JSON.stringify(out)+';\n');
console.log('Matched',Object.keys(out).length,'of',ctx.FUTURE_STARS_PLAYERS.length);
