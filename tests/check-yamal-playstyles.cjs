const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const project=path.resolve(__dirname,'..');
const server=spawn(process.execPath,[path.join(project,'serve.cjs')],{windowsHide:true,stdio:'ignore',env:{...process.env,PORT:'8089'}});
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader',
  '--remote-debugging-port=9235','--user-data-dir='+path.join(require('node:os').tmpdir(),'fc27-yamal-'+process.pid),
  '--window-size=1200,700','about:blank'],{windowsHide:true,stdio:'ignore'});
const delay=n=>new Promise(r=>setTimeout(r,n));
(async()=>{
  let tabs;for(let i=0;i<60;i++){try{tabs=await(await fetch('http://127.0.0.1:9235/json/list')).json();if(tabs.length)break}catch{}await delay(500)}
  if(!tabs?.length)throw Error('Chrome unavailable');
  let ws=new WebSocket(tabs[0].webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  let id=0,pending=new Map(),errors=[];
  ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}
    else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
    else if(m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params.type))
      errors.push(m.params.args.map(a=>a.value||a.description).join(' '));};
  const cmd=(method,params={})=>new Promise(r=>{let n=++id;pending.set(n,r);ws.send(JSON.stringify({id:n,method,params}))});
  const ev=async expression=>{let r=await cmd('Runtime.evaluate',{expression,returnByValue:true});if(r.result?.exceptionDetails)throw Error(r.result.exceptionDetails.text);return r.result?.result?.value};
  await cmd('Runtime.enable');await cmd('Page.enable');await cmd('Page.navigate',{url:'http://127.0.0.1:8089/'});
  let status;for(let i=0;i<80;i++){await delay(500);status=await ev('globalThis.ModelBridge?.status');if(status==='ready'||status==='fallback')break}
  if(status!=='ready')throw Error('GLB '+status);
  let catalog=await ev(`(()=>{let ids=Object.keys(FC27_PLAYSTYLES),icons=ids.map(id=>PlayStyleIconRenderer.svg(id));
    let p={};PlayStyles.setStyles(p,ids,ids.slice(0,5));
    PlayStylePopups.reset();let runner={id:998,roster:{playStyles:['Rapid'],playStylesPlus:[]}};PlayStyles.activate(runner,'rapidSprint',10);let standard=PlayStylePopups.count;runner.roster.playStylesPlus=['Rapid'];PlayStyles.activate(runner,'rapidSprint',11);let plus=PlayStylePopups.count;PlayStylePopups.reset();
    let groups={};for(let d of Object.values(FC27_PLAYSTYLES))groups[d.category]=(groups[d.category]||0)+1;return {count:ids.length,uniqueIcons:new Set(icons).size,missing:icons.filter(x=>!x).length,plusCap:p.playStylesPlus.length,groups,standard,plus};})()`);
  let info=await ev(`(()=>{let t=ROSTERS.find(t=>t.id==='BAR'),p=t.players.find(p=>p.name==='Lamine Yamal');
    PlayerShowcase.open(p,{id:t.id,name:t.name,color:t.primaryColor,trim:t.secondaryColor,short:t.dark,
      kitSource:'BAR:home',variant:'home',sponsor:'Spotify'});
    PlayerShowcase.action('view');PlayerShowcase.action('light');PlayerShowcase.action('light');
    return ModelBridge.describe(p,{id:t.id,kitSource:'BAR:home'});})()`);
  for(let mode of ['day','night']){
    if(mode==='night')await ev("PlayerShowcase.action('light')");
    await delay(1000);let shot=await cmd('Page.captureScreenshot',{format:'png'});
    fs.writeFileSync(path.join(project,'validation','yamal-'+mode+'.png'),Buffer.from(shot.result.data,'base64'));
  }
  await ev(`(()=>{PlayerShowcase.close();
    ROSTERS.forEach(t=>t.players.forEach(p=>PlayStyles.setStyles(p,[],['rapid'])));
    document.querySelector('[data-cmd="utopen"]').click();
    document.querySelector('[data-ut="nav"][data-value="battles"]').click();
    document.querySelector('[data-ut="battle"]').click();return true;})()`);
  await delay(500);
  const key=(type,key,code,win)=>cmd('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:win});
  await key('keyDown','w','KeyW',87);await key('keyDown','Shift','ShiftLeft',16);
  let rapid=false;
  for(let i=0;i<25;i++){await delay(100);if(await ev(`!!document.querySelector('#playstyle-popups .overhead-style:not([hidden]) [aria-label^="Rapid"]')`)){rapid=true;break}}
  if(rapid){
    let shot=await cmd('Page.captureScreenshot',{format:'png'});
    fs.writeFileSync(path.join(project,'validation','rapid-popup.png'),Buffer.from(shot.result.data,'base64'));
  }
  await key('keyUp','Shift','ShiftLeft',16);await key('keyUp','w','KeyW',87);
  let match=await ev('({active:ModelBridge.activeRigs,bones:ModelBridge.uniquePelvisBones})');
  fs.writeFileSync(path.join(project,'validation','yamal-validation.json'),JSON.stringify({status,catalog,info,rapid,match,errors},null,2));
  console.log(JSON.stringify({status,catalog,rapid,match,errors}));ws.close();
  if(catalog.count!==36||catalog.uniqueIcons!==36||catalog.missing||catalog.plusCap!==3||catalog.standard!==0||catalog.plus!==1||JSON.stringify(catalog.groups)!==JSON.stringify({'Scoring':8,'Passing':6,'Ball Control':5,'Defending':6,'Physical':5,'Goalkeeper':6})||!rapid||info?.playerId!=='ea:277643'||info?.teamId!=='BAR'||errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{server.kill();chrome.kill()});
