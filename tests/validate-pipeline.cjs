// Run from the project root with node tests/validate-pipeline.cjs.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),out=path.join(root,'validation');fs.mkdirSync(out,{recursive:true});
const V={add:(a,b)=>a.map((x,i)=>x+b[i]),sub:(a,b)=>a.map((x,i)=>x-b[i]),mul:(a,s)=>a.map(x=>x*s),
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  norm:a=>{let n=Math.hypot(...a)||1;return a.map(x=>x/n)}};
function mm(a,b){let c=new Array(16).fill(0);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c}
function model(p=[0,0,0],r=[0,0,0],s=[1,1,1]){
  let [x,y,z]=r,a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
  let m=mm(mm([c,0,-d,0,0,1,0,0,d,0,c,0,0,0,0,1],[1,0,0,0,0,a,b,0,0,-b,a,0,0,0,0,1]),[e,f,0,0,-f,e,0,0,0,0,1,0,0,0,0,1]);
  for(let j=0;j<3;j++)for(let i=0;i<3;i++)m[j*4+i]*=s[j];m.splice(12,3,...p);return m;
}
let draws=0,invalid=0;
const Engine={V,mm,model,createMesh:data=>{if(data.some(x=>!Number.isFinite(x)))invalid++;return {count:data.length/9}},
  releaseMesh(){},draw:(mesh,m)=>{draws++;if(m?.some(x=>!Number.isFinite(x)))invalid++},shadow(){},cameraDistance:()=>100,
  createTexture:()=>null,releaseTexture(){}};
let ctx=vm.createContext({Engine,document:{},console,Float32Array,Math});
for(let f of ['rosters.js','likeness.js','footballer-rig.js','players.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
const run=s=>vm.runInContext(s,ctx);
let teams=run('ROSTERS'),rows=[];
for(let t of teams)for(let p of t.players)rows.push({team:t.name,teamId:t.id,league:t.league,id:p.id,eaId:p.eaId||null,name:p.name,
  likenessKey:p.likenessKey,source:p.appearance.source,skinToneHex:p.appearance.skinToneHex,hairStyle:p.appearance.hairStyle,
  hairColorHex:p.appearance.hairColorHex,facialHair:p.appearance.facialHair,heightCm:p.heightCm,weightKg:p.weightKg||null,build:p.appearance.build,
  measurementSource:p.likeness.measurementSource});
rows.sort((a,b)=>a.league.localeCompare(b.league)||a.team.localeCompare(b.team)||a.id.localeCompare(b.id));
let neutral=rows.filter(r=>r.source==='unverified neutral');
function csv(list){let keys=Object.keys(list[0]||{}),q=v=>'"'+String(v??'').replaceAll('"','""')+'"';return keys.join(',')+'\n'+list.map(r=>keys.map(k=>q(r[k])).join(',')).join('\n')+'\n'}
fs.writeFileSync(path.join(out,'unverified-483.csv'),csv(neutral));
let review=rows.map(r=>({...r,needsReview:true,reviewFields:['skinToneHex','hairStyle','hairColorHex','facialHair','build',...(r.measurementSource?[]:['heightCm','weightKg'])].join('|'),
  note:r.source==='unverified neutral'?'Neutral fallback; appearance values are placeholders':'Portrait sampling or style review does not verify all fields'}));
fs.writeFileSync(path.join(out,'needsReview.csv'),csv(review));
let geometry=run('FootballerRig.auditGeometry()');
let styles=run('FootballerRig.styles'),beards=['none','stubble','heavy_stubble','short_beard','full_beard','trimmed_beard','goatee','mustache'];
let base=teams[0].players[0],kit={id:'TEST',color:'#cc3333',trim:'#eeeeee',short:'#222222'},jointWarnings=[],cases=0;
for(let style of styles)for(let beard of beards)for(let lod of ['high','match'])for(let action of ['idle','sprint','slide','kick','dive']){
  let appearance={...base.appearance,hairStyle:style,facialHair:beard};
  let player={...base,appearance,likeness:{...base.likeness,appearance,face:{jaw:0,cheek:0,nose:0,chin:0,brow:0}}};
  let pose={id:1,team:0,slot:action==='dive'?0:1,roster:player,appearance,p:[0,0],v:action==='sprint'?[7,0]:[0,0],yaw:0,phase:1,turn:0,joints:[],
    action,act:({slide:.4,kick:.24,dive:.375})[action]||0,rigAudit:[]};
  let rig=run('createPlayerRig')(player,kit,{lod,showIndicator:false});rig.setPose(pose).render();rig.dispose();cases++;
  for(let j of pose.rigAudit){if(Math.abs(j.hip)>2||j.knee<0||j.knee>2.6||Math.abs(j.ankle)>.9||Math.abs(j.shoulder)>2.8||Math.abs(j.elbow)>2.5)
    jointWarnings.push({style,beard,lod,action,...j});}
}
let player=base,pose1={id:1,team:0,slot:1,roster:player,appearance:player.appearance,p:[0,0],v:[0,0],yaw:0,phase:0,turn:0,joints:[],action:'',act:0},pose2={...pose1,id:2};
let r1=run('createPlayerRig')(player,kit,{lod:'match',showIndicator:false}),r2=run('createPlayerRig')(player,kit,{lod:'high',showIndicator:false});
r1.setPose(pose1).render();r2.setPose(pose2).render();let inspect=run('PlayerModels.inspect');let m1=inspect(pose1),m2=inspect(pose2);
let independent=m1.skin!==m2.skin&&m1.hair!==m2.hair&&m1.kit!==m2.kit&&Object.isFrozen(m1.skin);
r1.dispose();let disposed=inspect(pose1)===null&&!!inspect(pose2);r2.dispose();
let report={rosterEntries:rows.length,neutralEntries:neutral.length,rigCases:cases,draws,invalid,jointWarnings,
  materialIsolation:independent,materialDisposal:disposed,geometry,
  limitations:['Head and beard proximity checks use template vertices and approximate ear volumes.','Joint checks cover sampled pitch angles, not full mesh collision or continuous motion.','Mock rendering cannot validate GPU shading, actual Day/Night appearance, or z-fighting.']};
fs.writeFileSync(path.join(out,'rig-validation.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({neutral:neutral.length,rigCases:cases,invalid,jointWarnings:jointWarnings.length,independent,disposed,earOverlapStyles:geometry.hair.filter(h=>h.earOverlapVertices>0).length}));
if(invalid||!independent||!disposed)process.exitCode=1;
