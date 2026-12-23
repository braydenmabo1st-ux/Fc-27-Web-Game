const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const project=path.resolve(__dirname,'..');
const server=spawn(process.execPath,[path.join(project,'serve.cjs')],{windowsHide:true,stdio:'ignore',env:{...process.env,PORT:'8089'}});
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader',
  '--remote-debugging-port=9235','--user-data-dir='+path.join(require('node:os').tmpdir(),'fc27-visual-'+process.pid),
  '--window-size=1200,700','about:blank'],{windowsHide:true,stdio:'ignore'});
const delay=n=>new Promise(r=>setTimeout(r,n));
(async()=>{
  let tabs;for(let i=0;i<60;i++){try{tabs=await(await fetch('http://127.0.0.1:9235/json/list')).json();if(tabs.length)break}catch{}await delay(500)}
  if(!tabs?.length)throw Error('Chrome unavailable');
  let ws=new WebSocket(tabs[0].webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  let id=0,pending=new Map(),errors=[];
  ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}
    else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);
    else if(m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params.type))
      errors.push(m.params.args.map(a=>a.value||a.description).join(' '));};
  const cmd=(method,params={})=>new Promise(r=>{let n=++id;pending.set(n,r);ws.send(JSON.stringify({id:n,method,params}))});
  const evaluate=async expression=>{let m=await cmd('Runtime.evaluate',{expression,returnByValue:true});
    if(m.result?.exceptionDetails)throw Error(m.result.exceptionDetails.text);return m.result?.result?.value};
  await cmd('Runtime.enable');await cmd('Page.enable');await cmd('Page.navigate',{url:'http://127.0.0.1:8089/'});
  let status;for(let i=0;i<80;i++){await delay(500);status=await evaluate('globalThis.ModelBridge?.status');if(status==='ready'||status==='fallback')break}
  if(status!=='ready')throw Error('GLB '+status);
  let hairCheck=await evaluate(`(()=>{let count=0,invalid=[];
    for(let style of HairPack.styles){let g=HairPack.buildHairMesh(style,'#211b17');
      g.traverse(o=>{if(o.isMesh){let pos=o.geometry.getAttribute('position');
        if(!pos||Array.from(pos.array).some(v=>!Number.isFinite(v)))invalid.push(style);
        o.material.dispose();if(o.geometry.getAttribute('coverage'))o.geometry.dispose();
      }});count++;
    }let normal=HairPack.buildHairMesh('ponytail_high','#68452e'),walkout=HairPack.buildHairMesh('ponytail_high','#68452e',true),shells=group=>{let n=0;group.traverse(o=>{if(o.userData.hairLayer&&o.geometry.getAttribute('coverage'))n++;if(o.isMesh){o.material.dispose();if(o.userData.ownsGeometry||o.geometry.getAttribute('coverage'))o.geometry.dispose()}});return n};
    let normalShells=shells(normal),walkoutShells=shells(walkout);return {count,invalid,normalShells,walkoutShells};})()`);
  if(hairCheck.invalid.length)throw Error('Invalid hair geometry');
  if(hairCheck.normalShells!==1||hairCheck.walkoutShells!==3)throw Error('Walkout hair layering must not alter match hair');
  let walkoutCheck=await evaluate(`(()=>{let mia=THUNDERSTRUCK_PLAYERS.find(p=>p.name==='Mia Hamm'),base=ROSTERS[0];
    if(!mia)throw Error('Mia Hamm Icon card unavailable');
    let kit={...base,id:'ICON',name:'Icon XI',color:'#171923',primaryColor:'#171923',trim:'#f5e6c9',short:'#171923',kitSource:'ICON:heritage'};
    let canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;left:0;top:0;width:640px;height:720px;opacity:0;pointer-events:none';document.body.appendChild(canvas);
    let stage=null,frames=[];
    try{stage=ModelBridge.createWalkoutStage(canvas,{player:mia,position:mia.position,walkoutTheme:'thunderstruck',walkoutIcon:true},kit);if(!stage)throw Error('Walkout stage unavailable');
      for(let [progress,state] of [[.1,'tunnel_stride'],[.42,'stage_arrive'],[.62,'celebrate'],[.9,'idle_breathe']]){
        stage.update(progress);let frame=stage.inspect();if(frame.state!==state)throw Error('Expected '+state+', received '+frame.state);
        if(frame.rarityTheme!=='thunderstruck'||frame.sparkCount!==40||frame.hairStyle!=='ponytail_high'||!frame.headBoneParented||frame.hairGeometry.length<4||frame.sleeveCount!==4||
          !Object.values(frame.kitBindings).every(Boolean)||!frame.groundedShadow||
          frame.skinnedMeshes<1||frame.skinMeshesWithHeadBone<1||frame.connectedLimbLinks!==8||frame.posedJointCount<6)
          throw Error('Incomplete walkout rig: '+JSON.stringify(frame));
        frames.push(frame);
      }
      let signature=JSON.stringify(frames[0].hairGeometry);
      if(frames.some(frame=>JSON.stringify(frame.hairGeometry)!==signature))throw Error('Hair geometry changed across walkout states');
      return {states:frames.map(frame=>frame.state),rarityTheme:frames[0].rarityTheme,sparkCount:frames[0].sparkCount,hairLayers:frames[0].hairGeometry.length,sleeves:frames[0].sleeveCount,
        kitBindings:frames[0].kitBindings,headBoneParented:frames[0].headBoneParented,groundedShadow:frames[0].groundedShadow};
    }finally{stage?.dispose();canvas.remove()}
  })()`);
  const players=[['RMA','Jude Bellingham'],['RMA','Kylian'],['LIV','Virgil van Dijk'],['MCI','Erling Haaland'],['FCB','Michael Olise']];
  const sponsors={RMA:'Emirates FLY BETTER',LIV:'standard chartered',MCI:'ETIHAD AIRWAYS',FCB:'T'};
  let results=[];fs.mkdirSync(path.join(project,'validation','visual-checks'),{recursive:true});
  for(let [team,name] of players){
    let expr=`(()=>{let t=ROSTERS.find(t=>t.id===${JSON.stringify(team)}),p=t.players.find(p=>p.name.startsWith(${JSON.stringify(name)}));
      if(!p)return null;PlayerShowcase.open(p,{id:t.id,color:t.primaryColor,trim:t.secondaryColor,short:t.dark,
        kitSource:t.id+':home',variant:'home',sponsor:${JSON.stringify(sponsors[team])}});
      PlayerShowcase.action('light');PlayerShowcase.action('light');PlayerShowcase.action('view');return ModelBridge.describe(p,{id:t.id,kitSource:t.id+':home'});})()`;
    let info=await evaluate(expr);if(!info)throw Error('Missing '+name);results.push(info);
    for(let mode of ['day','night']){
      if(mode==='night')await evaluate("PlayerShowcase.action('light')");
      await delay(850);let shot=await cmd('Page.captureScreenshot',{format:'png'});
      fs.writeFileSync(path.join(project,'validation','visual-checks')+path.sep+team+'-'+name.replace(/[^a-zA-Z]/g,'')+'-'+mode+'.png',Buffer.from(shot.result.data,'base64'));
    }
  }
  fs.writeFileSync(path.join(project,'validation','visual-checks','results.json'),JSON.stringify({status,hairCheck,walkoutCheck,results,errors},null,2));
  console.log(JSON.stringify({status,hairCheck,walkoutCheck,players:results.map(r=>[r.playerName,r.teamId,r.hairAttachment]),errors}));
  ws.close();if(errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{server.kill();chrome.kill()});

