const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const project=path.resolve(__dirname,'..');
const entry=fs.readFileSync(path.join(project,'index.html'),'utf8');
const scripts=[...entry.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(match=>match[1]);
for(const script of scripts)if(!fs.existsSync(path.join(project,script.split('?')[0])))throw Error('Pages script is missing: '+script);
const scriptPosition=name=>scripts.findIndex(script=>script.split('?')[0]===name);
if(scriptPosition('ut-core.js')<0||scriptPosition('ut-core.js')>scriptPosition('ut-ui.js')||scriptPosition('ut-ui.js')>scriptPosition('game.js'))throw Error('Ultimate Team scripts must load before the game menu');
const server=spawn(process.execPath,[path.join(project,'serve.cjs')],{windowsHide:true,stdio:'ignore',env:{...process.env,PORT:'8091'}});
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--remote-debugging-port=9237',
  '--user-data-dir='+fs.mkdtempSync(path.join(os.tmpdir(),'fc27-ut-')),'--window-size=1200,750','about:blank'
],{windowsHide:true,stdio:'ignore'});
const delay=n=>new Promise(r=>setTimeout(r,n));
(async()=>{
  let tabs;for(let i=0;i<60;i++){try{tabs=await(await fetch('http://127.0.0.1:9237/json/list')).json();if(tabs.length)break}catch{}await delay(500)}
  if(!tabs?.length)throw Error('Chrome unavailable');
  let ws=new WebSocket(tabs[0].webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  let id=0,pending=new Map(),errors=[];
  ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}
    else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
    else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value||a.description).join(' '))};
  const cmd=(method,params={})=>new Promise(r=>{let n=++id;pending.set(n,r);ws.send(JSON.stringify({id:n,method,params}))});
  const ev=async expression=>{let r=await cmd('Runtime.evaluate',{expression,returnByValue:true});if(r.result?.exceptionDetails)throw Error(r.result.exceptionDetails.exception?.description||r.result.exceptionDetails.text);return r.result?.result?.value};
  const click=async selector=>{await ev("(()=>{let b=document.querySelector("+JSON.stringify(selector)+");if(!b)throw Error('Missing button '+"+JSON.stringify(selector)+"+' in '+document.querySelector('#menu')?.textContent);b.click()})()");await delay(150)};
  const shot=async name=>{let r=await cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(project,'validation',name+'.png'),Buffer.from(r.result.data,'base64'))};
  await cmd('Runtime.enable');await cmd('Page.enable');await cmd('Page.navigate',{url:'http://127.0.0.1:8091/'});await delay(100);
  let bootMenu=await ev("({buttons:Array.from(document.querySelectorAll('#menu [data-boot-mode],#menu [data-cmd]')).map(b=>b.dataset.bootMode||b.dataset.cmd),favicon:!!document.querySelector('link[rel=icon]'),visible:!!document.querySelector('#menu .home')})");
  if(bootMenu.buttons.join(',')!=='utopen,kickoff,coop,controls,settings'||!bootMenu.favicon||!bootMenu.visible)throw Error('Early menu did not paint before game boot: '+JSON.stringify(bootMenu));
  let ready=false;for(let i=0;i<80;i++){await delay(400);if(await ev("globalThis.ModelBridge?.status==='ready'&&!!document.querySelector('[data-cmd=utopen]')")){ready=true;break}}
  if(!ready)throw Error('Game did not initialize');
  let result={bootMenu,home:await ev("Array.from(document.querySelectorAll('#menu [data-cmd]')).map(b=>b.dataset.cmd)")};
  await shot('ut-main-menu');
  result.modes=await ev("['utopen','kickoff','coop'].every(k=>document.querySelector('#menu [data-cmd='+k+']'))");
  await click('[data-cmd=kickoff]');result.kickoff=await ev("document.querySelector('#menu').textContent.includes('Team selection')");
  await click('[data-cmd=back]');await click('[data-cmd=coop]');result.coop=await ev("document.querySelector('#menu').textContent.includes('Co-op setup')");
  await click('[data-cmd=back]');
  await click('[data-cmd=utopen]');await delay(300);await shot('ut-hub');
  result.pool=await ev('UltimateTeam.pool.size');
  await click('[data-ut=nav][data-value=store]');await click('[data-ut=pack][data-value=gold]');
  await click('[data-ut=revealall]');result.walkout=await ev("!!document.querySelector('.ut-walkout')");await delay(1300);result.gold=await ev("document.querySelectorAll('.ut-reveals .ut-card.gold').length");
  await shot('ut-pack');await click('[data-ut=nav][data-value=squad]');await shot('ut-squad');
  result.slots=await ev("({xi:document.querySelectorAll('.ut-pitch-slot').length,subs:document.querySelectorAll('.ut-strip-group')[0]?.querySelectorAll('.ut-strip-slot').length,reserves:document.querySelectorAll('.ut-strip-group')[1]?.querySelectorAll('.ut-strip-slot').length,chem:document.querySelector('.ut-chem-total')?.textContent})");
  await click('[data-ut=manage]');await ev("(()=>{let f=document.querySelector('#ut-formation');f.value='4-3-3';f.dispatchEvent(new Event('change',{bubbles:true}));let m=document.querySelector('#ut-manager');m.value='mgr:spain';m.dispatchEvent(new Event('change',{bubbles:true}))})()");
  await click('[data-ut=build]');result.management=await ev("({formation:UltimateTeam.get().formation,manager:UltimateTeam.get().managerId,unique:new Set(UltimateTeam.get().squad.map(id=>UltimateTeam.item(id)?.playerId).filter(Boolean)).size})");
  await click('[data-ut=nav][data-value=squad]');
  await click('[data-ut=selectslot][data-value="1"]');await click('[data-ut=slot][data-value="1"]');result.club=await ev("!!document.querySelector('#ut-search')");
  await click('[data-ut=preview]');await delay(500);result.preview=await ev('PlayerShowcase.active');
  await ev("PlayerShowcase.action('close')");await delay(500);
  result.restored=await ev("!document.querySelector('#ut-shell').hidden");
  await click('[data-ut=nav][data-value=tokens]');result.tokenStore=await ev("({offers:document.querySelectorAll('.ut-token-offer').length,balance:UltimateTeam.get().squadBattleTokens})");await shot('ut-token-store');
  await click('[data-ut=tokenpack][data-value=bronze]');await click('[data-ut=revealall]');result.tokenReveal=await ev("document.querySelectorAll('.ut-reveals .ut-card').length");await click('[data-ut=nav][data-value=tokens]');
  await click('[data-ut=nav][data-value=battles]');await click('[data-ut=btab][data-value=rewards]');result.ranks=await ev("({nodes:document.querySelectorAll('.ut-rank-node').length,active:document.querySelector('.ut-rank-node.active')?.textContent})");await shot('ut-ranks');
  await click('[data-ut=allrewards]');result.allRewards=await ev("document.querySelectorAll('.ut-all-rewards article').length");await click('.ut-modal-close');await click('[data-ut=btab][data-value=scouting]');result.opponents=await ev("({selectors:document.querySelectorAll('.ut-opponent-choice').length,tiers:Array.from(document.querySelectorAll('.ut-opponent-choice')).map(b=>b.textContent.trim().split(' ')[0]),resetDisabled:document.querySelector('[data-ut=refresh]')?.disabled,play:document.querySelectorAll('[data-ut=battle]').length})");await shot('ut-scouting');
  await click('[data-ut=battle]');for(let i=0;i<80;i++){await delay(250);if(await ev('ModelBridge.activeRigs===22'))break}
  result.match=await ev("({hud:document.querySelector('#hud-content').textContent,rigs:ModelBridge.activeRigs,bones:ModelBridge.uniquePelvisBones})");
  const key=(type,key,code,win)=>cmd('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:win});
  await key('keyDown','w','KeyW',87);await key('keyDown','Shift','ShiftLeft',16);await delay(600);
  await key('keyUp','Shift','ShiftLeft',16);await key('keyUp','w','KeyW',87);
  await key('keyDown','Escape','Escape',27);await key('keyUp','Escape','Escape',27);await delay(150);
  if(await ev("!!document.querySelector('#menu [data-cmd=leave]')"))await click('[data-cmd=leave]');result.returned=await ev("!document.querySelector('#ut-shell').hidden||document.querySelector('#menu').textContent.includes('Ultimate Team')");
  result.persisted=await ev("JSON.parse(localStorage.getItem('fc27-ultimate-team-v1-guest')).inventory.length");
  result.errors=errors;fs.writeFileSync(path.join(project,'validation','ut-browser.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));ws.close();
  if(!result.modes||!result.kickoff||!result.coop||!result.walkout||result.gold!==5||result.slots.xi!==11||result.slots.subs!==7||result.slots.reserves!==5||result.management.formation!=='4-3-3'||result.management.manager!=='mgr:spain'||result.management.unique!==23||!result.club||!result.preview||!result.restored||result.tokenStore.offers!==5||result.tokenReveal!==5||result.ranks.nodes!==12||result.allRewards!==12||result.opponents.selectors!==4||result.opponents.resetDisabled!==true||result.opponents.play!==1||result.match.rigs!==22||result.match.bones!==22||!result.returned||errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{server.kill();chrome.kill()});
