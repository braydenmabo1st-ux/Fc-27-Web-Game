const fs=require('node:fs'),vm=require('node:vm'),root=process.argv[2]||require('node:path').resolve(__dirname,'..');
let listeners={},callbacks=[],idleCallbacks=[],pad=null,draws=0,currentSurface=0,currentTint='',surfaceCounts=new Map(),skinTints=new Set(),uniforms={};
const gl=new Proxy({}, {get(o,k){
  if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;
  if(k==='getAttribLocation')return ()=>0;
  if(k==='getUniformLocation')return (_,n)=>n;
  if(k==='bufferData')return (_,data)=>{for(let v of data)if(!Number.isFinite(v))throw Error('Invalid mesh vertex')};
  if(k==='uniformMatrix4fv')return (_,t,m)=>{if(m.length!==16||Array.from(m).some(v=>!Number.isFinite(v)))throw Error('Invalid transform')};
  if(k==='uniform1f')return (u,v)=>{uniforms[u]=v;if(u==='surface')currentSurface=v};
  if(k==='uniform3fv')return (u,v)=>{if(u==='tint')currentTint=Array.from(v).join(',')};
  if(k==='drawArrays')return ()=>{draws++;surfaceCounts.set(currentSurface,(surfaceCounts.get(currentSurface)||0)+1);if(currentSurface===4)skinTints.add(currentTint)};
  if(k.startsWith('create'))return ()=>({});
  return ()=>{};
}});
function element(id){
  let html='',events={},items=[];
  return {id,hidden:false,style:{},dataset:{},classList:{toggle(){}},clientWidth:1280,clientHeight:720,getBoundingClientRect(){return {width:this.clientWidth,height:this.clientHeight}},
    getContext:()=>gl,addEventListener:(n,f)=>events[n]=f,dispatch:(n,e)=>events[n]?.(e),
    set innerHTML(v){html=v;items=[];
      if(id==='menu'){
        for(let m of v.matchAll(/<(button|select)\b[^>]*>/g)){
          let cmd=m[0].match(/data-cmd="([^"]+)"/)?.[1],setting=m[0].match(/data-setting="([^"]+)"/)?.[1];
          let el={tagName:m[1].toUpperCase(),disabled:/\sdisabled(?:\s|>)/.test(m[0]),dataset:{cmd,setting},classList:{toggle(){}},scrollIntoView(){},
            click(){events.click({target:{closest:()=>el}})}};
          if(el.tagName==='SELECT'){el.options=[{},{}];el.selectedIndex=0;el.dispatchEvent=()=>{}}
          items.push(el);
        }
      }
    },get innerHTML(){return html},querySelectorAll:()=>items,querySelector:()=>null};
}
let elements={},document={getElementById:id=>elements[id]??=element(id),body:element('body')};
let testConsole={...console,info(){},table(){},warn(...args){
  if(args[0]==='Match frame recovered')throw args[1];
}};
let storage=new Map();
let ctx=vm.createContext({document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},console:testConsole,Math,Float32Array,devicePixelRatio:1,
  location:{protocol:"file:"},navigator:{getGamepads:()=>pad?[pad]:[]},window:{addEventListener:(n,f)=>listeners[n]=f,requestIdleCallback:f=>idleCallbacks.push(f)},
  requestAnimationFrame:f=>callbacks.push(f),setTimeout:()=>0,Event:class{}});
for(let file of ['rosters.js','likeness.js','playstyle-icons.js','playstyle-popups.js','playstyles.js','engine.js','ball-visual.js','footballer-rig.js','tactics.js','players.js','showcase.js','squad.js','officiating.js','goalkeeper.js','player-details.js','player-hud.js','gamepad-input.js','economy-config.js','objectives.js','ut-core.js','pack-walkout.js','ut-ui.js','game.js']){
  let src=fs.readFileSync(root+'/'+file,'utf8');
  if(file==='game.js')src=src.replace("  // Initialize a visible stadium tableau behind the main menu.\n  PlayerShowcase.init();","  mode='kickoff';globalThis.test={modStart,modEnd,pollPad,simulate,start,show,replayView,isReplaying,startTackle,resolveTackle,foul,placeSetPiece,kick,renderPlayer,updateHud,get:()=>({state,paused,active,half,elapsed,teams:[...teams],focus,players,matchSquads,controlsReturn,ball,controlled,charge,charging,pendingShot,settings,referee,advantage,setPiece,goalPause,replayFrames,detailsOpen,subCounts,stats}),beginUT(){let op=UltimateTeam.deck()[0],vs=UltimateTeam.prepareBattle(op.id, 'Beginner' ),n=ROSTERS.length;ROSTERS.push(...vs);teams=[n,n+1];mode='ut';start(false)},setTeams:t=>teams=t,setControl:i=>controlled=i,prime:()=>{resetPositions(0);restart=0;pendingShot=null;clearCharge();lastActionAt=-Infinity;modDown=false;keys.clear();setPiece=null;advantage=null;}};\n  PlayerShowcase.init();");
  vm.runInContext(src,ctx,{filename:file,timeout:30000});
}
const assert=(v,m)=>{if(!v)throw Error(m)};
const S=()=>ctx.test.get();
pad={axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
function press(i){pad.buttons[i]={pressed:true,value:1};ctx.test.pollPad(.2);pad.buttons[i]={pressed:false,value:0};ctx.test.pollPad(.2)}
function choose(cmd){
  let items=document.getElementById('menu').querySelectorAll().filter(el=>!el.disabled);
  for(let i=0;i<=items.length;i++){
    if(items[S().focus]?.dataset.cmd===cmd){press(0);return}
    press(13);
  }
  throw Error('Cannot navigate to '+cmd+' in '+S().state);
}
// Exercise the legacy squad and match internals without exposing a standalone mode.
ctx.test.show('teams');assert(S().state==='teams','Squad selection');
press(3);assert(S().state==='inspector','Home squad shortcut');
let squad=vm.runInContext('SquadManager',ctx),homeClub=S().teams[0];
let keep=squad.get(homeClub)[0],subKeeper=squad.get(homeClub).findIndex((p,i)=>i>=11&&p.pos==='GK');
assert(subKeeper>=11,'Substitute keeper');
choose('markswap');choose('inspect'+subKeeper);choose('doswap');
assert(squad.get(homeClub)[subKeeper]===keep,'Squad swap');
press(1);assert(S().state==='teams','Inspector back');
press(2);assert(S().state==='inspector','Away squad shortcut');press(1);
choose('changeHome');assert(S().state==='picker','Picker');
press(4);let intl=document.getElementById('menu').innerHTML;
assert((intl.match(/data-cmd="pick\d+"/g)||[]).length===50,'International filter');
choose('pick58');assert(S().teams[0]===58,'Select international home');
ctx.test.show('picker');
for(let i=0;i<1;i++){press(5);assert(S().state==='picker','League tab wrap')}
for(let i=0;i<5;i++){press(5);assert(S().state==='picker','League tab')}
let all=document.getElementById('menu').innerHTML;
assert((all.match(/data-cmd="pick\d+"/g)||[]).length===58,'All clubs in picker');
choose('pick0');choose('changeAway');choose('pick57');choose('setup');choose('start');
assert(S().state==='match'&&S().players.length===22,'Start');
press(9);assert(S().state==='pause'&&S().paused,'Pause');
choose('controls');assert(S().state==='controls'&&S().controlsReturn==='pause','Pause controls');
press(1);assert(S().state==='pause'&&S().paused,'Controller back');
choose('dribble-controls');assert(S().state==='dribble-controls'&&S().paused,'Pause Dribble Moves reference');
assert(document.getElementById('menu').innerHTML.includes('Right Stick')&&document.getElementById('menu').innerHTML.includes('PlayStation / Xbox')&&document.getElementById('menu').innerHTML.includes('Ball Roll'),'Platform and move mappings');
choose('back');assert(S().state==='pause'&&S().paused,'Dribble guide returns to pause');
choose('controls');choose('back');assert(S().state==='pause','Controls back button');
choose('resume');assert(S().state==='match'&&!S().paused,'Resume');
document.getElementById('hud').dispatch('click',{target:{closest:()=>true}});
assert(S().state==='controls'&&S().paused,'HUD controls');
press(1);assert(S().state==='match'&&!S().paused,'HUD controls resume');
for(let i=0;i<60000&&S().active;i++)ctx.test.simulate(1/60);
assert(S().state==='full'&&S().half===2,'Full time and side switch');
choose('start');assert(S().state==='match'&&S().half===1,'Rematch');
pad=null;listeners.keydown({code:'Escape',preventDefault(){},repeat:false});
assert(S().state==='pause','Keyboard pause');
let menu=document.getElementById('menu');
// Navigate to Controls using keyboard, then close with Escape.
listeners.keydown({code:'ArrowDown',preventDefault(){},repeat:false,target:{tagName:'BODY'}});
listeners.keydown({code:'ArrowDown',preventDefault(){},repeat:false,target:{tagName:'BODY'}});
listeners.keydown({code:'Enter',preventDefault(){},repeat:false,target:{tagName:'BODY'}});
assert(S().state==='controls','Keyboard controls');
listeners.keydown({code:'Escape',preventDefault(){},repeat:false});
assert(S().state==='pause','Keyboard controls return');
listeners.keydown({code:'Escape',preventDefault(){},repeat:false});
assert(S().state==='match','Keyboard resume');
function keyDown(code){listeners.keydown({code,preventDefault(){},repeat:false,target:{tagName:'BODY'}})}
function keyUp(code){listeners.keyup({code})}
function ticks(n){for(let i=0;i<n;i++)ctx.test.simulate(1/60)}
function speed(){let v=S().ball.v;return Math.hypot(v[0],v[2])}
ctx.test.prime();let dribbleState=S(),dribbler=dribbleState.players.find(p=>p.team===0&&p.slot===1);ctx.test.setControl(dribbler.id);
dribbleState.ball.owner=dribbler.id;dribbleState.ball.lock=0;dribbleState.ball.p=[dribbler.p[0],.22,dribbler.p[1]];
keyDown('KeyB');keyDown('KeyW');ticks(5);assert(dribbler.dribbleMode==='controlled','Keyboard R1 controlled dribble fallback');keyUp('KeyW');keyUp('KeyB');
keyDown('KeyN');keyDown('KeyD');ticks(5);assert(dribbler.dribbleMode==='strafe','Keyboard L1 strafe fallback');assert(Math.hypot(dribbleState.ball.p[0]-dribbler.p[0],dribbleState.ball.p[2]-dribbler.p[1])<.65,'Close ball control while dribbling');keyUp('KeyD');keyUp('KeyN');
ctx.test.prime();dribbleState=S();dribbler=dribbleState.players.find(p=>p.team===0&&p.slot===1);ctx.test.setControl(dribbler.id);dribbleState.ball.owner=dribbler.id;dribbleState.ball.lock=0;
keyDown('KeyR');keyDown('ArrowRight');ticks(1);assert(dribbler.action==='skill'&&dribbler.skillMove,'Buffered keyboard skill move keeps possession');assert(dribbleState.ball.owner===dribbler.id,'Skill move ball attachment lock');keyUp('ArrowRight');keyUp('KeyR');
ctx.test.prime();keyDown('Space');ticks(3);keyUp('Space');let tap=speed();
ctx.test.prime();keyDown('Space');ticks(55);keyUp('Space');let full=speed();
assert(full>tap*1.1,'Charged pass speed');
ctx.test.prime();let passer=S().players[S().controlled];keyDown('KeyQ');keyDown('Space');ticks(18);keyUp('Space');keyUp('KeyQ');
assert(passer.run?.kind==='give','Keyboard give and go');
ctx.test.prime();keyDown('KeyQ');keyUp('KeyQ');assert(S().players.some(p=>p.run?.kind==='trigger'),'Keyboard trigger run');
ctx.test.prime();keyDown('KeyQ');keyDown('KeyC');keyDown('KeyL');ticks(35);keyUp('KeyL');keyUp('KeyC');keyUp('KeyQ');
assert(S().pendingShot,'Keyboard power shot windup');ticks(20);assert(S().ball.owner===null&&speed()>10,'Power shot release');
pad={axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
function hold(i,on){pad.buttons[i]={pressed:on,value:on?1:0};ctx.test.pollPad(1/60)}
ctx.test.prime();hold(4,true);hold(0,true);ticks(35);hold(0,false);hold(4,false);
assert(S().players.some(p=>p.run?.kind==='give')&&S().ball.owner===null,'Pad give and go');
ctx.test.prime();hold(4,true);hold(5,true);hold(1,true);ticks(35);hold(1,false);hold(5,false);hold(4,false);
assert(S().pendingShot,'Pad power shot windup');ticks(20);assert(S().ball.owner===null,'Pad power shot');
for(let [code,type] of [['KeyK','through'],['KeyE','lob']]){
  pad=null;ctx.test.pollPad(1/60);ctx.test.prime();keyDown(code);ticks(30);
  assert(S().charging,'Keyboard charge '+type);keyUp(code);assert(S().ball.owner===null,'Keyboard release '+type);
}
pad={axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
for(let button of [3,2]){
  ctx.test.prime();hold(button,true);ticks(30);assert(S().charging,'Pad charge '+button);
  hold(button,false);assert(S().ball.owner===null,'Pad release '+button);
}
let tactics=vm.runInContext('Tactics',ctx);
let steer=tactics.steer({id:1,p:[0,0],v:[0,0],yaw:Math.PI/2},{p:[10,0],speed:6},[{id:2,p:[1,0]}],1/60);
assert(Math.abs(steer.v[1])>0,'Obstacle avoidance curves movement');
// Check both defensive modes against extreme ball positions.
for(let defending of ['FC 27 Nerfed','Balanced'])for(let d of [-1,1]){
  let ps=[{id:0,team:0,slot:1,p:[-45*d,0]},{id:1,team:1,slot:1,p:[-52*d,0]}];
  let goal=tactics.target(ps[0],{players:ps,ball:{p:[-52*d,.2,33],v:[0,0,0],owner:1},dir:()=>d,time:1,
    shape:[[-49,0],[-35,0]],defending});
  assert(goal.p[0]*d>=-43&&Math.abs(goal.p[1])<=31,'Defensive pitch bounds');
}
// Validate every club and national side, including finite rendered transforms.
for(let i=0;i<108;i++){
  ctx.test.setTeams([i,(i+1)%58]);ctx.test.show('teams');
  press(3);assert(S().state==='inspector','Home inspector '+i);press(1);
  press(2);assert(S().state==='inspector','Away inspector '+i);press(1);
  ctx.test.setTeams([i,(i+1)%58]);ctx.test.start();
  let list=squad.get(i);
  assert((i<58?list.length===16:list.length>=16)&&list[0].pos==='GK','Valid squad '+i);
  for(let n=0;n<3;n++)ctx.test.simulate(1/60);
  assert(S().players.length===22,'Roster '+i);
  let f=callbacks.shift();f(1000+i*16.67);
}
ctx.test.setTeams([homeClub,(homeClub+1)%58]);ctx.test.start();
assert(S().players[0].roster===squad.get(homeClub)[0]&&S().players[0].roster!==keep,'Swapped keeper enters match');
ctx.test.show('settings');
document.getElementById('menu').dispatch('change',{target:{dataset:{setting:'AI Defending'},value:'Balanced'}});
assert(S().settings.defending==='Balanced','Defending setting');
let national=squad.get(58),last=25;
while(national[last].pos==='GK')last--;
let sub=national[last];assert(squad.swap(58,1,last),'National reserve swap');
ctx.test.setTeams([58,59]);ctx.test.start();
assert(S().players[1].roster===sub,'National reserve enters match');
// Long assisted passes must reach a stationary receiver, with charged passes arriving sooner.
function longPass(type,power){
  ctx.test.prime();let s=S(),p=s.players[s.controlled],q=s.players.find(v=>v.team===0&&v.slot===9);
  for(let v of s.players){v.p=[-45,25];v.v=[0,0];v.cool=0}
  p.p=[0,0];p.yaw=Math.PI/2;q.p=[25,0];s.ball.owner=p.id;s.ball.p=[0,.22,0];s.ball.v=[0,0,0];
  assert(ctx.test.kick(p,type,power),'Kick '+type);
  let t=0;for(;t<360&&S().ball.owner===null;t++){
    for(let v of s.players)if(v!==q){v.p=[-45,25];v.v=[0,0]}
    q.p=[25,0];q.v=[0,0];ctx.test.simulate(1/60);
  }
  assert(S().ball.owner===q.id,'Long '+type+' reaches receiver');return t;
}
for(let type of ['pass','through']){
  let slow=longPass(type,.12),fast=longPass(type,1);
  assert(slow>fast,'Charged '+type+' arrives faster');
}
let officials=vm.runInContext('MatchOfficials',ctx);
let tackler={p:[0,0],v:[7,0],yaw:Math.PI/2},victim={p:[.8,0],yaw:Math.PI/2};
assert(officials.assess(tackler,victim,{p:[1.45,.22,0]},'slide',true).severity==='red','Last-man slide red');
assert(!officials.assess(tackler,victim,{p:[.1,.22,0]},'stand').foul,'Ball-first challenge');
let card={};assert(officials.discipline(card,'yellow')==='yellow'&&officials.discipline(card,'yellow')==='red'&&card.sentOff,'Second yellow');
ctx.test.prime();let ss=S(),def=ss.players[ss.controlled],opp=ss.players.find(v=>v.team===1&&v.slot===9);
for(let p of ss.players)if(p!==def&&p!==opp){p.p=[-40+p.id,25];p.v=[0,0]}
def.p=[0,0];def.yaw=Math.PI/2;def.v=[0,0];def.cool=0;
opp.p=[.8,0];opp.v=[0,0];opp.yaw=Math.PI/2;opp.cool=100;
ss.ball.owner=opp.id;ss.ball.p=[1.45,.22,0];ss.ball.lock=1;
keyDown('KeyF');assert(def.action==='stand','Standing tackle input');keyUp('KeyF');
ticks(5);assert(S().setPiece||S().advantage||def.yellows||def.sentOff,'Tackle foul resolves');
ctx.test.start();ctx.test.prime();ss=S();def=ss.players[ss.controlled];opp=ss.players.find(v=>v.team===1&&v.slot===9);
def.p=[0,0];def.yaw=Math.PI/2;def.cool=0;ss.ball.owner=opp.id;ss.ball.p=[1,.22,0];
keyDown('KeyE');assert(def.action==='slide','Slide tackle input');keyUp('KeyE');
ctx.test.start();ctx.test.prime();ss=S();def=ss.players[ss.controlled];opp=ss.players.find(v=>v.team===1&&v.slot===9);
let yellow={foul:true,severity:'yellow',reason:'Late challenge'};
ctx.test.foul(def,opp,yellow);ctx.test.prime();ctx.test.foul(def,opp,yellow);
assert(def.sentOff&&S().players.filter(p=>!p.sentOff).length===21,'Second yellow dismissal');
ctx.test.start();ctx.test.prime();ss=S();def=ss.players[ss.controlled];opp=ss.players.find(v=>v.team===1&&v.slot===9);
opp.p=[-20,0];ss.ball.owner=opp.id;
ctx.test.foul(def,opp,yellow);assert(S().advantage,'Advantage');
ss.ball.owner=def.id;ctx.test.simulate(1/60);assert(S().setPiece,'Advantage called back');
ctx.test.placeSetPiece(0,[10,4]);assert(S().setPiece&&!S().setPiece.penalty,'Free kick');
ctx.test.placeSetPiece(0,[42,0]);assert(S().setPiece.penalty,'Penalty');
// Goal replays use independent snapshots and can be skipped without stalling play.
ctx.test.start();ctx.test.prime();ticks(30);
ss=S();Object.assign(ss.ball,{p:[52.49,.6,0],v:[10,0,0],spin:0,owner:null,lock:2});
ticks(3);assert(S().goalPause>0,'Goal pause begins');
ticks(60);assert(ctx.test.isReplaying(),'Goal replay starts');
let rv=ctx.test.replayView();assert(rv.players.length===22&&rv.ball.p!==S().ball.p,'Replay snapshot isolation');
keyDown('Escape');assert(S().state==='pause','Pause during replay');
keyDown('Escape');assert(S().state==='match','Resume replay');
keyDown('Space');keyUp('Space');ticks(2);assert(S().goalPause===0,'Replay skip resets goal pause');
ticks(12);assert(S().replayFrames.length>0,'Replay buffer resumes after kickoff');
let hud=vm.runInContext('PlayerHud',ctx);assert(!hud.options.showPlayerCard,'Player card hidden');
hud.render(S().players[S().controlled],.5,true);
assert(document.getElementById('charge-fill').style.width==='50%','HUD charge');
assert(document.getElementById('skill-stars').innerHTML.includes('★'),'HUD skill stars');
let engine=vm.runInContext('Engine',ctx);
while(idleCallbacks.length)idleCallbacks.shift()({timeRemaining:()=>20});
engine.frame([10,24,35],[0,1,0],true,{time:3,energy:1,goal:1,home:'#ff0000',away:'#0000ff',netPoint:[53,1,0],netForce:1});
for(let surface of [5,6,7,8])assert(surfaceCounts.get(surface)>0,'Stadium batch '+surface);
assert(uniforms.goalWave===1&&uniforms.netForce===1,'Crowd and net reaction uniforms');
assert(skinTints.size>1,'Distinct skin draw tints');
let rosters=vm.runInContext('ROSTERS',ctx);
assert(rosters.flatMap(t=>t.players).every(p=>p.appearance&&
  /^#[0-9a-f]{6}$/i.test(p.appearance.skinToneHex)&&!String(p.appearance.source).includes('fallback')),'Appearance audit');
for(let team of rosters){
  let ids=team.players.map(p=>p.eaId||p.portraitId).filter(Boolean);
  assert(new Set(ids).size===ids.length,'Duplicate player ID in '+team.name);
}
let lookup=name=>rosters.flatMap(t=>t.players).find(p=>p.name===name);
assert(lookup('Kim Seung-gyu').pos==='GK'&&!lookup('Kim Seung-gyu').eaId,'Goalkeeper identity');
assert(lookup('Kim Tae-hyeon').eaId===243672,'Korean defender identity');
assert(lookup('Frantzdy Pierrot').portraitId===244949&&!lookup('Frantzdy Pierrot').eaId,'Pierrot identity');
// Exercise the actual inspector flow for both sides before starting a match.
ctx.test.setTeams([14,35]);ctx.test.show('teams');
let expected=[];
for(let side=0;side<2;side++){
  let club=S().teams[side],list=squad.get(club),starter=9;
  let reserve=list.findIndex((p,i)=>i>=11&&p.pos!=='GK');
  let incoming=list[reserve],outgoing=list[starter];
  choose('squad'+side);choose('inspect'+starter);choose('markswap');
  choose('inspect'+reserve);choose('doswap');
  assert(squad.get(club)[starter]===incoming&&squad.get(club)[reserve]===outgoing,'Inspector swap '+side);
  expected.push({starter,incoming});press(1);
}
choose('setup');choose('start');
let models=vm.runInContext('PlayerModels',ctx),kit={id:'TEST',color:'#1856ad',trim:'#f6f5e8',short:'#173154'};
for(let side=0;side<2;side++){
  let e=expected[side],p=S().players[side*11+e.starter],s=S().matchSquads[side];
  assert(p.roster===e.incoming&&p.appearance===e.incoming.appearance&&s.xi[e.starter].playerId===p.playerId,
    'Exact swapped match identity '+side);
  models.render(p,kit,-99,0);let mesh=models.inspect(p);
  assert(mesh.playerId===p.playerId&&mesh.number===e.incoming.number&&mesh.appearance===e.incoming.appearance&&
    mesh.skin.color===e.incoming.appearance.skinToneHex&&mesh.hair.color===e.incoming.appearance.hairColorHex,
    'Exact mesh identity '+side);
  ctx.test.setControl(p.id);ctx.test.updateHud();
  assert(document.getElementById('player-hud').dataset.playerId===p.playerId&&
    document.getElementById('active-number').textContent===String(e.incoming.number),'Exact HUD identity '+side);
  if(side===0)var firstMesh=mesh;
  else assert(firstMesh.skin!==mesh.skin&&firstMesh.hair!==mesh.hair&&firstMesh.kit!==mesh.kit,'Independent materials');
}
let running=S().players[9];running.v=[4,0];running.phase=0;running.action='';running.act=0;
models.render(running,kit,-99,0);let before=[...running.joints];
running.phase=.7;let delta=models.render(running,kit,-99,0);
assert(delta>0&&running.joints.some((v,i)=>v!==before[i]),'Live gait bends joints');
running.action='kick';running.act=.24;
assert(models.render(running,kit,-99,0)>0,'Kick changes joint pose');
ctx.test.setControl(running.id);running.p=[0,0];callbacks.shift()?.(10000);
let tag=document.getElementById('player-tag');
assert(!tag.hidden&&tag.dataset.playerId===running.playerId,'Overhead identity');
// PlayStyles, inspector and live substitutions share the same player records.
let styles=vm.runInContext('PlayStyles',ctx),details=vm.runInContext('PlayerDetails',ctx);
for(let t of rosters)for(let p of t.players){
  assert(p.heightCm>140&&p.weightKg>40&&Array.isArray(p.altPositions)&&Array.isArray(p.playStyles),
    'Player bio '+p.name);
  assert(styles.list(p).every(s=>styles.catalog[s]),'PlayStyle catalog '+p.name);
}
let hero=lookup('Erling Haaland'),actor={roster:hero};
assert(styles.activate(actor,'header',10)===1.15&&actor.stylePulseUntil>10,'PlayStyle+ activation');
assert(details.render(hero).includes('Precision Header')&&details.render(hero).includes('lbs'),'Player details');
let valClub=rosters.findIndex(t=>t.players.some(p=>p.name==='Federico Valverde'));
ctx.test.setTeams([valClub,(valClub+1)%rosters.length]);ctx.test.start(false);ctx.test.prime();
let val=S().players.find(p=>p.roster.name==='Federico Valverde');
assert(val&&val.roster.playStylePlus==='Power Shot','Signature style assignment');
val.cool=0;S().ball.owner=val.id;
assert(ctx.test.kick(val,'shot',.7,{powerShot:true})&&val.stylePulse==='Power Shot','Signature shot activation');
vm.runInContext('PlayerHud',ctx).render(val,0,true,0);
assert(document.getElementById('playstyle-badge').innerHTML.includes('gold'),'Gold HUD badge');
ctx.test.start(false);ctx.test.prime();
pad={axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
press(11);assert(S().detailsOpen&&!S().paused,'Live R3 details');press(1);assert(!S().detailsOpen,'Close live details');
press(9);choose('subs');assert(S().state==='subs'&&S().paused,'Pause substitutions');
for(let side=0;side<2;side++){
  if(side)choose('subside1');
  let snap=S().matchSquads[side],index=snap.bench.findIndex(e=>e.position!=='GK'),incoming=snap.bench[index];
  choose('subpick9');choose('submark');choose('subpick'+(11+index));
  press(11);assert(S().detailsOpen&&document.getElementById('details-card').innerHTML.includes(incoming.name),'Bench R3 details');
  press(1);choose('subconfirm');
  let p=S().players[side*11+9];
  assert(p.playerId===incoming.playerId&&p.roster===incoming.player&&p.appearance===incoming.appearance&&S().subCounts[side]===1,
    'Live substitution '+side);
}
choose('back');choose('resume');ctx.test.setControl(9);ctx.test.updateHud();
assert(document.getElementById('player-hud').dataset.playerId===S().players[9].playerId,'Sub HUD identity');
keyDown('Tab');assert(S().detailsOpen,'Keyboard details');keyDown('Escape');assert(!S().detailsOpen&&S().state==='match','Close keyboard details');
let subRules=vm.runInContext('MatchSubstitutions',ctx),snap=S().matchSquads[0],used=new Set();
assert(!subRules.swap(snap,used,5,1,0,S().players[1]),'Five-sub limit');
assert(!subRules.swap(snap,used,0,1,0,{...S().players[1],sentOff:true}), 'Red-card protection');
let fresh=squad.snapshot(14),usedFive=new Set();
assert(!subRules.swap(fresh,usedFive,0,0,fresh.bench.findIndex(e=>e.position==='GK'),{slot:0,sentOff:true}),
  'Sent-off keeper cannot be substituted');
for(let n=0;n<5;n++){
  let bi=fresh.bench.findIndex(e=>!usedFive.has(e.playerId));
  let slot=fresh.bench[bi].position==='GK'?0:n+1;
  let next=subRules.swap(fresh,usedFive,n,slot,bi,{slot,sentOff:false});
  assert(next,'Substitution '+(n+1));fresh=next;
}
assert(!subRules.swap(fresh,usedFive,5,1,0,{slot:1,sentOff:false}),'Sixth substitution rejected');
// A saved ball must be released even when the keeper has a long cooldown.
ctx.test.start(false);ctx.test.prime();
let keeper=S().players[11];keeper.cool=999;S().ball.owner=keeper.id;S().ball.lock=1;
let phases=new Set();
for(let i=0;i<240&&S().stats[1].passes===0;i++){
  ctx.test.simulate(1/60);if(keeper.keeperState)phases.add(keeper.keeperState.phase);
}
assert(S().stats[1].passes>0&&S().ball.owner!==keeper.id&&phases.has('CAUGHT')&&
  phases.has('HOLDING_MAX_TIMER')&&phases.has('DISTRIBUTING'),'Timed keeper distribution');
assert(vm.runInContext('BallVisual.radius',ctx)===.11,'Match ball radius');
// Every club and national side can initialize with its current inspector selection.
let playable=rosters.map((t,i)=>t.players.length>=11&&t.players[0]?.pos==='GK'?i:-1).filter(i=>i>=0);
for(let n=0;n<playable.length;n++){
  let club=playable[n],other=playable[(n+1)%playable.length];ctx.test.setTeams([club,other]);ctx.test.start(false);
  for(let side=0;side<2;side++){
    let expected=squad.snapshot(side?other:club),pitch=S().players.slice(side*11,side*11+11);
    assert(pitch.every((p,i)=>p.playerId===expected.xi[i].playerId&&p.roster===expected.xi[i].player&&
      p.roster.number===expected.xi[i].number&&p.appearance===expected.xi[i].appearance),'Club kickoff '+club);
  }
}
// Switching must preserve the numeric player index used by physics and HUD.
ctx.test.setTeams([14,35]);ctx.test.start(false);ctx.test.prime();
let previous=S().controlled;
pad={axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
press(0);
assert(Number.isInteger(S().controlled)&&S().controlled!==previous,'Controller switch stores player ID');
for(let i=0;i<90;i++){ctx.test.simulate(1/60);if(i%30===0)callbacks.shift()?.(16000+i*1000/60)}
assert(S().active&&S().players[S().controlled],'Match continues after switching');
// Off-ball Cross must not charge a pass or change the controlled identity.
ctx.test.setTeams([14,35]);ctx.test.start(false);ctx.test.prime();
let offBallId=S().controlled;
S().ball.owner=S().players.find(p=>p.team===1&&p.slot===9).id;
pad={axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
press(0);
assert(S().controlled===offBallId&&!S().charging&&S().ball.owner!==offBallId,'Off-ball Cross is safe');
ticks(30);
// A triggered run must continue through tactical replanning and rendering.
ctx.test.setTeams([14,35]);ctx.test.start(false);ctx.test.prime();
ctx.test.modStart();ctx.test.modEnd();
let runner=S().players.find(p=>p.run);
assert(runner&&runner.run.kind==='trigger','Trigger run assigned');
for(let i=0;i<300;i++){
  ctx.test.simulate(1/60);
  if(i%30===0)callbacks.shift()?.(20000+i*1000/60);
}
assert(S().active&&S().elapsed>4,'Match continues after trigger run');
assert(S().players.every(p=>[...p.p,...p.v,p.yaw].every(Number.isFinite)),'Finite player motion');
let battleReward=null;ctx.UltimateTeamUI.finish=r=>battleReward=r;
ctx.test.beginUT();
for(let i=0;i<60000&&S().active;i++)ctx.test.simulate(1/60);
assert(S().state==='home'&&battleReward?.points>0&&battleReward?.coins>0,'Ultimate Team full-time rewards');
assert(ctx.UltimateTeam.deck()[0].played,'Battle marked played');
console.log(JSON.stringify({result:'PASS',ultimateTeamFullTime:true,clubs:58,international:50,controllerFlow:true,keyboardFlow:true,
  homeAwaySwaps:true,allKickoffIdentities:true,independentMaterials:true,playStyles:true,
  details:true,liveSubstitutions:true,keeperDistribution:true,draws}));

