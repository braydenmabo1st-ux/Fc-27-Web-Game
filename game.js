(() => {
  const $=id=>document.getElementById(id), menu=$('menu'),hud=$('hud'),tele=$('telemetry');
  const {V,mm,model,transform,draw,shadow,frame}=Engine;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),len=v=>Math.hypot(v[0],v[1]);
  const norm=v=>{let l=len(v)||1;return [v[0]/l,v[1]/l]};
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dist=(a,b)=>len(sub(a,b));
  const mix=(a,b,t)=>a+(b-a)*t, angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  const leagues=['All clubs','Premier League','La Liga','Bundesliga','International'];
  let mode='ut',utSlots=[],utPreview=false,coopSide=1,coopPad='second',coopGameType='regular',coopPlayer=-1,coopCharge=null,coopPrev=[],coopMove=[0,0],coopSprint=false,coopFine=false,coopStrafe=false,coopStick=[0,0];
  let gameType='regular',shootout=null;
  const coopKeys=new Set(),coopActions={Numpad1:'pass',Numpad2:'shot',Numpad3:'through',Numpad0:'lob'};
  let state='home',device='keyboard',teams=[14,35],league='All clubs',focus=0,telemetry=false;
  let padDiagnostic={connected:0,name:'No controller',last:'Waiting for input'};
  function connectedPads(){return GamepadInput.read()}
  function notePads(pads){padDiagnostic.connected=pads.length;padDiagnostic.name=pads.map(p=>p.id||'Standard controller').join(' · ')||'No controller'}
  function controllerStatus(){return 'Controllers '+padDiagnostic.connected+' · '+padDiagnostic.name+' · '+padDiagnostic.last}
  window.addEventListener('gamepadconnected',e=>{notePads(connectedPads());padDiagnostic.last='connected · '+(e.gamepad.id||'Gamepad')});
  window.addEventListener('gamepaddisconnected',e=>{notePads(connectedPads());padDiagnostic.last='disconnected · '+(e.gamepad.id||'Gamepad')});
  let controlsReturn='home',pickerSide=0,previewIndex=null;
  let squadReturn='teams',squadSide=0,squadSelected=0,swapFrom=null;
  let subSide=0,subSelected=0,subFrom=null,subCounts=[0,0],subUsed=[new Set(),new Set()];
  let detailsOpen=false,detailsKey=null;
  let savedPrefs=globalThis.UltimateTeam?.preferences?.()||{};
  let settings={minutes:2,difficulty:'Semi-Pro',time:'Day',camera:'Tele',defending:'FC 27 Nerfed',volume:50,switchMode:['Both','Button Only','Right-Stick Only'].includes(savedPrefs.switchMode)?savedPrefs.switchMode:'Both'};
  let players=[],matchSquads=[],ball,controlled=0,score=[0,0],stats,elapsed=0,half=1,direction=1;
  let matchTime=0,notice='',noticeTime=0,restart=0,goalPause=0,nextKick=0,active=false,paused=false,charge=0,charging=false;
  let chargeType='',chargeSource='',chargeGo=false,chargePowerShot=false,chargeChip=false,chargeSpecial=false,chargeVolley=false,chargePlayer=-1,pendingShot=null,modDown=false,modUsed=false,modTime=0;
  let keys=new Set(),pressed=new Set(),padPrev=[],padNav=0,padMove=[0,0],padSprint=false,padFine=false,padSpecial=false,padStrafe=false,padStick=[0,0];
  let last=0,acc=0,simTime=0,camEye=[24,13,32],camAt=[0,1,0],camFov=.83,jointDelta=0;
  let switchCooldown=0,coopSwitchCooldown=0,lastSwitched=-1,switchFlashUntil=0;
  let goalTime=-100,netImpact=[1000,0,0],shootoutCameraKey='';
  const GOAL_PAUSE=3.6,REPLAY_DELAY=.9,REPLAY_LOOKBACK=1.8;
  let replayFrames=[],replayTick=0;
  let referee=MatchOfficials.create(),refCallTime=0,advantage=null,setPiece=null,contactTimes=new Map(),turf=[];
  const rollingDecel=1.8,rollingDrag=.035;
  function dir(t){return (t===0?1:-1)*direction}
  const shotTimingAccuracy=value=>clamp(1-Math.abs(clamp(value,0,1)-.62)/.62,0,1);
  function shotTimingColor(value){
    const stops=[[0,[238,48,44]],[.25,[255,129,38]],[.45,[255,220,63]],[.62,[72,255,112]],[.78,[255,221,63]],[.9,[255,129,38]],[1,[238,48,44]]];
    let i=0;while(i<stops.length-2&&value>stops[i+1][0])i++;
    let [a,ca]=stops[i],[b,cb]=stops[i+1],t=clamp((value-a)/(b-a),0,1),rgb=ca.map((v,j)=>Math.round(v+(cb[j]-v)*t));
    return '#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
  }
  const KIT_SPONSORS={RMA:'Emirates FLY BETTER',MCI:'ETIHAD AIRWAYS',LIV:'standard chartered',ARS:'Emirates FLY BETTER',CHE:'Infinite Athlete',PSG:'QATAR AIRWAYS',BAY:'T',BAR:'Spotify'};
  function kitFor(side,index=teams[side],other=teams[1-side]){
    let r=ROSTERS[index],op=ROSTERS[other];
    const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
    const gap=(a,b)=>Math.hypot(...rgb(a).map((v,i)=>v-rgb(b)[i]));
    let away=side===1&&gap(r.primaryColor,op.primaryColor)<105;
    return {id:r.id,teamId:r.id,name:r.name,kitSource:r.id+':'+(away?'away':'home'),
      color:away?r.secondaryColor:r.primaryColor,trim:away?r.primaryColor:r.secondaryColor,short:away?r.primaryColor:r.dark,
      sponsor:KIT_SPONSORS[r.id]||'',variant:away?'away':'home'};
  }
  function homePos(i,t){
    let f=matchSquads[t].shape[i],d=dir(t),scale=PITCH_DIMENSIONS.scale;return [f[0]*d*scale,f[1]*d*scale];
  }
  function resetPositions(kickTeam=0){
    replayFrames=[];replayTick=0;
    players.forEach(p=>{p.p=homePos(p.slot,p.team);p.v=[0,0];p.yaw=dir(p.team)*Math.PI/2;p.action='';p.act=0;p.cool=0;p.phase=0;p.turn=0;p.joints=[0,0,0,0];p.run=null;p.plan=null;p.tackle=null;});
    ball={p:[0,BallVisual.radius,0],v:[0,0,0],spin:0,owner:null,lock:0};
    let kickoffCandidates=players.filter(p=>!p.sentOff&&p.team===kickTeam&&p.slot>0),
      centralForwards=kickoffCandidates.filter(p=>['ST','CF'].includes(String(p.position||'').toUpperCase())),
      wideForwards=kickoffCandidates.filter(p=>['LW','RW','LF','RF'].includes(String(p.position||'').toUpperCase())),
      p=(centralForwards.length?centralForwards:wideForwards.length?wideForwards:kickoffCandidates)
        .sort((a,b)=>dist(a.p,[0,0])-dist(b.p,[0,0]))[0];
    p.p=[-dir(kickTeam)*.7,0];ball.owner=p.id;ball.lock=.35;
    controlled=players.filter(p=>!p.sentOff&&p.team===0&&p.slot>0).sort((a,b)=>dist(a.p,[0,0])-dist(b.p,[0,0]))[0].id;
    if(mode==='coop')selectCoop();
  }
  function createPitchPlayers(lineup,team){
    return lineup.map((entry,i)=>({
      id:team*11+i,playerId:entry.playerId,team,slot:i,position:entry.position,
      roster:entry.player,appearance:entry.appearance,p:[0,0],v:[0,0],yaw:0,
      action:'',act:0,phase:0,turn:0,joints:[0,0,0,0],cool:0,stamina:100,tackle:null,yellows:0,sentOff:false
    }));
  }
  function start(logLineups=true){
    // Retain shared kit and model caches across modes.
    coopCharge=null;coopKeys.clear();
    subCounts=[0,0];subUsed=[new Set(),new Set()];subFrom=null;detailsOpen=false;detailsKey=null;
    matchSquads=teams.map(club=>SquadManager.snapshot(club));
    const homeLineup=matchSquads[0].xi,awayLineup=matchSquads[1].xi;
    players=[...createPitchPlayers(homeLineup,0),...createPitchPlayers(awayLineup,1)];
    const audit=[
      ...SquadManager.verify(matchSquads[0],players.slice(0,11),0).map(p=>({team:'Home',...p})),
      ...SquadManager.verify(matchSquads[1],players.slice(11,22),11).map(p=>({team:'Away',...p}))
    ];
    if(logLineups){
      console.info('Kickoff lineup verified against Squad Inspector',audit);
      if(console.table)console.table(audit);
    }
    score=[0,0];stats=[{shots:0,passes:0,tackles:0,possession:0},{shots:0,passes:0,tackles:0,possession:0}];
    elapsed=0;half=1;direction=1;simTime=0;lastActionAt=-Infinity;matchTime=0;goalPause=0;goalTime=-100;netImpact=[1000,0,0];active=true;paused=false;clearCharge();pendingShot=null;modDown=false;
    referee=MatchOfficials.create();advantage=null;setPiece=null;refCallTime=0;contactTimes.clear();turf=[];switchCooldown=0;coopSwitchCooldown=0;lastSwitched=-1;switchFlashUntil=0;MatchOfficials.clear();
    resetPositions();restart=1.1;
    if(gameType==='shootout')beginShootout();else{shootout=null;announce('KICKOFF')}
    show('match');
  }
  function beginShootout(){
    shootoutCameraKey='';
    shootout={attempts:[0,0],goals:[0,0],results:[[],[]],team:0,phase:'aim',shooter:-1,keeper:-1,aimX:0,aimY:1.15,power:0,charge:0,timingProgress:0,timingAccuracy:0,chargeHeld:false,age:0,reaction:0,overlay:true,dive:false,keeperTarget:0,keeperLift:0,nextTeam:0,coopTaker:false};
    score=[0,0];elapsed=0;matchTime=0;half=1;restart=0;goalPause=0;clearCharge();
    prepareShootoutKick(0);
  }
  function prepareShootoutKick(team){
    if(!shootout)return;
    const s=shootout,d=dir(team),P=PITCH_DIMENSIONS;
    s.team=team;s.phase=team===0?'aim':'keeper';s.age=0;s.reaction=team===0?.15:1.65;s.dive=false;s.keeperReacted=false;s.hopped=false;s.charge=0;s.timingProgress=0;s.timingAccuracy=0;s.chargeHeld=false;s.power=0;
    s.aimX=team===0?0:(Math.random()-.5)*3.8;s.aimY=team===0?1.1:1.5+Math.random()*1.2;s.postHit=false;s.keeperChecked=false;s.keeperTarget=0;s.keeperLift=0;
    const takers=players.filter(p=>p.team===team&&p.slot>0&&!p.sentOff);
    const coopTaker=mode==='coop'&&team===0&&coopSide===0&&shootout.attempts[0]%2===1;
    const kicker=mode==='coop'&&team===0?players[coopTaker?coopPlayer:controlled]:takers[shootout.attempts[team]%Math.max(1,takers.length)]||players[team*11+1];
    const goalie=players.find(p=>p.team===1-team&&p.slot===0&&!p.sentOff);
    if(!kicker||!goalie)return;
    s.shooter=kicker.id;s.keeper=goalie.id;s.coopTaker=coopTaker;
    s.cameraKey=team+':'+kicker.id;
    kicker.p=[d*(P.penaltySpot-.95),0];kicker.v=[0,0];kicker.yaw=d*Math.PI/2;kicker.action='';kicker.act=0;
    goalie.p=[d*(P.halfLength-1.05),0];goalie.v=[0,0];goalie.yaw=-d*Math.PI/2;goalie.action='';goalie.act=0;
    for(const p of players){if(p.id!==kicker.id&&p.id!==goalie.id){p.v=[0,0];p.action='';p.act=0}}
    ball={p:[d*P.penaltySpot,BallVisual.radius,0],v:[0,0,0],spin:0,owner:team===0?kicker.id:null,lock:0,lastTeam:team};
    if(team===0)controlled=kicker.id;else controlled=goalie.id;
    clearCharge();modDown=false;restart=0;
    announce(team===0?'YOUR PENALTY':'KEEPER · READ THE TAKER');
  }
  function shootoutDive(z,lift=0){
    if(!shootout||shootout.team!==1||!['keeper','aiRunup'].includes(shootout.phase))return false;
    const g=players[shootout.keeper];if(!g)return false;
    shootout.dive=true;shootout.keeperTarget=clamp(z,-PITCH_DIMENSIONS.goalHalfWidth+1,PITCH_DIMENSIONS.goalHalfWidth-1);shootout.keeperLift=clamp(lift,0,1);
    GoalkeeperAI.startDive(g,shootout.keeperTarget,lift>=.55,.72);g.yaw=dir(shootout.team)*Math.PI/2+(z<0?-.38:.38);
    announce('DIVE');return true;
  }
  function shootoutKick(power){
    if(!shootout||shootout.team!==0||shootout.phase!=='aim')return;
    const s=shootout,k=players[s.shooter],d=dir(0);if(!k||!ball)return;
    const sweep=(s.age%2.5)/1.25;s.timingProgress=sweep<=1?sweep:2-sweep;s.power=clamp(power,.12,1);s.timingAccuracy=shotTimingAccuracy(s.timingProgress);const releaseAccuracy=s.timingAccuracy;s.chargeHeld=false;s.phase='flight';s.age=0;s.postHit=false;ball.owner=null;k.action='kick';k.act=.48;
    const vx=d*(22+s.power*8),distance=Math.max(1,PITCH_DIMENSIONS.halfLength-PITCH_DIMENSIONS.penaltySpot);
    const precision=releaseAccuracy,variance=.025+(1-precision)*8.4;
    const targetX=clamp(s.aimX+(Math.random()-.5)*variance,-PITCH_DIMENSIONS.goalHalfWidth-.65,PITCH_DIMENSIONS.goalHalfWidth+.65);
    const targetY=clamp(s.aimY+(Math.random()-.5)*variance*.42,.18,PITCH_DIMENSIONS.goalHeight+.12);
    s.strikeAim={x:targetX,y:targetY};
    const vz=targetX*Math.abs(vx)/distance;
    const flightTime=distance/Math.abs(vx),vy=(targetY-BallVisual.radius+.5*9.81*flightTime*flightTime)/flightTime;
    ball.v=[vx,vy,vz];ball.spin=targetX*.035;ball.lastTeam=0;ball.lock=0;
    announce('SHOT');
  }
  function resolveShootoutKick(result){
    if(!shootout||shootout.phase!=='flight')return;
    const s=shootout,t=s.team;
    s.attempts[t]++;s.results[t].push(result);if(result==='GOAL'){s.goals[t]++;score[t]++}
    s.phase='reaction';s.age=0;s.reaction=1.45;s.nextTeam=1-t;
    announce(result==='GOAL'?'GOAL':result==='SAVE'?'SAVED':'MISS');
    updateHud();
    const actor=players[s.shooter];if(actor&&result==='GOAL'){actor.action='celebrate';actor.act=.9}
    const regulationDecided=(s.attempts[0]<5||s.attempts[1]<5)&&
      (s.goals[0]>s.goals[1]+Math.max(0,5-s.attempts[1])||s.goals[1]>s.goals[0]+Math.max(0,5-s.attempts[0]));
    const pairDecided=s.attempts[0]>=5&&s.attempts[1]>=5&&s.attempts[0]===s.attempts[1]&&s.goals[0]!==s.goals[1];
    if(regulationDecided||pairDecided){s.phase='finished';active=false;paused=true;show('shootoutsummary')}
  }
  function stepShootout(dt){
    if(!shootout)return;
    const s=shootout;s.age+=dt;
    for(const p of players){p.act=Math.max(0,p.act-dt);GoalkeeperAI.tickDive(p);if(!p.act)p.action=''}
    if(s.phase==='aim'){
      const p=players[s.shooter],distance=Math.max(1,PITCH_DIMENSIONS.halfLength-PITCH_DIMENSIONS.penaltySpot),d=dir(0);
      const sweep=(s.age%2.5)/1.25;s.timingProgress=sweep<=1?sweep:2-sweep;
      if(p)p.yaw=Math.atan2(d*distance,s.aimX);
      let aimP2=s.coopTaker&&mode==='coop',aimKeys=aimP2?coopKeys:keys;
      const horizontal=(aimKeys.has(aimP2?'Numpad6':'KeyD')||(!aimP2&&aimKeys.has('ArrowRight'))?1:0)-(aimKeys.has(aimP2?'Numpad4':'KeyA')||(!aimP2&&aimKeys.has('ArrowLeft'))?1:0);
      const vertical=(aimKeys.has(aimP2?'Numpad8':'KeyW')||(!aimP2&&aimKeys.has('ArrowUp'))?1:0)-(aimKeys.has(aimP2?'Numpad5':'KeyS')||(!aimP2&&aimKeys.has('ArrowDown'))?1:0);
      s.aimX=clamp(s.aimX+horizontal*dt*4.2,-PITCH_DIMENSIONS.goalHalfWidth+.18,PITCH_DIMENSIONS.goalHalfWidth-.18);
      s.aimY=clamp(s.aimY+vertical*dt*2.25,.18,PITCH_DIMENSIONS.goalHeight-.08);
      if(s.chargeHeld){s.charge=Math.min(1,s.charge+dt*.8);if(p){p.action='windup';p.act=.28}}
    }else if(s.phase==='keeper'){
      const g=players[s.keeper];if(g&&!s.dive){let v=padMove[0]||((keys.has('ArrowRight')||keys.has('KeyD'))?1:0)-((keys.has('ArrowLeft')||keys.has('KeyA'))?1:0);g.p[1]=clamp(g.p[1]+v*dt*3.2,-3.25,3.25);s.keeperTarget=g.p[1]}
      if(g&&!s.hopped&&s.age>.52){s.hopped=true;g.action='keeperHop';g.act=.34}
      if(s.age>=s.reaction){s.phase='aiRunup';s.age=0;const k=players[s.shooter];if(k){s.runupStart=[...k.p];k.action='windup';k.act=.3}announce('AI TAKER · SET')}
    }else if(s.phase==='aiRunup'){
      const g=players[s.keeper];if(g&&!s.dive){let v=padMove[0]||((keys.has('ArrowRight')||keys.has('KeyD'))?1:0)-((keys.has('ArrowLeft')||keys.has('KeyA'))?1:0);g.p[1]=clamp(g.p[1]+v*dt*3.2,-3.25,3.25);s.keeperTarget=g.p[1]}
      const k=players[s.shooter],runup=clamp(s.age/1.25,0,1);s.timingProgress=runup;if(k&&s.runupStart){k.p=[mix(s.runupStart[0],dir(s.team)*(PITCH_DIMENSIONS.penaltySpot-.12),runup),mix(s.runupStart[1],0,runup)];k.yaw=dir(s.team)*Math.PI/2}
        if(s.age>=1.25){s.aimX=clamp((Math.random()-.5)*6+(s.dive?-s.keeperTarget*.32:0),-3.6,3.6);s.aimY=1.45+Math.random()*1.55;s.power=.58+Math.random()*.32;s.timingAccuracy=shotTimingAccuracy(s.timingProgress);s.phase='flight';s.age=0;s.postHit=false;s.keeperChecked=false;
        const d=dir(1);if(k){k.action='kick';k.act=.48;ball.p=[d*PITCH_DIMENSIONS.penaltySpot,BallVisual.radius,0];ball.owner=null;let vx=d*(22+s.power*8),distance=PITCH_DIMENSIONS.halfLength-PITCH_DIMENSIONS.penaltySpot,time=distance/Math.abs(vx),vy=(s.aimY-BallVisual.radius+.5*9.81*time*time)/time;ball.v=[vx,vy,clamp(s.aimX,-3.8,3.8)*Math.abs(vx)/distance];ball.lastTeam=1;ball.spin=s.aimX*.03;}
        announce('AI SHOT');}
    }else if(s.phase==='flight'){
      if(!ball)return;
      const g=players[s.keeper],d=dir(s.team),gx=d*(PITCH_DIMENSIONS.halfLength-1.15);
      if(s.team===0&&!s.hopped&&s.age>.025&&g){s.hopped=true;g.action='keeperHop';g.act=.34}
      if(s.team===0&&!s.keeperReacted&&s.age>.19&&g){s.keeperReacted=true;let quality=(g.roster.ratings?.REF||70)/100;s.dive=Math.random()<.62+quality*.18;if(s.dive){s.keeperTarget=clamp(s.aimX*(.5+quality*.25)+(Math.random()-.5)*1.4,-3.25,3.25);s.keeperLift=clamp((s.aimY-.4)/2.4,0,1);GoalkeeperAI.startDive(g,s.keeperTarget,s.keeperLift>.55,.72)}}
      ball.v[1]-=9.81*dt;ball.v[2]+=((ball.spin||0)*dt);ball.spin=(ball.spin||0)*Math.max(0,1-dt*.8);for(let i=0;i<3;i++)ball.p[i]+=ball.v[i]*dt;
      const keeperPlane=d*(PITCH_DIMENSIONS.halfLength-1.15),goalPlane=d*PITCH_DIMENSIONS.halfLength;
      if(!s.keeperChecked&&(ball.p[0]-keeperPlane)*d>=0){
        s.keeperChecked=true;let saveReach=1.05+((g?.roster.ratings?.REF||70)/100)*.55+((g?.roster.ratings?.DIV||70)/100)*.28;
        if(s.dive)saveReach+=.58;
        const keeperLane=g?.p?.[1]||0,reachHeight=1.9+((g?.roster.ratings?.DIV||70)/100)*.9+(s.dive?.58:0)+s.keeperLift*.45,save=Math.abs(ball.p[2]-keeperLane)<saveReach&&ball.p[1]<reachHeight&&ball.p[1]>.08;
        if(save){ball.v=[-d*6,1.4,Math.sign(ball.p[2]-keeperLane||1)*3];resolveShootoutKick('SAVE')}
      }
      if(s.phase==='flight'&&(ball.p[0]-goalPlane)*d>=0){
        const z=ball.p[2],y=ball.p[1],G=PITCH_DIMENSIONS.goalHalfWidth,H=PITCH_DIMENSIONS.goalHeight;
        const inside=Math.abs(z)<G-.08&&y>.06&&y<H-.06;
        if(inside){s.netImpact=[goalPlane,y,z];goalTime=simTime;resolveShootoutKick('GOAL')}
        else if(!s.postHit&&y>.05&&((Math.abs(Math.abs(z)-G)<BallVisual.radius*1.8&&y<H+.35)||(Math.abs(y-H)<BallVisual.radius*1.8&&Math.abs(z)<G+.35))){
          s.postHit=true;s.postHitAt=s.age;ball.v[0]=-d*5;if(Math.abs(Math.abs(z)-G)<BallVisual.radius*1.8)ball.v[2]=-Math.sign(z||1)*Math.max(2,Math.abs(ball.v[2])*.52);else ball.v[1]=-Math.max(2,Math.abs(ball.v[1])*.45);announce(Math.abs(y-H)<BallVisual.radius*1.8?'CROSSBAR':'POST');
        }else if(!s.postHit)resolveShootoutKick('MISS');
      }
      if(s.phase==='flight'&&s.postHit&&s.age-s.postHitAt>.32)resolveShootoutKick('MISS');
    }else if(s.phase==='reaction'&&s.age>=s.reaction){
      const tied=s.attempts[0]>=5&&s.attempts[1]>=5&&s.goals[0]===s.goals[1];
      prepareShootoutKick(s.nextTeam);if(tied)announce('SUDDEN DEATH');
    }
  }
  function announce(s){notice=s;noticeTime=2}
  function nearest(t,p,exclude=-1,keeper=false){
    return players.filter(q=>!q.sentOff&&q.team===t&&q.id!==exclude&&(keeper||q.slot!==0)).sort((a,b)=>dist(a.p,p)-dist(b.p,p))[0];
  }
  function selectCoop(exclude=controlled,direction=null){
    let candidates=players.filter(p=>!p.sentOff&&p.team===coopSide&&p.slot!==0&&p.id!==exclude&&(coopSide!==0||p.id!==controlled));
    if(direction&&Math.hypot(...direction)>.01){let current=players[coopPlayer],origin=current?.p||[ball.p[0],ball.p[2]],[dx,dz]=direction,n=Math.hypot(dx,dz);dx/=n;dz/=n;
      candidates.sort((a,b)=>{let score=p=>{let vx=p.p[0]-origin[0],vz=p.p[1]-origin[1],l=Math.hypot(vx,vz)||1;return ((vx*dx+vz*dz)/l)*3.2-l*.035-dist(p.p,[ball.p[0],ball.p[2]])*.006};return score(b)-score(a)})
    }else candidates.sort((a,b)=>dist(a.p,[ball.p[0],ball.p[2]])-dist(b.p,[ball.p[0],ball.p[2]]));
    let q=candidates[0];
    coopPlayer=q?q.id:-1;return q;
  }
  function switchPlayer(direction=null){
    if(!active||paused||detailsOpen||!ball||switchCooldown>0)return false;
    const previous=controlled,current=players[controlled],origin=current?.p||[ball.p[0],ball.p[2]],target=[ball.p[0],ball.p[2]];
    let candidates=players.filter(p=>!p.sentOff&&p.team===0&&p.slot!==0&&p.id!==controlled&&(mode!=='coop'||p.id!==coopPlayer));
    if(!candidates.length)return false;
    if(direction&&Math.hypot(...direction)>.01){let [dx,dz]=direction,n=Math.hypot(dx,dz);dx/=n;dz/=n;
      candidates=candidates.map(p=>{let vx=p.p[0]-origin[0],vz=p.p[1]-origin[1],l=Math.hypot(vx,vz)||1,alignment=(vx*dx+vz*dz)/l;
        return {p,score:alignment*3.2-l*.035-dist(p.p,target)*.006}}).sort((a,b)=>b.score-a.score);
      if(candidates[0].score<-.45)return false;controlled=candidates[0].p.id;
    }else{
      candidates.sort((a,b)=>{
        let score=p=>{let ballDist=dist(p.p,target),lane=dist(p.p,origin),press=dist(p.p,target)<12?1:0;
          return -ballDist*.72-lane*.08+press*1.2+(p.id===lastSwitched?-.9:0)};
        return score(b)-score(a);
      });controlled=candidates[0].id;
    }
    lastSwitched=previous;switchCooldown=.22;switchFlashUntil=simTime+.42;clearCharge();return true;
  }
  function offsideIds(p,receiver,target){
    if(!receiver||receiver.team!==p.team||target[0]*dir(p.team)<=p.p[0]*dir(p.team))return [];
    let defenders=players.filter(q=>!q.sentOff&&q.team!==p.team&&q.slot!==0).map(q=>q.p[0]*dir(p.team)).sort((a,b)=>b-a);
    if(defenders.length<2)return [];
    let line=Math.max(0,defenders[1],ball.p[0]*dir(p.team));
    return players.filter(q=>!q.sentOff&&q.team===p.team&&q.slot!==0&&q.id!==p.id&&q.p[0]*dir(p.team)>line+.15).map(q=>q.id);
  }
  function callOffside(q){
    if(!q||!ball?.offsideIds?.includes(q.id))return false;
    let spot=[...q.p],awarded=1-q.team;ball.offsideIds=[];clearCharge();coopCharge=null;modDown=false;
    MatchOfficials.whistle();placeSetPiece(awarded,spot,true,{indirect:true,kind:'offside',text:'OFFSIDE · INDIRECT FREE KICK'});return true;
  }
  function coopInput(){
    let x=(coopKeys.has('Numpad6')?1:0)-(coopKeys.has('Numpad4')?1:0);
    let z=(coopKeys.has('Numpad5')?1:0)-(coopKeys.has('Numpad8')?1:0);
    let v=coopMove.some(n=>Math.abs(n)>.15)?coopMove:[x,z];return len(v)>1?norm(v):v;
  }
  function queueSkill(p,x,z,controlled=false){
    if(!p||p.sentOff||ball?.owner!==p.id||!active||paused||restart>0||goalPause>0)return false;
    if(Math.hypot(x,z)<.55)return false;
    let stars=Number(p.roster.skillMoves??p.roster.skillMovesStars??Math.ceil((p.roster.ratings?.DRI||65)/20));
    let move=controlled?'Ball Roll':Math.abs(x)>.45&&Math.abs(z)>.45&&stars>=4?'Elastico':Math.abs(x)>Math.abs(z)?(stars>=3?'Stepover':'Body Feint'):
      z<0&&stars>=3?'Heel-to-Heel Flick':'Roulette';
    p.skillBuffer={move,expires:simTime+.22};return true;
  }
  function coopAction(type,source,down){
    if(!down){
      if(coopCharge?.source!==source)return;
      let c=coopCharge;coopCharge=null;let p=players[c.id];
      if(active&&!paused&&p&&!p.sentOff&&p.id===coopPlayer&&ball?.owner===p.id)kick(p,c.type,Math.max(.12,c.power),{timingAccuracy:c.type==='shot'?shotTimingAccuracy(c.power):undefined});
      return;
    }
    if(mode!=='coop'||state!=='match'||!active||paused||restart>0||goalPause>0||coopCharge)return;
    let p=players[coopPlayer];if(!p||p.sentOff)return;
    if(ball.owner!==p.id){
      if(type==='pass')return;
      if(type==='shot'||type==='lob')startTackle(type==='lob'?'slide':'stand',p);
      return;
    }
    coopCharge={type,source,id:p.id,power:0};
  }
  function coopPads(){
    let pads=GamepadInput.read();
    return {first:pads[0],second:pads[1],p2:coopPad==='first'?pads[0]:pads[1]};
  }
  function coopStatus(){let pads=coopPads();return 'P1 · '+(coopPad==='first'?'Keyboard':pads.first?'Gamepad + keyboard':'Keyboard')+'  |  P2 · '+(pads.p2?'Gamepad connected':'Keyboard / gamepad waiting')}
  function pollCoop(dt){
    let pads=coopPads(),p=pads.p2;
    let status=$('coop-status');
    if(status)status.textContent=coopStatus();
    let live=$('coop-live');if(live){live.hidden=mode!=='coop'||state!=='match';if(!live.hidden)live.textContent=coopStatus()+' · P2 '+(coopSide?'away':'home')}
    if(mode!=='coop'||state!=='match'||paused||detailsOpen){coopMove=[0,0];coopSprint=false;coopFine=false;coopStrafe=false;coopStick=[0,0];coopPrev=[];coopCharge=null;return}
    coopSwitchCooldown=Math.max(0,coopSwitchCooldown-dt);
    let now=p?p.buttons.map(b=>b.pressed):[];
    let axis=i=>Math.abs(p?.axes[i]||0)>.15?p.axes[i]:0;
    coopMove=[axis(0),axis(1)];coopSprint=(p?.buttons[7]?.value||0)>.15||coopKeys.has('NumpadAdd');coopFine=!!now[5]||coopKeys.has('NumpadMultiply');coopStrafe=!!now[4]||coopKeys.has('NumpadSubtract');
    let stick=[p?Number(p.axes[2])||0:0,p?Number(p.axes[3])||0:0],stickMag=Math.hypot(...stick);
    if(shootout&&shootout.team===0&&shootout.phase==='aim'&&shootout.coopTaker){
      const s=shootout,dead=v=>{let a=Math.abs(v);return a<.13?0:Math.sign(v)*((a-.13)/.87)**1.4};
      s.aimX=clamp(s.aimX+dead(axis(0))*dt*4.2,-PITCH_DIMENSIONS.goalHalfWidth+.18,PITCH_DIMENSIONS.goalHalfWidth-.18);
      s.aimY=clamp(s.aimY-dead(axis(1))*dt*2.25,.18,PITCH_DIMENSIONS.goalHeight-.08);
      if(now[0]||now[1])s.chargeHeld=true;else if((coopPrev[0]||coopPrev[1])&&s.chargeHeld){s.chargeHeld=false;shootoutKick(Math.max(.3,s.charge))}
      if(now[11]&&!coopPrev[11]){s.overlay=!s.overlay;updateHud()}
      coopPrev=now;return;
    }
    if(!detailsOpen&&stickMag>.72&&Math.hypot(...coopStick)<.45){if(coopFine)queueSkill(players[coopPlayer],stick[0],stick[1],true);else if(settings.switchMode!=='Button Only'&&coopSwitchCooldown<=0&&selectCoop(controlled,stick)){coopSwitchCooldown=.22;switchFlashUntil=simTime+.42}}coopStick=stick;
    for(let [i,type] of [[0,'pass'],[1,'shot'],[3,'through'],[2,'lob']]){
      if(now[i]&&!coopPrev[i])coopAction(type,'coopPad'+i,true);
      if(!now[i]&&coopPrev[i])coopAction(type,'coopPad'+i,false);
    }
    if(!detailsOpen&&now[8]&&!coopPrev[8]&&settings.switchMode!=='Right-Stick Only'&&coopSwitchCooldown<=0&&selectCoop(controlled)){coopSwitchCooldown=.22;switchFlashUntil=simTime+.42}
    if(!detailsOpen&&now[4]&&!coopPrev[4]&&settings.switchMode!=='Right-Stick Only'&&coopSwitchCooldown<=0&&selectCoop(controlled)){coopSwitchCooldown=.22;switchFlashUntil=simTime+.42}
    if(now[9]&&!coopPrev[9]){padPrev=now.slice();backAction()}
    coopPrev=now;
  }
  function targetMate(p,through=false,power=.65){
    let aim=p.id===controlled?norm(inputMove()):mode==='coop'&&p.id===coopPlayer?norm(coopInput()):[dir(p.team),0];if(!len(aim))aim=[dir(p.team),0];
    let candidates=players.filter(q=>!q.sentOff&&q.team===p.team&&q.id!==p.id&&q.slot!==0);
    return candidates.sort((a,b)=>{
      const value=q=>{let d=sub(q.p,p.p),l=len(d)||1,alignment=(d[0]*aim[0]+d[1]*aim[1])/l;
        return (alignment>.57?40:0)+alignment*22-Math.abs(l-(through?23:16))*.35+(q.p[0]-p.p[0])*dir(p.team)*.08};
      return value(b)-value(a);
    })[0];
  }
  function kick(p,type,power=.65,options={}){
    if(!p||ball.owner!==p.id||p.cool>0)return false;
    let target,sp,vy=0,receiver=null,isThrow=!!setPiece?.throwIn;
    if(type==='shot'){
      let m=p.id===controlled?inputMove():mode==='coop'&&p.id===coopPlayer?coopInput():[0,0],z=clamp(m[1]*2.6,-3.1,3.1);
      let sho=p.roster.ratings.SHO/85;
      let finesse=p.id===controlled&&(padFine||keys.has('KeyC'));
      let event=options.powerShot?'powerShot':options.chip?'chip':options.lowDriven?'lowDriven':finesse?'finesse':
        setPiece?'deadBall':options.volley?(ball.p[1]>1.25?'header':'acrobatic'):
        Math.abs(p.p[1])>10&&PlayStyles.scale(p,'trivela')>1?'trivela':null;
      if(event)sho*=PlayStyles.activate(p,event,simTime);
      const timing=clamp(options.timingAccuracy??.62,0,1),finishing=clamp((p.roster.ratings.COM??p.roster.ratings.FIN??p.roster.ratings.SHO??70)/100,0,1);
      const aimSpread=.06+(1-timing)*8.2+(1-finishing)*.16;
      target=[dir(p.team)*(PITCH_DIMENSIONS.halfLength-1),clamp(z+(Math.random()-.5)*aimSpread,-PITCH_DIMENSIONS.goalHalfWidth-.65,PITCH_DIMENSIONS.goalHalfWidth+.65)];sp=(14+power*15)*sho;vy=1.6+power*3;
      if(options.powerShot){sp*=1.22;vy=.7+power*.8}
      else if(options.chip){vy=4.2+power*2;sp*=.78}
      else if(options.lowDriven){vy=.35;sp*=1.04}
      else if(finesse){vy=1.6+power;target[1]=Math.sign(p.p[1]||1)*-2.7}
      options.curve=(options.powerShot?2.2:finesse||event==='trivela'?1.4:.25)*sho;
      stats[p.team].shots++;
    }else{
      let mate=targetMate(p,type==='through',power);receiver=mate;
      let pas=clamp(p.roster.ratings.PAS/80,.75,1.25);
      let arrival=(1.6+power*8.4)*pas;
      let distance=mate?dist(mate.p,p.p):10;
      let flight=distance/(Math.sqrt(arrival*arrival+2*rollingDecel*distance)||1);
      target=mate?[mate.p[0]+mate.v[0]*flight*.65+(type==='through'?dir(p.team)*(1+power*3):0),
        mate.p[1]+mate.v[1]*flight*.65]:[p.p[0]+dir(p.team)*10,p.p[1]];
      target=[clamp(target[0],-PITCH_DIMENSIONS.halfLength+2,PITCH_DIMENSIONS.halfLength-2),clamp(target[1],-PITCH_DIMENSIONS.halfWidth+2,PITCH_DIMENSIONS.halfWidth-2)];
      var passOffside=offsideIds(p,receiver,target);
      distance=dist(target,p.p);
      let passDrag=rollingDrag*(1.25-.55*power);
      sp=Math.sqrt(arrival*arrival+2*rollingDecel*distance)+passDrag*distance+.25;
      let event=setPiece?.throwIn?'throwIn':options.inventive?'inventive':type==='through'?'through':type==='lob'?(distance>22?'lob':'cross'):distance<12?'shortPass':'pass';
      let bonus=PlayStyles.activate(p,event,simTime);
      sp*=bonus;
      if(type==='lob')sp=(11+power*13)*pas*bonus;
      if(event==='shortPass')sp*=PlayStyles.scale(p,'pass');
      if(event==='throwIn'){sp=(10+power*9)*bonus;vy=4+power*2}
      else vy=type==='lob'?3+power*6:type==='through'?.65+(1-power)*.45:.2;
      if(type==='through'||type==='lob')options.curve=(type==='through'?.28:.65)*bonus;
      if(options.inventive)options.curve=.9*bonus;
      stats[p.team].passes++;
    }
    let d=norm(sub(target,p.p));p.yaw=Math.atan2(d[0],d[1]);p.action='kick';p.act=.48;p.cool=.55;
    p.keeperState=null;
    ball.owner=null;ball.p=[p.p[0]+d[0]*.65,isThrow?1.55:BallVisual.radius+.01,p.p[1]+d[1]*.65];
    ball.v=[d[0]*sp,vy,d[1]*sp];ball.lock=.23;ball.curve=options.curve||0;ball.lastTeam=p.team;
    ball.offsideIds=type==='pass'||type==='through'?passOffside||[]:[];
    ball.assist=(type==='pass'||type==='through')&&receiver?{id:receiver.id,until:simTime+4}:null;
    ball.rollDrag=ball.assist?rollingDrag*(1.25-.55*power):rollingDrag;
    ball.assistTurn=(1.45-.55*power)*PlayStyles.scale(p,type==='through'?'through':'pass');
    if(setPiece)setPiece=null;
    if(options.go){p.run=Tactics.run(p,ball,dir(p.team),players.filter(q=>q.team!==p.team),simTime,'give')}
    if(p.id===controlled&&receiver&&(mode!=='coop'||receiver.id!==coopPlayer))controlled=receiver.id;
    if(mode==='coop'&&p.id===coopPlayer&&receiver&&receiver.id!==controlled)coopPlayer=receiver.id;
    return true;
  }
  function distributeKeeper(p,delivery){
    if(!delivery)return;
    let target=delivery.target,d=norm(sub(target,p.p)),kind=delivery.kind;
    if(!len(d))d=[dir(p.team),0];
    let bonus=kind==='throw'?PlayStyles.activate(p,'keeperThrow',simTime):1,speed=(kind==='punt'?22:kind==='throw'?15:10)*bonus;
    p.yaw=Math.atan2(d[0],d[1]);p.action=kind==='throw'||kind==='roll'?'keeperThrow':'kick';p.act=.48;
    p.keeperProtection=.4;p.cool=0;
    ball.owner=null;ball.p=[p.p[0]+d[0]*.8,kind==='roll'?BallVisual.radius+.01:1.25,p.p[1]+d[1]*.8];
    ball.v=[d[0]*speed,kind==='punt'?5:kind==='throw'?2:0,d[1]*speed];
    ball.lock=.35;ball.curve=0;ball.lastTeam=p.team;ball.assist=delivery.id===null?null:{id:delivery.id,until:simTime+4};
    ball.assistTurn=1.4;stats[p.team].passes++;
  }
  function clearCharge(){charging=false;charge=0;chargeType='';chargeSource='';chargeGo=false;chargePowerShot=false;chargeChip=false;chargeSpecial=false;chargeVolley=false;chargePlayer=-1}
  function refCall(kind,text){
    MatchOfficials.call(kind,text);refCallTime=2.5;
  }
  function placeSetPiece(team,spot,showCall=true,options={}){
    advantage=null;clearCharge();coopCharge=null;modDown=false;modUsed=false;
    let d=dir(team),P=PITCH_DIMENSIONS,penalty=!options.indirect&&spot[0]*d>P.halfLength-P.penaltyDepth&&Math.abs(spot[1])<P.penaltyHalfWidth*.72;
    let place=penalty?[d*P.penaltySpot,0]:[clamp(spot[0],-P.halfLength+2,P.halfLength-2),clamp(spot[1],-P.halfWidth+2,P.halfWidth-2)];
    let taker=nearest(team,place);if(!taker)return;
    taker.p=[place[0]-d*.65,place[1]];taker.v=[0,0];taker.yaw=d*Math.PI/2;taker.cool=0;
    ball={p:[place[0],BallVisual.radius,place[1]],v:[0,0,0],spin:0,owner:taker.id,lock:1.5};
    setPiece={team,id:taker.id,penalty,indirect:!!options.indirect,kind:options.kind||'free',timer:2.1,spot:place};restart=1.2;
    if(mode==='coop'&&team===coopSide&&(team!==0||coopPlayer===taker.id))coopPlayer=taker.id;
    else if(team===0)controlled=taker.id;
    if(penalty){
      for(let p of players){
        if(p.sentOff||p.id===taker.id)continue;
        if(p.team!==team&&p.slot===0){p.p=[d*(PITCH_DIMENSIONS.halfLength-2),0];continue}
        p.p[0]=d*Math.min(p.p[0]*d,place[0]*d-9.5*PITCH_DIMENSIONS.scale);
      }
    }
    let restartText=options.text||(penalty?'PENALTY KICK':options.kind==='corner'?'CORNER KICK':options.kind==='goal-kick'?'GOAL KICK':options.kind==='offside'?'OFFSIDE · INDIRECT FREE KICK':'FREE KICK');
    announce(restartText);
    if(showCall)refCall(options.kind==='offside'?'offside':'free',restartText);
  }
  function foul(p,q,decision){
    if(!decision.foul||setPiece||advantage||p.sentOff||q.sentOff)return false;
    let spot=[...q.p],team=q.team,card=MatchOfficials.discipline(p,decision.severity);
    if(p.sentOff){
      if(p.slot===0){
        let replacement=players.find(v=>v.team===p.team&&!v.sentOff&&v.slot!==0);
        if(replacement)[p.slot,replacement.slot]=[replacement.slot,p.slot];
      }
      if(controlled===p.id){let replacement=nearest(0,spot);if(replacement)controlled=replacement.id}
      if(mode==='coop'&&coopPlayer===p.id)selectCoop();
      if(ball.owner===p.id){ball.owner=q.id;ball.lock=.4}
    }
    referee.action='signal';referee.act=1.6;referee.cardColor=card==='red'?'#f44a44':'#f8d335';
    refCall(card,(card==='red'?'RED CARD':'YELLOW CARD')+' · '+p.roster.name+' · '+decision.reason);
    clearCharge();coopCharge=null;modDown=false;modUsed=false;
    if(ball.owner===q.id&&spot[0]*dir(team)>0){
      advantage={team,spot,until:simTime+2.5};announce('ADVANTAGE');refCall('advantage','ADVANTAGE');return true;
    }
    MatchOfficials.whistle();
    placeSetPiece(team,spot,false,{kind:'foul'});return true;
  }
  function startTackle(kind,actor=null){
    if(!active||paused||restart>0||goalPause>0||setPiece||(!actor&&charging))return;
    let p=actor||players[controlled];if(!p||p.sentOff||p.cool>0||ball.owner===p.id)return;
    if(ball.owner!==null&&players[ball.owner].team===p.team)return;
    let yaw=kind==='slide'&&len(p.v)>.8?Math.atan2(p.v[0],p.v[1]):p.yaw;
    p.yaw=yaw;p.tackle={kind,age:0,done:false,yaw};
    p.action=kind==='slide'?'slide':'stand';p.act=kind==='slide'?.8:.48;
    p.cool=kind==='slide'?1.4:.85;stats[p.team].tackles++;
    if(kind==='slide')for(let i=0;i<18;i++){
      let a=i*2.39996;
      turf.push({p:[p.p[0],.06,p.p[1]],v:[Math.cos(a)*1.5,1.1+(i%4)*.27,Math.sin(a)*1.5],life:.4+(i%3)*.06});
    }
  }
  function resolveTackle(p,dt){
    let t=p.tackle;if(!t)return;t.age+=dt;
    if(t.age>(t.kind==='slide'?.68:.34)){p.tackle=null;return}
    if(t.done||t.age<(t.kind==='slide'?.10:.055))return;
    let reach=t.kind==='slide'?1.65*PlayStyles.scale(p,'slide'):1.15*PlayStyles.scale(p,'stand'),forward=[Math.sin(t.yaw),Math.cos(t.yaw)];
    let q=players.filter(v=>!v.sentOff&&v.team!==p.team&&!GoalkeeperAI.protected(v)&&dist(v.p,p.p)<reach)
      .sort((a,b)=>dist(a.p,p.p)-dist(b.p,p.p))[0];
    if(!q)return;
    let dp=sub(q.p,p.p);if(dp[0]*forward[0]+dp[1]*forward[1]<-.25)return;
    let b=[ball.p[0],ball.p[2]],ballNear=dist(p.p,b)<reach&&
      (ball.owner===q.id||ball.owner===null);
    let lastMan=q.p[0]*dir(q.team)>27&&players.filter(v=>!v.sentOff&&v.team===p.team&&v.slot!==0&&v.p[0]*dir(q.team)>q.p[0]*dir(q.team)).length===0;
    let decision=MatchOfficials.assess(p,q,ball,t.kind,lastMan);t.done=true;
    PlayStyles.activate(p,t.kind==='slide'?'slide':'stand',simTime);
    if(ballNear&&decision.ballFirst){
      ball.owner=p.id;ball.lock=.45;ball.assist=null;return;
    }
    if(decision.foul)foul(p,q,decision);
    else if(ballNear){ball.owner=p.id;ball.lock=.45;ball.assist=null}
  }
  let lastActionAt=-Infinity;
  function beginCharge(type,source){
    if(!active||paused||restart>0||goalPause>0||charging||pendingShot)return;
    if(simTime-lastActionAt<.2)return;
    let p=players[controlled];if(!p||p.sentOff||!ball)return;
    if(ball.owner!==p.id){
      if(type==='shot'&&ball.owner===null&&ball.p[1]>.55&&dist(p.p,[ball.p[0],ball.p[2]])<1.4&&p.cool<=0){
        ball.owner=p.id;charging=true;charge=0;chargeType='shot';chargeSource=source;chargePlayer=p.id;chargeVolley=true;return;
      }
      lastActionAt=simTime;
      if(type==='pass')return;
      if(type==='lob')startTackle('slide');
      if(type==='shot')startTackle('stand');
      return;
    }
    charging=true;charge=0;chargeType=type;chargeSource=source;chargePlayer=p.id;
    chargeSpecial=keys.has('KeyZ')||padSpecial;
    chargeGo=type==='pass'&&modDown;chargePowerShot=type==='shot'&&modDown&&(padFine||keys.has('KeyC'));
    chargeChip=type==='shot'&&modDown&&!chargePowerShot;
    if(modDown)modUsed=true;
  }
  function endCharge(source){
    if(!charging||source!==chargeSource)return;
    let type=chargeType,id=chargePlayer,power=Math.max(.12,charge),go=chargeGo,powerShot=chargePowerShot,chip=chargeChip,special=chargeSpecial,volley=chargeVolley,timing=shotTimingAccuracy(charge);
    let p=players[controlled];clearCharge();
    if(!active||paused||!p||p.sentOff||p.id!==id||ball?.owner!==id)return;
    lastActionAt=simTime;
    if(type==='shot'&&powerShot&&ball.owner===p.id){
      let wind=.22/PlayStyles.scale(p,'powerShot');
      p.action='windup';p.act=wind+.06;pendingShot={id:p.id,power,delay:wind,timingAccuracy:timing};return;
    }
    kick(p,type,power,{go,chip,volley,timingAccuracy:type==='shot'?timing:undefined,lowDriven:type==='shot'&&special,inventive:type!=='shot'&&special});
  }
  function modStart(){if(!modDown){modDown=true;modUsed=false;modTime=0}}
  function modEnd(){
    if(modDown&&!modUsed&&modTime<.45&&active&&!paused&&!charging&&goalPause<=0){
      let p=players[controlled],q=targetMate(p,true);
      if(q){q.run=Tactics.run(q,ball,dir(q.team),players.filter(v=>v.team!==q.team),simTime);announce('TRIGGER RUN')}
    }
    modDown=false;modUsed=false;
  }
  function inputMove(){
    let x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
    let z=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);
    let v=device==='pad'?padMove:[x,z];return len(v)>1?norm(v):v;
  }
  // Replay snapshots contain only visual state. Match physics never reads them.
  function snapshotBody(p){
    return {id:p.id,playerId:p.playerId,position:p.position,team:p.team,slot:p.slot,roster:p.roster,appearance:p.appearance,official:p.official,cardColor:p.cardColor,
      p:[...p.p],v:[...p.v],yaw:p.yaw,phase:p.phase,turn:p.turn,action:p.action,act:p.act,sentOff:p.sentOff,
      joints:[],run:p.run?{...p.run}:null};
  }
  function recordReplay(){
    replayFrames.push({
      time:simTime,controlled,players:players.map(snapshotBody),referee:snapshotBody(referee),
      ball:{p:[...ball.p],v:[...ball.v],spin:ball.spin}
    });
    while(replayFrames.length>38)replayFrames.shift();
  }
  function isReplaying(){
    return state==='match'&&!paused&&goalPause>0&&GOAL_PAUSE-goalPause>=REPLAY_DELAY&&replayFrames.length>1;
  }
  function replayView(){
    if(!isReplaying())return null;
    let progress=clamp((GOAL_PAUSE-goalPause-REPLAY_DELAY)/(GOAL_PAUSE-REPLAY_DELAY),0,1);
    let count=Math.min(replayFrames.length,Math.round(REPLAY_LOOKBACK*20)+1);
    let f=replayFrames.length-count+progress*(count-1),i=Math.floor(f),u=f-i;
    let a=replayFrames[i],b=replayFrames[Math.min(i+1,replayFrames.length-1)];
    const vec=(x,y)=>x.map((v,k)=>mix(v,y[k],u));
    function blend(x,y){
      let base=u<.5?x:y;
      return {...base,p:vec(x.p,y.p),v:vec(x.v,y.v),yaw:x.yaw+angle(x.yaw,y.yaw)*u,
        phase:mix(x.phase,y.phase,u),turn:mix(x.turn,y.turn,u),act:mix(x.act,y.act,u),joints:[]};
    }
    return {time:mix(a.time,b.time,u),controlled:u<.5?a.controlled:b.controlled,
      players:a.players.map((p,k)=>blend(p,b.players[k])),referee:blend(a.referee,b.referee),
      ball:{p:vec(a.ball.p,b.ball.p),v:vec(a.ball.v,b.ball.v),spin:mix(a.ball.spin,b.ball.spin,u)},progress};
  }
  function simulate(dt){
    let wasPlaying=active&&!paused&&state==='match';
    stepSimulation(dt);
    if(wasPlaying&&active&&(goalPause===0||goalPause===GOAL_PAUSE)){
      if(++replayTick%3===0||goalPause===GOAL_PAUSE)recordReplay();
    }
  }
  function stepSimulation(dt){
    simTime+=dt;
    switchCooldown=Math.max(0,switchCooldown-dt);
    if(!active||paused)return;
    if(shootout){stepShootout(dt);return}
    if(charging&&ball?.owner!==chargePlayer)clearCharge();
    if(coopCharge&&ball?.owner!==coopCharge.id)coopCharge=null;
    if(refCallTime>0){refCallTime-=dt;if(refCallTime<=0)MatchOfficials.clear()}
    if(advantage){
      if(ball.owner!==null&&players[ball.owner].team!==advantage.team){let a=advantage;MatchOfficials.whistle();placeSetPiece(a.team,a.spot)}
      else if(simTime>advantage.until)advantage=null;
    }
    if(setPiece){
      setPiece.timer-=dt;
      if(setPiece.timer<=0&&setPiece.team!==0&&!(mode==='coop'&&setPiece.team===coopSide)){
        let p=players[setPiece.id];kick(p,setPiece.penalty?'shot':'pass',.7);
      }
    }
    for(let g of turf){g.life-=dt;g.v[1]-=9.81*dt;for(let i=0;i<3;i++)g.p[i]+=g.v[i]*dt}
    turf=turf.filter(g=>g.life>0&&g.p[1]>0);
    if(charging&&(keys.has('KeyZ')||padSpecial))chargeSpecial=true;
    if(charging)charge=Math.min(1,charge+dt*(chargeType==='shot'?.8:1.05));
    if(coopCharge)coopCharge.power=Math.min(1,coopCharge.power+dt*(coopCharge.type==='shot'?.8:1.05));
    if(modDown)modTime+=dt;
    if(charging&&modDown){
      modUsed=true;if(chargeType==='pass')chargeGo=true;
      if(chargeType==='shot'&&(padFine||keys.has('KeyC')))chargePowerShot=true;
      if(chargeType==='shot'&&!chargePowerShot)chargeChip=true;
    }
    if(goalPause>0){
      goalPause=Math.max(0,goalPause-dt);
      for(let p of players){p.act=Math.max(0,p.act-dt);if(!p.act)p.action=''}
      if(goalPause<=0){resetPositions(nextKick);restart=.8}
      return;
    }
    if(restart>0)restart=Math.max(0,restart-dt);
    else elapsed+=dt;
    matchTime=elapsed/(settings.minutes*60*2)*90;
    if(elapsed>=settings.minutes*60&&half===1){
      half=2;direction=-1;resetPositions(1);restart=1.4;announce('HALF TIME · SECOND HALF');return;
    }
    if(elapsed>=settings.minutes*120){active=false;paused=false;if(mode==='ut'){let reward=UltimateTeam.finish(score);show('home');UltimateTeamUI.finish(reward)}else{let reward=UltimateTeam.awardMatch(score,settings.difficulty);stats.economy=reward;paused=true;show('full')}return}
    if(pendingShot){
      pendingShot.delay-=dt;
      if(pendingShot.delay<=0){
        let shot=pendingShot;pendingShot=null;
        if(ball.owner===shot.id)kick(players[shot.id],'shot',shot.power,{powerShot:true,timingAccuracy:shot.timingAccuracy});
      }
    }
    let holding=new Set(),keeperAI=new Set();
    for(let p of players){
      p.keeperProtection=Math.max(0,(p.keeperProtection||0)-dt);if(p.slot!==0)continue;
      let userKeeper=p.id===controlled||(mode==='coop'&&p.id===coopPlayer);
      if(!setPiece&&!userKeeper)keeperAI.add(p.id);
      if(setPiece){if(p.keeperState)p.keeperState=null;continue}
      if(GoalkeeperAI.step(p,ball,players,dir(p.team),simTime,distributeKeeper,userKeeper))holding.add(p.id);
    }
    let ball2=[ball.p[0],ball.p[2]];
    if(ball.owner!==null)stats[players[ball.owner].team].possession+=dt;
    let speedAI={Beginner:3.3,Amateur:4.0,'Semi-Pro':4.7,Pro:5.25,Professional:5.25,'World Class':5.8,Legendary:6.1,Ultimate:6.4}[settings.difficulty]||4.7;
    for(let p of players){
      if(p.sentOff)continue;
      p.cool=Math.max(0,p.cool-dt);p.act=Math.max(0,p.act-dt);GoalkeeperAI.tickDive(p);if(!p.act)p.action='';
      if(p.skillBuffer){
        if(p.skillBuffer.expires<simTime||ball.owner!==p.id)p.skillBuffer=null;
        else if(!p.skillCooldown||p.skillCooldown<=simTime){p.skillMove=p.skillBuffer.move;p.skillBuffer=null;p.skillCooldown=simTime+.48;p.action='skill';p.act=.38;ball.lock=Math.max(ball.lock,.42);PlayStyles.activate(p,'trick',simTime)}
      }
      if(setPiece&&p.id===setPiece.id){p.v=[0,0];p.yaw=setPiece.throwIn?Math.atan2(0,-Math.sign(setPiece.spot[1])):dir(p.team)*Math.PI/2;p.turn=0;continue}
      if(p.slot===0&&p.action==='dive'&&p.keeperDive){p.v=[0,0];continue}
      let oldYaw=p.yaw;
      if(holding.has(p.id)||keeperAI.has(p.id)){
        let delta=GoalkeeperAI.movement(p,players,dir(p.team),ball),l=len(delta),speed=Math.min(holding.has(p.id)?2.5:7.2,l*(holding.has(p.id)?1.5:2.8));
        for(let k=0;k<2;k++)p.v[k]=mix(p.v[k],l?delta[k]/l*speed:0,Math.min(1,dt*5));
        p.yaw+=clamp(angle(p.yaw,Math.atan2(dir(p.team),0)),-dt*4,dt*4);
      }else if(p.id===controlled||(mode==='coop'&&p.id===coopPlayer)){
        let second=mode==='coop'&&p.id===coopPlayer&&p.id!==controlled;
        let v=second?coopInput():inputMove();
        let owned=ball.owner===p.id,moving=len(v)>.1,controlledDribble=owned&&moving&&(second?coopFine:(padFine||keys.has('KeyB'))),strafeDribble=owned&&moving&&(second?coopStrafe:(padStrafe||keys.has('KeyN')));
        p.dribbleMode=strafeDribble?'strafe':controlledDribble?'controlled':'normal';
        let sprint=(second?coopSprint:(keys.has('ShiftLeft')||keys.has('ShiftRight')||padSprint))&&len(v)>.1&&p.stamina>1;
        let s=strafeDribble?4.1:controlledDribble?6.8:sprint?8:5.5,jockey=second?coopFine:(keys.has('KeyC')||padFine||controlledDribble);
        let staminaBonus=PlayStyles.scale(p,'stamina');
        p.stamina=clamp(p.stamina+dt*(controlledDribble?-15.5/staminaBonus:sprint?-13/staminaBonus:7*staminaBonus),0,100);
        if(sprint){
          if(!p.sprintAge)PlayStyles.activate(p,'burst',simTime);
          p.sprintAge=(p.sprintAge||0)+dt;
        }else p.sprintAge=0;
        if(sprint&&p.sprintAge<.55)s*=PlayStyles.scale(p,'burst');
        if(ball.owner===p.id)s*=PlayStyles.scale(p,'carry')*PlayStyles.scale(p,'turn')**.3*(jockey?PlayStyles.scale(p,'shield'):1);
        s*=.82+.18*p.stamina/100;
        s*=.86+.14*(p.roster.ratings.PAC/80);
        let goal=strafeDribble?dir(p.team)*Math.PI/2:len(v)>.05?Math.atan2(v[0],v[1]):p.yaw;
        let turning=angle(p.yaw,goal);
        if(Math.abs(turning)>1.1&&len(p.v)>1&&simTime>(p.nextTurnStyle||0)){
          PlayStyles.activate(p,'turn',simTime);p.nextTurnStyle=simTime+.8;
        }
        let turnRate=(controlledDribble?13:strafeDribble?10:sprint?6.8:9)*PlayStyles.scale(p,'turn')*(jockey?PlayStyles.scale(p,'jockey'):1);
        p.yaw+=clamp(turning,-dt*turnRate,dt*turnRate);
        if(p.tackle){
          let t=p.tackle;v=[Math.sin(t.yaw),Math.cos(t.yaw)];
          p.yaw=t.yaw;
          s=t.kind==='slide'?8*Math.max(.12,1-t.age/.8):4*Math.max(.1,1-t.age/.4);
        }
        let response=controlledDribble?12:strafeDribble?11:sprint?6.5:9;
        for(let k=0;k<2;k++)p.v[k]=mix(p.v[k],v[k]*s,1-Math.exp(-dt*response));
      }else{
        let d=dir(p.team);
        p.stamina=clamp(p.stamina+dt*(len(p.v)>6?-6:6),0,100);
        if(p.slot===0&&ball.owner===null&&dist(p.p,ball2)<3.8&&!p.act){GoalkeeperAI.startDive(p,ball2[1],ball.p[1]>.65,.52,ball2[0]);}
        if(ball.owner===p.id&&p.slot!==0&&p.cool<=0&&!setPiece){
          if(p.p[0]*d>PITCH_DIMENSIONS.halfLength*.62&&Math.abs(p.p[1])<PITCH_DIMENSIONS.penaltyHalfWidth*.64)kick(p,'shot',.65);
          else if(dist(p.p,nearest(1-p.team,p.p).p)<2.5&&Math.random()<dt*.9)kick(p,'pass',.55);
        }
        if(!p.plan||simTime>=p.planAt){
          if(ball.owner!==null&&players[ball.owner].team===p.team&&p.slot>0&&
            matchSquads[p.team].shape[p.slot][0]>0&&(!p.run||p.run.until<=simTime)&&
            simTime>(p.nextRun??(1.5+(p.id%5)*.7))){
            p.run=Tactics.run(p,ball,d,players.filter(q=>q.team!==p.team),simTime,'attack');
            p.nextRun=simTime+5+(p.id%4)*.7;
          }
          p.plan=Tactics.target(p,{players,ball,dir,time:simTime,defending:settings.defending,shape:matchSquads[p.team].shape});
          p.planAt=simTime+.10+(p.id%5)*.012;
        }
        let plan={...p.plan,speed:Math.min(p.plan.speed,speedAI*1.48)*(.86+.14*p.roster.ratings.PAC/80)};
        if(p.slot===0&&ball.owner===null&&dist(p.p,ball2)<12){
          plan.speed*=PlayStyles.scale(p,'keeperRush');
          if(dist(p.p,ball2)<7&&simTime>(p.nextRushStyle||0)){
            PlayStyles.activate(p,'keeperRush',simTime);p.nextRushStyle=simTime+1;
          }
        }
        let motion=Tactics.steer(p,plan,players,dt);
        p.yaw=motion.yaw;p.v=motion.v;
      }
      // Trigger once when a ball carrier reaches sustained sprint speed.
      let rapidRun=ball.owner===p.id&&len(p.v)>6.5&&!p.tackle;
      if(rapidRun&&!p.rapidRun)PlayStyles.activate(p,'rapidSprint',simTime);
      p.rapidRun=rapidRun;
      p.turn=angle(oldYaw,p.yaw)/dt;
      for(let k=0;k<2;k++)p.p[k]+=p.v[k]*dt;
      if(setPiece){
        let d=dir(setPiece.team),keeper=p.team!==setPiece.team&&p.slot===0;
        if(setPiece.penalty&&!keeper)p.p[0]=d*Math.min(p.p[0]*d,setPiece.spot[0]*d-9.5);
        else if(!setPiece.penalty&&p.team!==setPiece.team){
          let delta=sub(p.p,setPiece.spot),l=len(delta);
          if(l<PITCH_DIMENSIONS.centerRadius){let n=l>0.01?norm(delta):[-d,0];p.p=[setPiece.spot[0]+n[0]*PITCH_DIMENSIONS.centerRadius,setPiece.spot[1]+n[1]*PITCH_DIMENSIONS.centerRadius]}
        }
      }
      for(let k=0;k<2;k++){
        let limit=k===0?PITCH_DIMENSIONS.halfLength-1:PITCH_DIMENSIONS.halfWidth-1;
        if(Math.abs(p.p[k])>limit){p.p[k]=clamp(p.p[k],-limit,limit);if(p.v[k]*p.p[k]>0)p.v[k]=0}
      }
      p.phase+=len(p.v)*dt*2.5;
    }
    for(let p of players)if(!p.sentOff&&p.tackle)resolveTackle(p,dt);
    // Separate bodies while keeping all twenty-two integrated every step.
    for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){
      let a=players[i],b=players[j];if(a.sentOff||b.sentOff)continue;
      let d=sub(b.p,a.p),l=len(d);
      if(GoalkeeperAI.protected(a)||GoalkeeperAI.protected(b))continue;
      if(l<.7&&a.team!==b.team&&!a.tackle&&!b.tackle&&!setPiece){
        let faster=len(a.v)>len(b.v)?a:b,other=faster===a?b:a,key=i+':'+j;
        if(len(faster.v)>6.5&&simTime>(contactTimes.get(key)||0)){
          contactTimes.set(key,simTime+2);
          let decision=MatchOfficials.assess(faster,other,ball,'body',false);
          if(decision.foul)foul(faster,other,decision);
        }
      }
      if(l<.62&&l>.001){let f=(.62-l)*.5/l;for(let k=0;k<2;k++){a.p[k]-=d[k]*f;b.p[k]+=d[k]*f}}
    }
    for(let p of players){p.p[0]=clamp(p.p[0],-PITCH_DIMENSIONS.halfLength+1,PITCH_DIMENSIONS.halfLength-1);p.p[1]=clamp(p.p[1],-PITCH_DIMENSIONS.halfWidth+1,PITCH_DIMENSIONS.halfWidth-1)}
    if(setPiece){
      let p=players[setPiece.id],d=dir(setPiece.team);
      p.p=setPiece.throwIn?[setPiece.spot[0],setPiece.spot[1]-Math.sign(setPiece.spot[1])*.4]:
        [setPiece.spot[0]-d*.65,setPiece.spot[1]];p.v=[0,0];
    }
    ball.lock=Math.max(0,ball.lock-dt);
    if(ball.owner!==null){
      let p=players[ball.owner],fx=Math.sin(p.yaw),fz=Math.cos(p.yaw);ball.lastTeam=p.team;
      let follow=ball.owner===controlled||ball.owner===coopPlayer?players[ball.owner]?.dribbleMode:null;
      let distance=follow==='strafe'?.38:follow==='controlled'?.47:.65,tx=p.p[0]+fx*distance,tz=p.p[1]+fz*distance;
      ball.p[0]=mix(ball.p[0],tx,Math.min(1,dt*(follow?24:18)));ball.p[2]=mix(ball.p[2],tz,Math.min(1,dt*(follow?24:18)));
      ball.p[1]=setPiece?.throwIn?1.55:holding.has(p.id)?1.22:BallVisual.radius+Math.abs(Math.sin(p.phase))*.025;
      ball.v=[p.v[0],0,p.v[1]];
      if(ball.lock<=0)for(let q of players){
        let manualJockey=q.id===controlled&&(keys.has('KeyC')||padFine);
        let balanced=settings.defending==='Balanced'&&q.id!==controlled&&dist(q.p,p.p)<.65;
        if(!q.sentOff&&!setPiece&&!GoalkeeperAI.protected(p)&&q.team!==p.team&&dist(q.p,p.p)<.9/PlayStyles.scale(p,'shield')&&q.cool<=0&&(manualJockey||balanced||q.slot===0)){
          ball.owner=q.id;ball.lock=.5;p.cool=.45;break;
        }
      }
    }else{
      if(ball.assist&&simTime<ball.assist.until&&!players[ball.assist.id].sentOff){
        let q=players[ball.assist.id],dx=q.p[0]+q.v[0]*.10-ball.p[0],dz=q.p[1]+q.v[1]*.10-ball.p[2];
        let speed=Math.hypot(ball.v[0],ball.v[2]),l=Math.hypot(dx,dz);
        if(speed>1&&l>.8){
          let limit=dt*(ball.assistTurn||1.2);
          let turn=clamp(angle(Math.atan2(ball.v[0],ball.v[2]),Math.atan2(dx,dz)),-limit,limit);
          let a=Math.atan2(ball.v[0],ball.v[2])+turn;ball.v[0]=Math.sin(a)*speed;ball.v[2]=Math.cos(a)*speed;
        }
      }else ball.assist=null;
      if(ball.curve){
        let speed=Math.hypot(ball.v[0],ball.v[2])||1,vx=ball.v[0],vz=ball.v[2];
        ball.v[0]+=-vz/speed*ball.curve*dt;ball.v[2]+=vx/speed*ball.curve*dt;
        ball.curve*=Math.exp(-.65*dt);
      }
      ball.v[1]-=9.81*dt;for(let k=0;k<3;k++)ball.p[k]+=ball.v[k]*dt;
      if(ball.p[1]<BallVisual.radius){ball.p[1]=BallVisual.radius;if(ball.v[1]<-1)ball.v[1]*=-.53;else ball.v[1]=0;
        let speed=Math.hypot(ball.v[0],ball.v[2]),factor=Math.max(0,1-(rollingDecel/(speed||1)+(ball.rollDrag??rollingDrag))*dt);
        ball.v[0]*=factor;ball.v[2]*=factor}
      else {ball.v[0]*=1-.025*dt;ball.v[2]*=1-.025*dt}
      if(ball.lock<=0&&ball.p[1]<1.45){
        let q=players.filter(p=>!p.sentOff&&dist(p.p,[ball.p[0],ball.p[2]])<(p.slot===0?
          1.25*PlayStyles.scale(p,'keeperReach')*PlayStyles.scale(p,ball.p[1]>.65?'keeperCatch':'keeperSave'):
          .82*PlayStyles.scale(p,'intercept')*(Math.hypot(...ball.v)>12?PlayStyles.scale(p,'block'):1)))
          .sort((a,b)=>dist(a.p,[ball.p[0],ball.p[2]])-dist(b.p,[ball.p[0],ball.p[2]]))[0];
        if(q){
          let speed=Math.hypot(...ball.v),handling=q.roster.ratings.GK?.handling||q.roster.ratings.HAN||75;
          let towardGoal=q.slot===0&&ball.v[0]*dir(q.team)<-.5,depth=q.slot===0?Math.abs(ball.p[0]+dir(q.team)*PITCH_DIMENSIONS.halfLength):0;
          let saveChance=q.slot===0?GoalkeeperAI.saveChance(q,speed,depth):0;
          if(q.slot===0&&towardGoal&&speed>10&&Math.random()>saveChance){q.keeperProtection=.16;}
          else if(q.slot===0&&towardGoal&&speed>12){
            GoalkeeperAI.startDive(q,ball.p[2],ball.p[1]>1.25,.62,ball.p[0]);q.keeperProtection=.28;PlayStyles.activate(q,'keeperParry',simTime);
            let side=Math.sign(ball.p[2]-q.p[1])||1;
            ball.v=[dir(q.team)*Math.max(5.5,speed*(.34+handling/500)),1.8,side*(5.5+Math.random()*2)];
            ball.lock=.2;ball.assist=null;ball.curve=0;ball.lastTeam=q.team;
          }else{
            if(callOffside(q))return;
            ball.owner=q.id;ball.lock=.4*PlayStyles.scale(q,'receive');ball.assist=null;ball.lastTeam=q.team;
            if(q.slot===0){
              GoalkeeperAI.startDive(q,ball.p[2],ball.p[1]>.65,.65,ball.p[0]);PlayStyles.activate(q,'keeperReach',simTime);
              PlayStyles.activate(q,ball.p[1]>.65?'keeperCatch':'keeperSave',simTime);
            }else{
              PlayStyles.activate(q,'receive',simTime);
              if(speed>12)PlayStyles.activate(q,'block',simTime);
            }
          }
        }
      }
    }
    ball.spin+=Math.hypot(ball.v[0],ball.v[2])*dt/BallVisual.radius*(1+Math.abs(ball.curve||0)*.3);
    let P=PITCH_DIMENSIONS;
    if(Math.abs(ball.p[0])>P.halfLength||Math.abs(ball.p[2])>P.halfWidth){
      if(Math.abs(ball.p[0])>P.halfLength&&Math.abs(ball.p[2])<P.goalHalfWidth&&ball.p[1]<P.goalHeight){
        let t=ball.p[0]*dir(0)>0?0:1;score[t]++;advantage=null;setPiece=null;clearCharge();coopCharge=null;modDown=false;announce(ROSTERS[teams[t]].name+' · GOAL');
        players.filter(p=>p.team===t&&p.slot!==0).forEach(p=>{p.action='celebrate';p.act=1.5});
        ball.p[0]=Math.sign(ball.p[0])*(P.halfLength+.8);netImpact=[...ball.p];goalTime=simTime;ball.v=[0,0,0];ball.owner=null;
        nextKick=1-t;goalPause=GOAL_PAUSE;
      }else if(Math.abs(ball.p[2])>P.halfWidth){
        let lastTeam=ball.lastTeam??0,team=1-lastTeam,spot=[clamp(ball.p[0],-P.halfLength+1,P.halfLength-1),Math.sign(ball.p[2])*(P.halfWidth-.3)],q=nearest(team,spot);
        if(q){
          ball={p:[spot[0],1.55,spot[1]],v:[0,0,0],spin:0,owner:q.id,lock:1.5,lastTeam:team};
          setPiece={team,id:q.id,penalty:false,throwIn:true,kind:'throw-in',timer:1.5,spot};restart=.5;clearCharge();coopCharge=null;modDown=false;
          if(mode==='coop'&&team===coopSide&&q.id!==controlled)coopPlayer=q.id;else if(team===0)controlled=q.id;announce('THROW-IN');refCall('free','THROW-IN');
        }
      }else{
        let lastTeam=ball.lastTeam??0,atAttackingEnd=ball.p[0]*dir(lastTeam)>0,team=1-lastTeam;
        let x=clamp(ball.p[0],-P.halfLength+2,P.halfLength-2),z=atAttackingEnd?0:Math.sign(ball.p[2]||1)*(P.halfWidth-P.goalAreaHalfWidth*.7),kind=atAttackingEnd?'goal-kick':'corner';
        placeSetPiece(team,[x,z],true,{kind});
      }
    }
    if(ball.owner!==null&&players[ball.owner].team===0&&ball.owner!==controlled&&(mode!=='coop'||ball.owner!==coopPlayer)&&dist(players[controlled].p,ball2)>15){
      controlled=ball.owner;
    }
    MatchOfficials.step(referee,ball,players,dt);
  }
  function renderPlayer(p,kit=null,selected=controlled,time=simTime){
    jointDelta+=PlayerModels.render(p,kit||kitFor(p.team),selected,time);
  }
  function renderBall(b=ball){
    BallVisual.render(b);
  }
  function updateHud(){
    if(!active&&!paused)return;
    hud.classList.toggle('shootout-hud',!!shootout);
    $('shootout-toggle').hidden=!shootout;
    if(shootout){
      const s=shootout,teamLabel=t=>ROSTERS[teams[t]].displayId||ROSTERS[teams[t]].id;
      const pips=t=>Array.from({length:Math.max(5,s.attempts[t])},(_,i)=>{let r=s.results[t][i];return '<i class="'+(r==='GOAL'?'goal':r==='SAVE'?'saved':r==='MISS'?'miss':'pending')+'" aria-label="'+(r==='SAVE'?'Saved':r||'Pending')+'">'+(r==='GOAL'?'✓':r==='SAVE'?'×':r==='MISS'?'–':'·')+'</i>'}).join('');
      const isTaker=s.team===0&&s.phase==='aim';
      const keeperPhase=s.team===1&&(s.phase==='keeper'||s.phase==='aiRunup'),hint=isTaker?(s.coopTaker?'P2 · NUMPAD 4/6 AIM · 8/5 HEIGHT<br>HOLD NUMPAD 2 · RELEASE TO SHOOT':'LEFT STICK / WASD · AIM<br>HOLD A / B / SPACE / L · RELEASE TO SHOOT')+'<br>R3 / O · TOGGLE':'LEFT STICK / A-D · MOVE KEEPER<br>RIGHT STICK / J-L / A-B-X-Y · DIVE<br>R3 / O · TOGGLE';
      const cue=keeperPhase&&s.overlay?'<div class="shootout-timing">KEEPER READY · '+Math.max(0,(s.phase==='keeper'?s.reaction-s.age:1.25-s.age)).toFixed(1)+'s</div>':'';
      $('hud-content').innerHTML='<div class="shootout-scorebug"><div class="shootout-label">PENALTY SHOOTOUT'+(s.attempts[0]>=5&&s.attempts[1]>=5&&s.goals[0]===s.goals[1]?' · SUDDEN DEATH':'')+'</div><div class="shootout-score"><span>'+teamLabel(0)+'</span><b>'+s.goals[0]+' : '+s.goals[1]+'</b><span>'+teamLabel(1)+'</span></div><div class="shootout-pips"><span><b>'+teamLabel(0)+'</b>'+pips(0)+'</span><span><b>'+teamLabel(1)+'</b>'+pips(1)+'</span></div></div>'+(!s.overlay?'':'<div class="shootout-hint">'+hint+'<div class="shootout-meter"><i style="width:'+(isTaker?s.charge*100:Math.min(100,s.reaction/1.05*100))+'%"></i></div></div>')+cue+(noticeTime>0?'<div class="shootout-call">'+notice+'</div>':'');
      return;
    }
    PlayerHud.render(players[controlled],charging?charge:0,state==='match'&&!isReplaying(),simTime);
    let m=Math.floor(matchTime||0),seconds=Math.floor(((matchTime||0)-m)*60);
    $('hud-content').innerHTML='<div class="clock">'+(isReplaying()?'GOAL REPLAY':'SQUAD BATTLES · '+(half===1?'1ST':'2ND')+' HALF')+'</div><div class="score"><span>'+(ROSTERS[teams[0]].displayId||ROSTERS[teams[0]].id)+'</span><b>'+score[0]+' : '+score[1]+'</b><span>'+(ROSTERS[teams[1]].displayId||ROSTERS[teams[1]].id)+'</span></div><div class="clock">'+String(m).padStart(2,'0')+':'+String(seconds).padStart(2,'0')+'</div>'+
      (charging?'<div class="notice">'+(chargePowerShot?'POWER SHOT':chargeType.toUpperCase())+' · '+Math.round(charge*100)+'%</div><div class="power"><i style="width:'+charge*100+'%"></i></div>':'')+
      (noticeTime>0&&!isReplaying()?'<div class="notice">'+notice+'</div>':'');
  }
  function detailAvailable(){return ['teams','setup','inspector','pause','subs','match'].includes(state)}
  function menuItems(){return [...menu.querySelectorAll('button,select')].filter(el=>!el.disabled)}
  function detailPlayer(){
    let cmd=menuItems()[focus]?.dataset?.cmd;
    if(state==='match'||state==='pause')return players[controlled];
    if(state==='inspector'){
      let i=cmd?.startsWith('inspect')?+cmd.slice(7):squadSelected;
      return SquadManager.get(teams[squadSide])[i];
    }
    if(state==='subs'){
      let i=cmd?.startsWith('subpick')?+cmd.slice(7):subSelected;
      return i<11?players[subSide*11+i]:matchSquads[subSide].bench[i-11]?.player;
    }
    if(state==='teams'||state==='setup'){
      let side=cmd==='squad1'||cmd==='changeAway'?1:0;
      return SquadManager.get(teams[side])[0];
    }
    return null;
  }
  function closeDetails(){
    detailsOpen=false;detailsKey=null;$('details-overlay').hidden=true;
  }
  function openShowcase(p=detailPlayer()){
    if(!p)return;
    let side=state==='match'||state==='pause'?(p.team??0):state==='inspector'?squadSide:state==='subs'?subSide:
      state==='teams'||state==='setup'?(menuItems()[focus]?.dataset?.cmd==='squad1'?1:0):0;
    let player=p.roster||p;
    if(!ROSTERS[teams[side]].players.includes(player)&&ROSTERS[teams[1-side]].players.includes(player))side=1-side;
    let team=ROSTERS[teams[side]];
    if(!team.players.includes(player)){console.warn('Inspector player/team mismatch',player.id,team.id);return}
    PlayerShowcase.open(player,kitFor(side));
  }
  function refreshDetails(){
    if(!detailsOpen)return;
    let p=detailPlayer();if(!p){closeDetails();return}
    let live=state==='match'||state==='pause'||state==='subs';
    if(detailsKey!==p){
      detailsKey=p;$('details-card').innerHTML=PlayerDetails.render(p,live,state!=='match');
      PlayerDetails.bindEditor($('details-card'),p.roster||p);
    }
    if(live&&p.stamina!==undefined)$('details-stamina').textContent=Math.round(p.stamina)+'%';
  }
  function toggleDetails(){
    if(detailsOpen){closeDetails();return}
    if(!detailAvailable()||!detailPlayer())return;
    detailsOpen=true;detailsKey=null;$('details-overlay').hidden=false;
    $('details-overlay').classList.toggle('live',state==='match');refreshDetails();
  }
  $('details-chip').addEventListener('click',toggleDetails);
  $('details-overlay').addEventListener('click',e=>{
    if(e.target.closest('[data-details-close]'))closeDetails();
    else if(e.target.closest('[data-open-showcase]'))openShowcase();
  });
  function subView(){
    let snap=matchSquads[subSide],used=subUsed[subSide],esc=PlayerDetails.esc;
    let row=(entry,i,p,disabled=false)=>'<button data-cmd="subpick'+i+'" class="'+(i===subSelected?'selected':'')+'" '+(disabled?'disabled':'')+'>'+
      '<b>'+entry.number+'</b><span>'+esc(entry.name)+'<small> '+esc(entry.position)+(p?.sentOff?' · SENT OFF':'')+'</small></span><b>'+entry.player.overall+'</b>'+
      (p?'<span class="sub-stamina"><i style="width:'+Math.round(p.stamina??100)+'%"></i></span>':'')+'</button>';
    let xi=snap.xi.map((e,i)=>row(e,i,players[subSide*11+i])).join('');
    let bench=snap.bench.map((e,i)=>row(e,i+11,null,!MatchSubstitutions.available(snap,used,i))).join('');
    let canMark=subSelected<11&&!players[subSide*11+subSelected].sentOff&&subCounts[subSide]<5;
    let canConfirm=subFrom!==null&&subSelected>=11&&MatchSubstitutions.available(snap,used,subSelected-11)&&
      (players[subSide*11+subFrom].slot===0)===(snap.bench[subSelected-11].position==='GK');
    return '<section class="panel wide"><div class="eyebrow">PAUSE · TEAM MANAGEMENT</div><div class="row between"><h2>Substitutions</h2><b>Subs: '+subCounts[subSide]+'/5</b></div>'+
      '<div class="row" style="margin-top:10px">'+btn('Home','subside0')+btn('Away','subside1')+'<span>'+esc(ROSTERS[teams[subSide]].name)+'</span></div>'+
      '<div class="sub-grid"><div class="sub-col"><h3>On pitch</h3>'+xi+'</div><div class="sub-col"><h3>Bench</h3>'+bench+'</div></div>'+
      '<div class="row between">'+back()+'<span class="hint">'+(subFrom!==null?'Choose an available substitute':'Select an on-pitch player')+'</span>'+
      (subFrom===null?'<button data-cmd="submark" '+(canMark?'':'disabled')+'>Mark for substitution</button>':
        '<button class="primary" data-cmd="subconfirm" '+(canConfirm?'':'disabled')+'>Confirm substitution</button>'+btn('Cancel','subcancel'))+'</div></section>';
  }
  function applySub(){
    if(subFrom===null||subSelected<11)return false;
    let index=subSide*11+subFrom,old=players[index],benchIndex=subSelected-11;
    let next=MatchSubstitutions.swap(matchSquads[subSide],subUsed[subSide],subCounts[subSide],subFrom,benchIndex,old);
    if(!next)return false;
    let entry=next.xi[subFrom];matchSquads[subSide]=next;subCounts[subSide]++;
    players[index]={...old,playerId:entry.playerId,position:entry.position,roster:entry.player,appearance:entry.appearance,
      stamina:100,action:'',act:0,cool:0,tackle:null,run:null,plan:null,joints:[],yellows:0,sentOff:false,
      keeperState:null,keeperProtection:0,stylePulseUntil:0,sprintAge:0};
    if(controlled===index){clearCharge();pendingShot=null}
    if(coopCharge?.id===index)coopCharge=null;
    replayFrames=[];replayTick=0;subSelected=subFrom;subFrom=null;return true;
  }
  function renderFrame(ms){
    let dt=last?clamp((ms-last)/1000,0,.1):0;last=ms;pollCoop(dt);if(!UltimateTeamUI.pollPad(dt))pollPad(dt);if(utPreview&&!PlayerShowcase.active){utPreview=false;UltimateTeamUI.restore()}
    acc+=dt;let step=1/60,steps=0;
    // Bound catch-up work after a slow frame or a suspended browser tab.
    while(acc>=step&&steps<6){acc-=step;steps++;simulate(step)}
    if(acc>=step)acc%=step;
    if(!paused)noticeTime=Math.max(0,noticeTime-dt);
    if(PlayerShowcase.active){PlayerShowcase.render(dt,settings.time==='Night');return}
    let replay=replayView(),shownBall=replay?.ball||ball,shownPlayers=replay?.players||players;
    let shownControlled=replay?.controlled??controlled;
    let focusP=active?[mix(shownBall.p[0],shownPlayers[shownControlled].p[0],.16),mix(shownBall.p[2],shownPlayers[shownControlled].p[1],.16)]:[0,0];
    let kits=state==='teams'||state==='picker'||state==='inspector';
    let zoom=(pendingShot||charging&&chargePowerShot)?1:0;
    let box=active?clamp((Math.abs(focusP[0])-PITCH_DIMENSIONS.halfLength*.54)/(PITCH_DIMENSIONS.halfLength*.34),0,1):0;
    let wide=settings.camera==='Wide';
    // Keep the sideline on one side of the pitch. Smooth goal-area framing
    // continuously through midfield and lead the ball using its velocity.
    let end=clamp((Math.abs(focusP[0])-PITCH_DIMENSIONS.halfLength*.46)/(PITCH_DIMENSIONS.halfLength*.42),0,1);
    end=end*end*(3-2*end);
    let velocity=shownBall?.v||[0,0,0];
    let lead=clamp(velocity[0]*.16,-3.5,3.5);
    let eye=kits?[0,2.7,8]:active?[
      clamp(focusP[0]+1.5*(1-end)-Math.sign(focusP[0])*end*9,-PITCH_DIMENSIONS.halfLength-4,PITCH_DIMENSIONS.halfLength+4),
      (wide?28:19)+end*1.8-zoom*.5, focusP[1]+(wide?54:37)-zoom*.5
    ]:[23*Math.cos(simTime*.07),13,31];
    let at=kits?[-2.6,1,0]:active?[
      clamp(focusP[0]+lead,-PITCH_DIMENSIONS.halfLength,PITCH_DIMENSIONS.halfLength),1.05,focusP[1]+clamp((velocity[2]||0)*.07,-1,1)
    ]:[0,1,0];
    if(shootout){
      const shooter=players[shootout.shooter],d=dir(shootout.team),sx=shooter?.p?.[0]??d*(PITCH_DIMENSIONS.penaltySpot-1);
      eye=[sx-d*7,3.6,0];at=[d*PITCH_DIMENSIONS.halfLength,1.45,0];
      if(shootoutCameraKey!==shootout.cameraKey){camEye=[...eye];camAt=[...at];shootoutCameraKey=shootout.cameraKey}
    }
    if(replay){
      let side=Math.sign(netImpact[0])||1;
      let gap=Math.abs(netImpact[0]-shownBall.p[0]);
      let center=mix(shownBall.p[0],side*PITCH_DIMENSIONS.halfLength,.52);
      eye=[clamp(center-side*(14+gap*.2),-PITCH_DIMENSIONS.halfLength+8,PITCH_DIMENSIONS.halfLength-8),(wide?29:20)+gap*.2,Math.min(57,40+gap*.12)];
      at=[center,.9,mix(shownBall.p[2],netImpact[2],.45)];
    }
    let t=1-Math.exp(-dt*(shootout?6:3.0)),lookT=1-Math.exp(-dt*(shootout?7.5:4.4));
    camEye=camEye.map((v,i)=>mix(v,eye[i],t));camAt=camAt.map((v,i)=>mix(v,at[i],lookT));
    camFov=mix(camFov,shootout?.74:replay?.82:kits?.78:active?(wide?.98:.86)-box*.018-zoom*.02:.83,t);
    let sinceGoal=simTime-goalTime,goalWave=sinceGoal<0?0:Math.max(0,1-sinceGoal/5);
    let impact=replay?clamp((replay.progress-.95)/.05,0,1):sinceGoal<0?0:Math.exp(-sinceGoal*1.8);
    if(replay)goalWave=impact;
    frame(camEye,camAt,settings.time==='Night',{
      fov:camFov,time:simTime,energy:box,goal:goalWave,
      home:kitFor(0).color,away:kitFor(1).color,netPoint:netImpact,netForce:impact
    });jointDelta=0;
    if(kits){
      for(let side=0;side<2;side++){
        let index=state==='picker'&&pickerSide===side&&previewIndex!==null?previewIndex:teams[side];
        let r=SquadManager.get(index)[1];
        let other=state==='picker'&&pickerSide===1-side&&previewIndex!==null?previewIndex:teams[1-side];
        renderPlayer({id:-1-side,team:side,slot:1,roster:r,appearance:r.appearance,p:[side?1:-1,0],v:[0,0],yaw:0,phase:0,turn:0,joints:[],action:'',act:0},kitFor(side,index,other));
      }
    }else{
      if(!shootout)for(let sign of [-1,1])shadow(model([sign*(PITCH_DIMENSIONS.halfLength-.45),.02,0],[0,0,0],[1.8,.008,PITCH_DIMENSIONS.goalHalfWidth*1.3]));
      for(let p of shownPlayers)if(!p.sentOff&&(!shootout||p.id===shootout.shooter||p.id===shootout.keeper)){let selected=p.id===shownControlled||(!replay&&mode==='coop'&&p.id===coopPlayer)?p.id:-1;shadow(model([p.p[0],.025,p.p[1]],[0,p.yaw,0],[.36,.01,.72]));renderPlayer(p,null,selected,replay?.time??simTime)}
      if(!shootout)renderPlayer(replay?.referee||referee,{color:'#c9f13b',trim:'#202a28',short:'#202a28'},shownControlled,replay?.time??simTime);
      for(let g of turf)draw('box',model(g.p,[g.life*7,g.life*9,0],[.025,.04,.02]),'#659449');
      if(shownBall)renderBall(shownBall);
      const timingActive=ball&&((charging&&chargeType==='shot')||(coopCharge?.type==='shot')||(shootout&&(shootout.phase==='aim'||shootout.phase==='aiRunup')));
      if(timingActive){
        let timingLevel=shootout?shootout.timingProgress:coopCharge?.type==='shot'?coopCharge.power:charge;
        let accuracy=shotTimingAccuracy(timingLevel),r=.24+(1-accuracy)*.92+Math.sin(simTime*7)*.012,base=[ball.p[0],.065,ball.p[2]],angle=timingLevel*Math.PI*2-Math.PI/2;
        draw('ring',model(base,[0,0,0],[1.12,1,1.12]),'#34423e');
        draw('ring',model(base,[0,0,0],[r,1,r]),shotTimingColor(timingLevel));
        draw('ball',model([base[0]+Math.cos(angle)*1.12,.105,base[2]+Math.sin(angle)*1.12],[0,0,0],[.09,.065,.09]),'#f8fff0');
      }
      if(shootout&&shootout.team===0&&(shootout.phase==='aim'||shootout.phase==='aiRunup'))draw('ring',model([dir(0)*(PITCH_DIMENSIONS.halfLength-.2),shootout.aimY,shootout.aimX],[Math.PI/2,0,0],[.32,1,.32]),'#f2d486');
      if(shootout&&shootout.team===0&&(shootout.phase==='aim'||shootout.phase==='aiRunup'))draw('ring',model([dir(0)*(PITCH_DIMENSIONS.halfLength-1.2),.055,shootout.aimX],[0,0,0],[.42,1,.42]),'#f2d486');
    }
    globalThis.ModelBridge?.flush();
    PlayStylePopups.update(shownPlayers,replay?.time??simTime, state==='match'&&!replay&&!shootout);
    let tag=$('player-tag'),tagPlayer=shownPlayers[shownControlled];
    let tagPoint=state==='match'&&!shootout&&tagPlayer&&!tagPlayer.sentOff?
      Engine.project([tagPlayer.p[0],2.42*(tagPlayer.roster.heightCm||183)/183,tagPlayer.p[1]]):null;
    tag.hidden=!tagPoint?.visible;
    if(tagPoint?.visible){
      tag.style.left=tagPoint.x+'px';tag.style.top=tagPoint.y+'px';
      tag.textContent=(simTime<switchFlashUntil?'SWITCHED · ':'')+(mode==='coop'?'P1 · ':'')+tagPlayer.roster.number+'  '+(tagPlayer.roster.shirtName||tagPlayer.roster.name.split(' ').at(-1)).toUpperCase();
      tag.dataset.playerId=tagPlayer.playerId;
    }
    let tag2=$('coop-player-tag'),p2=mode==='coop'&&state==='match'&&!replay?shownPlayers[coopPlayer]:null;
    let point2=p2&&!p2.sentOff?Engine.project(globalThis.ModelBridge?.headAnchor(p2.id)||[p2.p[0],2.42*(p2.roster.heightCm||183)/183,p2.p[1]]):null;
    tag2.hidden=!point2?.visible;
    if(point2?.visible){tag2.style.left=point2.x+'px';tag2.style.top=point2.y+'px';tag2.textContent=(simTime<switchFlashUntil?'SWITCHED · ':'')+'P2 · '+p2.roster.number+' '+(p2.roster.shirtName||p2.roster.name.split(' ').at(-1)).toUpperCase()}
    if(telemetry&&ball&&players.length){
      let p=players[controlled];tele.textContent='SIM  60 Hz · '+players.length+' bodies\nBALL  '+Math.hypot(...ball.v).toFixed(2)+' m/s\nPLAYER  '+p.roster.number+' '+p.roster.name+'\nID  '+p.playerId+'\nXYZ  '+p.p[0].toFixed(2)+' / 0 / '+p.p[1].toFixed(2)+'\nJOINT Δ  '+jointDelta.toFixed(3);
    }
    if(active||paused)updateHud();
    refreshDetails();
    let controllerBadge=$('controller-status');if(controllerBadge)controllerBadge.textContent=controllerStatus();

  }
  let lastFrameError=0;
  function loop(ms){
    try{renderFrame(ms)}
    catch(e){
      acc=0;
      if(ms-lastFrameError>5000||!lastFrameError){console.warn('Match frame recovered',e);lastFrameError=ms||1}
    }finally{requestAnimationFrame(loop)}
  }
  const btn=(label,cmd,primary=false)=>'<button '+(primary?'class="primary" ':'')+'data-cmd="'+cmd+'">'+label+'</button>';
  const back=()=>btn('← Back','back');
  const title=(k,t)=>'<div class="eyebrow">'+k+'</div><h2>'+t+'</h2>';
  function teamCard(t,side){
    let r=ROSTERS[t];
    return '<section class="team" style="--team:'+r.color+'"><div class="eyebrow">'+side+'</div><div class="crest" style="border-color:'+r.trim+'">'+r.id+'</div><h3>'+r.name+'</h3><p>'+r.league+' · '+r.formation+'</p><div class="ratings">'+SquadManager.ratings(t).map((n,i)=>'<div><b>'+n+'</b>'+['ATT','MID','DEF','OVR'][i]+'</div>').join('')+'</div><div class="stack">'+btn('Change team ↻','change'+side)+btn('View roster','squad'+(side==='Home'?0:1))+'</div></section>';
  }
  function select(name,values,value){
    return '<label>'+name+'<select data-setting="'+name+'">'+values.map(v=>'<option '+(String(v)===String(value)?'selected':'')+'>'+v+'</option>').join('')+'</select></label>';
  }
  function refreshKitLabels(){
    let labels=$('kitlabels'),kitView=state==='teams'||state==='picker';labels.hidden=!kitView;
    if(kitView)labels.innerHTML=[0,1].map(side=>{
      let i=state==='picker'&&pickerSide===side&&previewIndex!==null?previewIndex:teams[side];
      return '<span><small>'+(side?'AWAY':'HOME')+' KIT</small>'+ROSTERS[i].id+'</span>';
    }).join('');
  }
  function show(s){
    if(s!=='match'){clearCharge();coopCharge=null;modDown=false;modUsed=false;if(shootout)shootout.chargeHeld=false}
    if(detailsOpen)closeDetails();
    state=s;focus=0;
    $('details-chip').hidden=!detailAvailable();
    let html='';
    if(s==='home')html='<section class="panel home"><div class="eyebrow">EA SPORTS · FC 27</div><h1>It’s Your<br>Game.</h1><p>Choose how you want to play.</p><div class="mode-options">'+
      '<button class="primary ut-entry" data-cmd="utopen"><span class="ut-entry-icon">'+(globalThis.UltimateTeamIconRenderer?.svg?.()||'◈')+'</span><span><strong>Ultimate Team</strong><small>Build your club</small></span></button>'+
      '<button class="primary ut-entry" data-cmd="kickoff"><span class="ut-entry-icon kickoff-icon"><svg viewBox="0 0 64 64" aria-hidden="true"><rect x="7" y="8" width="50" height="48" rx="5"/><path d="M32 9v46M8 32h9m39 0h-9M17 21a11 11 0 0 0 0 22m30-22a11 11 0 0 1 0 22"/><circle cx="32" cy="32" r="5"/><path d="m32 27 4 3-1 5h-6l-1-5z"/></svg></span><span><strong>Kickoff</strong><small>Classic match</small></span></button>'+ 
      '<button class="primary ut-entry" data-cmd="coop"><span class="ut-entry-icon coop-icon"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M12 23h15l5 5 5-5h15a6 6 0 0 1 6 6v14a5 5 0 0 1-8 4l-7-7H21l-7 7a5 5 0 0 1-8-4V29a6 6 0 0 1 6-6Z"/><path d="M17 30v10m-5-5h10m20-4h.1M49 37h.1"/><circle cx="42" cy="32" r="2"/><circle cx="49" cy="38" r="2"/></svg></span><span><strong>Co-op</strong><small>Play with a friend</small></span></button></div><div class="home-tools">'+btn('Controls','controls')+btn('Settings','settings')+'</div></section>';
    if(s==='kickoffmode')html='<section class="panel modal kickoff-mode">'+title('KICKOFF','Choose match type')+'<p>Pick a full match or go straight to the spot. Penalty Shootout uses five kicks per side, then sudden death if needed.</p><div class="mode-options">'+btn('<strong>Regular Match</strong><small>90-minute match flow</small>','regularmode',true)+btn('<strong>Penalty Shootout</strong><small>Five kicks · sudden death</small>','shootoutmode')+'</div>'+back()+'</section>';
    if(s==='coopsetup')html='<section class="panel modal coop-panel">'+title('LOCAL MULTIPLAYER','Co-op setup')+
      '<p>Choose how Player 2 joins. In co-op shootouts, both players share the same side and alternate penalty takers.</p>'+
      '<div id="coop-status" class="coop-status" role="status">'+coopStatus()+'</div><div class="stack">'+
      btn(coopSide===0?'P2 side · Same team':'P2 side · Opponent','coopside')+
      btn(coopPad==='first'?'P2 controller · First connected':'P2 controller · Second connected','cooppad')+
      btn(coopGameType==='shootout'?'Penalty Shootout · On':'Penalty Shootout · Off','coopgametype')+
      btn('Continue to team selection','coopteams',true)+back()+'</div>'+
      '<div class="hint">P2 KEYBOARD · NUMPAD 8/4/5/6 MOVE · 1 PASS · 2 SHOT · 3 THROUGH · 0 LOB · + SPRINT'+(coopGameType==='shootout'?' · SHOOTOUT: 4/6 AIM · 8/5 HEIGHT · HOLD 2':'')+'</div></section>';
    if(s==='teams'){ 
      html='<section class="panel wide">'+title(mode==='coop'?'CO-OP / 01':'KICKOFF / 01','Team selection')+
        '<div class="tabs">'+leagues.map((l,i)=>'<button class="'+(league===l?'primary':'')+'" data-cmd="league'+i+'">'+l+'</button>').join('')+'</div>'+
        '<div class="cards">'+teamCard(teams[0],'Home')+teamCard(teams[1],'Away')+'</div>'+
        '<div class="row between"><div class="row">'+back()+btn('Random matchup','random')+btn('Swap sides','swap')+'</div>'+btn('Match setup →','setup',true)+'</div><div class="hint">LB / RB · LEAGUE TABS &nbsp; A / CROSS · CONFIRM &nbsp; B / CIRCLE · BACK</div></section>';
    }
    if(s==='picker'){
      let list=ROSTERS.map((r,i)=>({r,i})).filter(({r})=>!r.utVirtual&&(league==='All clubs'?r.league!=='International':r.league===league));
      html='<section class="panel wide">'+title('CLUB SELECT',pickerSide===0?'Choose home club':'Choose away club')+
        '<div class="tabs">'+leagues.map((l,i)=>'<button class="'+(league===l?'primary':'')+'" data-cmd="league'+i+'">'+l+'</button>').join('')+'</div>'+
        '<div class="club-list">'+list.map(({r,i})=>'<button data-cmd="pick'+i+'"><span class="mini-crest" style="--kit:'+r.color+'">'+r.id+'</span><span>'+r.name+'<small>'+r.league+' · '+r.formation+'</small></span><b>'+r.ratings[3]+'</b></button>').join('')+'</div>'+
        '<div class="row between" style="margin-top:12px">'+back()+'<span class="hint">LB / RB · LEAGUES</span></div></section>';
    }
    if(s==='setup')html='<section class="panel modal">'+title('KICKOFF / 02','Match setup')+
      '<div class="form">'+select('Half length',[2,4,6],settings.minutes)+select('Difficulty',['Amateur','Semi-Pro','Pro','World Class'],settings.difficulty)+select('Time',['Day','Night'],settings.time)+select('AI Defending',['FC 27 Nerfed','Balanced'],settings.defending)+'</div><p>'+ROSTERS[teams[0]].name+' vs '+ROSTERS[teams[1]].name+'</p><div class="row" style="margin-top:14px">'+btn('Home squad · Y / △','squad0')+btn('Away squad · X / □','squad1')+'</div><div class="row between" style="margin-top:20px">'+back()+btn('Kick off match ▶','start',true)+'</div></section>';
    if(s==='inspector')html=SquadManager.view(teams[squadSide],squadSide?'AWAY':'HOME',squadSelected,swapFrom);
    if(s==='controls'){
      let rows=[['Move / aim','WASD / Arrows','Left stick'],['Sprint','Shift','RT / R2'],['R1 controlled dribble','Hold B with direction','Hold RB / R1'],['L1 strafe dribble','Hold N with direction','Hold LB / L1'],['Pass','Hold Space','Hold A / Cross'],['Switch player','Tab','Tap LB / L1'],['Directional switch','—','Right-stick flick'],['Charge through ball','Hold K','Hold Y / Triangle'],['Charge cross / slide','Hold E','Hold X / Square'],['Pass-and-go','Q + Space','LB + A / Cross'],['Trigger run','Tap Q toward player','Tap LB toward player'],['Shoot / clear','Hold L / Click','Hold B / Circle'],['Finesse','C','RB / R1'],['Power shot','Q + C + L / Click','LB + RB + B / Circle'],['Squad inspector','Y home / X away','△ home / □ away'],['Pause','Esc','Start / Options'],['Telemetry','F3','Settings']];
      rows.push(['Low driven shot / inventive pass modifier','Hold Z with shot / pass','Hold LT / L2 with shot / pass']);
      rows.push(['Skip goal replay','Space / Enter','A / Cross']);
      rows.push(['Player details','V','R3 / Right stick click'],['Chip shot','Q + L / Click','LB + B / Circle']);
      rows.splice(1,0,['Jockey / manual challenge','Hold C near ball','Hold RB / R1 near ball']);
      rows.splice(2,0,['Standing tackle','F / Right Click','B / Circle'],['Slide tackle','E','X / Square']);
      html='<section class="panel wide controls-panel">'+title('MATCHDAY GUIDE','Controls')+
        '<div class="device-head"><span>Action</span><b class="keymap">Keyboard / Mouse</b><b class="padmap">Gamepad</b></div>'+
        '<div class="mapping">'+rows.map(r=>'<div class="control-row"><span>'+r[0]+'</span><b class="keymap">'+r[1]+'</b><b class="padmap">'+r[2]+'</b></div>').join('')+'</div>'+back()+'</section>';
    }
    if(s==='dribble-controls'){
      let moves=[
        ['CONTROL / STRAFE','R1 controlled dribble','Hold B + direction','Hold RB / R1 + direction','Hold with a direction to keep the ball close while accelerating.'],
        ['CONTROL / STRAFE','L1 strafe dribble','Hold N + direction','Hold LB / L1 + direction','Face upfield and use lateral or backward steps to shield the ball.'],
        ['BASIC MOVES','Ball Roll','R + Left / Right','Right Stick flick + R1','Flick sideways; use the controlled-dribble modifier for a close roll.'],
        ['BASIC MOVES','Body Feint','R + Left / Right','Right Stick flick Left / Right','A quick shoulder fake creates space before the next touch.'],
        ['BASIC MOVES','Stepover','R + Left / Right','Right Stick flick Left / Right','A sharper lateral flick selects a stepover for players with 3★ skill moves.'],
        ['ADVANCED SKILLS','Heel-to-Heel Flick','R + Up','Right Stick flick Up','A forward flick bursts into space for players with 3★ skill moves.'],
        ['ADVANCED SKILLS','Roulette','R + Down','Right Stick flick Down','A vertical flick turns away from pressure while keeping possession.'],
        ['ADVANCED SKILLS','Elastico / McGeady Spin','R + diagonal','Right Stick diagonal flick','Advanced diagonal flick; requires a high dribbling profile / 4★ context.']
      ];
      html='<section class="panel wide controls-panel dribble-guide">'+title('MATCHDAY GUIDE','Dribble moves & controls')+'<p>Right-stick moves are buffered briefly, use a short ball lock, and cool down before the next move. Only an equipped Trickster+ can display the gold overhead PlayStyle+ popup.</p><div class="dribble-moves">'+moves.map(m=>'<article><small>'+m[0]+'</small><h3>'+m[1]+'</h3><div><span>Keyboard</span><b>'+m[2]+'</b></div><div><span>PlayStation / Xbox</span><b>'+m[3]+'</b></div><p>'+m[4]+'</p></article>').join('')+'</div>'+back()+'</section>';
    }
    if(s==='settings')html='<section class="panel modal">'+title('MATCHDAY','Settings')+
      '<div class="form">'+select('Camera',['Tele','Wide'],settings.camera)+select('Time',['Day','Night'],settings.time)+select('AI Defending',['FC 27 Nerfed','Balanced'],settings.defending)+select('Switch Mode',['Both','Button Only','Right-Stick Only'],settings.switchMode)+select('Telemetry',['Off','On'],telemetry?'On':'Off')+'</div><p class="controller-status" id="controller-status">'+controllerStatus()+'</p><p class="hint">Switch: L1 / LB or right-stick flick · Keyboard: Tab</p>'+back()+'</section>';
    if(s==='pause')html='<section class="panel modal">'+title(shootout?'PENALTY SHOOTOUT':'MATCHDAY',shootout?'Shootout paused':'Match paused')+'<p>'+(ROSTERS[teams[0]].displayId||ROSTERS[teams[0]].id)+' '+score[0]+' : '+score[1]+' '+(ROSTERS[teams[1]].displayId||ROSTERS[teams[1]].id)+'</p><p class="controller-status" id="controller-status">'+controllerStatus()+'</p><div class="stack" style="margin-top:18px">'+btn('Resume match','resume',true)+(shootout?'':btn('Substitutions / Team management','subs'))+btn('Controls','controls')+(shootout?btn('Retry Shootout','retryshootout'):btn('Controls & Dribble Moves','dribble-controls'))+(mode==='ut'?'':btn(shootout?'Back to Hub':'Restart match',shootout?'shootoutback':'restart'))+btn(mode==='ut'?'Forfeit / Return to Club':'Back to Menu','leave')+'</div></section>';
    if(s==='shootoutsummary'){
      let winner=shootout.goals[0]===shootout.goals[1]?'DRAW':shootout.goals[0]>shootout.goals[1]?ROSTERS[teams[0]].name:ROSTERS[teams[1]].name;
      html='<section class="panel modal shootout-summary">'+title('PENALTY SHOOTOUT · FINAL',''+winner)+(shootout.goals[0]===shootout.goals[1]?'<div class="score shootout-final">'+shootout.goals[0]+' : '+shootout.goals[1]+'</div>':'<div class="score shootout-final">'+(ROSTERS[teams[0]].displayId||ROSTERS[teams[0]].id)+' <b>'+shootout.goals[0]+' : '+shootout.goals[1]+'</b> '+(ROSTERS[teams[1]].displayId||ROSTERS[teams[1]].id)+'</div>')+'<p>'+ROSTERS[teams[0]].name+' · '+shootout.results[0].join(' / ')+'</p><p>'+ROSTERS[teams[1]].name+' · '+shootout.results[1].join(' / ')+'</p><div class="row between">'+btn('Back to Hub','shootoutback')+btn('Retry Shootout','retryshootout',true)+'</div></section>';
    }
    if(s==='subs')html=subView();
    if(s==='full'){
      let total=stats[0].possession+stats[1].possession||1;
      html='<section class="panel modal">'+title('MATCH REPORT','Full time')+'<div class="score" style="font-size:24px;padding:18px">'+(ROSTERS[teams[0]].displayId||ROSTERS[teams[0]].id)+' <b>'+score[0]+' : '+score[1]+'</b> '+(ROSTERS[teams[1]].displayId||ROSTERS[teams[1]].id)+'</div><p>+'+(stats.economy?.coins||0)+' Coins · +'+(stats.economy?.sp||0)+' Season XP</p>'+
        ['Possession','Shots','Passes','Tackles'].map((n,i)=>{
          let v=i===0?stats.map(t=>Math.round(t.possession/total*100)+'%'):stats.map(t=>t[['','shots','passes','tackles'][i]]);
          return '<div class="statrow"><b>'+v[0]+'</b><span>'+n+'</span><b>'+v[1]+'</b></div>';
        }).join('')+'<div class="row between" style="margin-top:20px">'+btn('Main menu','leave')+btn('Rematch ▶','start',true)+'</div></section>';
    }
    menu.innerHTML=html;menu.style.display=s==='match'?'none':'flex';
    menu.classList.toggle('controls-view',s==='controls'||s==='dribble-controls');
    menu.classList.toggle('squad-view',s==='inspector');
    menu.classList.toggle('team-view',s==='teams'||s==='picker');
    refreshKitLabels();
    hud.hidden=s!=='match';document.body.classList.toggle('playing',s==='match');hud.classList.toggle('shootout-hud',!!shootout);
    if(s!=='match')PlayerHud.render(null,0,false);
    if(s!=='match')highlight();
  }
  function highlight(){
    let items=menuItems();
    items.forEach((el,i)=>el.classList.toggle('focus',i===focus));
  }
  function navigate(delta){
    let items=menuItems();if(!items.length)return;
    focus=(focus+delta+items.length)%items.length;highlight();
    items[focus].scrollIntoView({block:'nearest',inline:'nearest'});
    if(state==='picker'&&items[focus].dataset.cmd?.startsWith('pick')){previewIndex=+items[focus].dataset.cmd.slice(4);refreshKitLabels()}
  }
  function confirm(){
    let el=menuItems()[focus];if(!el)return;
    if(el.tagName==='SELECT'){el.selectedIndex=(el.selectedIndex+1)%el.options.length;el.dispatchEvent(new Event('change',{bubbles:true}))}
    else el.click();
  }
  function cycleLeague(d){
    if(state!=='teams'&&state!=='picker')return;
    let i=leagues.indexOf(league);league=leagues[(i+d+leagues.length)%leagues.length];
    show(state);
  }
  function backAction(){
    if(detailsOpen){closeDetails();return}
    if(state==='match'){paused=true;charging=false;charge=0;show('pause')}
    else if(state==='controls'){if(controlsReturn==='match')paused=false;show(controlsReturn)}
    else if(state==='dribble-controls'){show('pause')}
    else if(state==='inspector'){swapFrom=null;show(squadReturn)}
    else if(state==='pause'){paused=false;show('match')}
    else if(state==='subs'){subFrom=null;show('pause')}
    else if(state==='shootoutsummary'){shootout=null;active=false;paused=false;gameType='regular';show('home')}
    else if(state==='teams'&&mode==='coop')show('coopsetup');
    else if(state==='picker')show('teams');
    else if(state==='setup')show('teams');
    else if(state==='full'){active=false;paused=false;show('home')}
    else if(state!=='home')show('home');
  }
  hud.addEventListener('click',e=>{
    if(e.target.closest('[data-shootout-toggle]')&&shootout){shootout.overlay=!shootout.overlay;updateHud();return}
    if(state==='match'&&e.target.closest('[data-hud-controls]')){
      controlsReturn='match';paused=true;charging=false;charge=0;show('controls');
    }
  });
  menu.addEventListener('click',e=>{
    let b=e.target.closest('[data-cmd],[data-boot-mode]');if(!b)return;
    let cmd=b.dataset.cmd||b.dataset.bootMode;
    if(cmd==='showcase'){openShowcase(SquadManager.get(teams[squadSide])[squadSelected]);return}
    if(cmd==='subs'){subSide=0;subSelected=0;subFrom=null;show('subs');return}
    if(cmd==='subside0'||cmd==='subside1'){subSide=+cmd.slice(-1);subSelected=0;subFrom=null;show('subs');return}
    if(cmd.startsWith('subpick')){
      subSelected=+cmd.slice(7);show('subs');
      let items=menuItems();focus=Math.max(0,items.findIndex(el=>el.dataset.cmd===cmd));highlight();items[focus]?.scrollIntoView({block:'nearest'});return;
    }
    if(cmd==='submark'){
      if(subSelected<11&&!players[subSide*11+subSelected].sentOff&&subCounts[subSide]<5)subFrom=subSelected;
      show('subs');return;
    }
    if(cmd==='subcancel'){subFrom=null;show('subs');return}
    if(cmd==='subconfirm'){if(applySub())announce('SUBSTITUTION');show('subs');return}
    if(cmd==='squad0'||cmd==='squad1'){openSquad(+cmd.slice(-1));return}
    if(cmd==='squadback'){backAction();return}
    if(cmd.startsWith('inspect')){
      squadSelected=+cmd.slice(7);show('inspector');
      let items=menuItems();focus=Math.max(0,items.findIndex(el=>el.dataset.cmd===cmd));highlight();items[focus]?.scrollIntoView({block:'nearest'});return;
    }
    if(cmd==='markswap'){swapFrom=squadSelected;show('inspector');return}
    if(cmd==='cancelswap'){swapFrom=null;show('inspector');return}
    if(cmd==='doswap'){if(swapFrom!==null&&SquadManager.swap(teams[squadSide],swapFrom,squadSelected))swapFrom=null;show('inspector');return}
    if(cmd==='back'){backAction();return}
    if(cmd==='controls'){controlsReturn=state;show('controls');return}
    if(cmd==='dribble-controls'){show('dribble-controls');return}
    if(cmd==='utopen'){if(!globalThis.UltimateTeamUI){globalThis.FC27Boot?.reportError('Ultimate Team is unavailable',new Error('UltimateTeamUI did not initialize'));return}UltimateTeamUI.open();return}
    if(cmd==='kickoff'){mode='kickoff';show('kickoffmode');return}
    if(cmd==='regularmode'){gameType='regular';show('teams');return}
    if(cmd==='shootoutmode'){gameType='shootout';show('teams');return}
    if(cmd==='retryshootout'){gameType='shootout';start();return}
    if(cmd==='shootoutback'){shootout=null;active=false;paused=false;show('home');return}
    if(cmd==='coop'){mode='coop';gameType='regular';coopGameType='regular';shootout=null;show('coopsetup');return}
    if(cmd==='coopsetup'){mode='coop';show('coopsetup');return}
    if(cmd==='coopside'){coopSide=1-coopSide;show('coopsetup');return}
    if(cmd==='cooppad'){coopPad=coopPad==='first'?'second':'first';show('coopsetup');return}
    if(cmd==='coopgametype'){coopGameType=coopGameType==='regular'?'shootout':'regular';if(coopGameType==='shootout')coopSide=0;show('coopsetup');return}
    if(cmd==='coopteams'){mode='coop';gameType=coopGameType;if(gameType==='shootout')coopSide=0;show('teams');return}
    if(cmd==='teams'&&state==='home')return;
    if(cmd==='teams'||cmd==='settings'||cmd==='setup'){show(cmd);return}
    if(cmd==='start'||cmd==='restart'){start();return}
    if(cmd==='resume'){paused=false;show('match');return}
    if(cmd==='leave'){active=false;paused=false;charge=0;shootout=null;gameType='regular';if(mode==='ut')UltimateTeam.abandon();show('home');if(mode==='ut')UltimateTeamUI.open();return}
    if(cmd==='swap'){teams.reverse();show('teams');return}
    if(cmd==='random'){
      let pool=ROSTERS.map((r,i)=>({r,i})).filter(({r})=>!r.utVirtual&&(league==='All clubs'?r.league!=='International':r.league===league));
      let a=pool.splice(Math.floor(Math.random()*pool.length),1)[0];let b=pool[Math.floor(Math.random()*pool.length)];
      if(a&&b){teams=[a.i,b.i];show('teams')}return;
    }
    if(cmd.startsWith('change')){pickerSide=cmd==='changeHome'?0:1;previewIndex=teams[pickerSide];show('picker');return}
    if(cmd.startsWith('pick')){
      let i=+cmd.slice(4);if(!ROSTERS[i])return;
      if(i===teams[1-pickerSide])teams[1-pickerSide]=teams[pickerSide];
      teams[pickerSide]=i;show('teams');return;
    }
    if(cmd.startsWith('league')){
      league=leagues[+cmd.slice(-1)];show(state);
    }
  });
  function openSquad(side){
    if(state!=='teams'&&state!=='setup')return;
    squadReturn=state;squadSide=side;squadSelected=0;swapFrom=null;show('inspector');
  }
  menu.addEventListener('pointerover',e=>{
    let b=e.target.closest('[data-cmd]');
    if(state==='picker'&&b?.dataset.cmd.startsWith('pick')){previewIndex=+b.dataset.cmd.slice(4);refreshKitLabels()}
  });
  menu.addEventListener('change',e=>{
    let el=e.target,n=el.dataset.setting,v=el.value;
    if(n==='Half length')settings.minutes=+v;
    if(n==='Difficulty')settings.difficulty=v;
    if(n==='AI Defending')settings.defending=v;
    if(n==='Time')settings.time=v;
    if(n==='Camera')settings.camera=v;
    if(n==='Switch Mode'){settings.switchMode=v;globalThis.UltimateTeam?.setPreferences?.({switchMode:v})}
    if(n==='Telemetry')setTelemetry(v==='On');
  });
  globalThis.FC27App={launchMode(cmd){let key=String(cmd).replace(/[^a-z]/g,'');let b=menu.querySelector('[data-cmd="'+key+'"],[data-boot-mode="'+key+'"]');if(b)b.click()}};
  function setTelemetry(v){telemetry=v;tele.hidden=!v}
  function setDevice(d){if(device!==d){device=d;updatePrompt()}}
  function updatePrompt(){
    document.body.dataset.device=device;
    $('prompt').textContent=device==='pad'?'GAMEPAD · A / CROSS':'KEYBOARD + MOUSE';
    $('details-chip').textContent=device==='pad'?'R3 · Player details':'V · Player details';
  }
  const playKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyK','KeyE','KeyF','KeyL','KeyC','KeyQ','KeyZ','KeyB','KeyN','KeyR','ShiftLeft','ShiftRight']);
  const editingTarget=el=>!!el&&(el.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(el.tagName));
  const editingEvent=e=>editingTarget(e.target)||editingTarget(document.activeElement);
  document.addEventListener?.('focusin',e=>{if(editingEvent(e)){keys.clear();coopKeys.clear();clearCharge();coopCharge=null;padMove=[0,0];coopMove=[0,0]}},true);
  window.addEventListener('keydown',e=>{
    if(editingEvent(e)){if(e.target.closest?.('#account-dialog'))e.stopPropagation();return}
    if(PlayerShowcase.key(e))return;
    if((e.code==='KeyV'||(e.code==='Tab'&&state!=='match'))&&(detailAvailable()||detailsOpen)){e.preventDefault();if(!e.repeat)toggleDetails();return}
    if(detailsOpen&&(e.code==='Escape'||state!=='match'||['PageUp','PageDown'].includes(e.code))){
      e.preventDefault();if(!e.repeat&&e.code==='Escape')closeDetails();
      else if(['ArrowUp','PageUp','ArrowDown','PageDown'].includes(e.code)){
        let card=$('details-card');card.scrollTop=(card.scrollTop||0)+(['ArrowUp','PageUp'].includes(e.code)?-180:180);
      }
      return;
    }
    if(detailsOpen){e.preventDefault();return}
    if(mode==='coop'&&state==='match'&&shootout?.team===0&&shootout.phase==='aim'&&shootout.coopTaker&&['Numpad8','Numpad4','Numpad5','Numpad6','Numpad2','NumpadEnter','KeyO'].includes(e.code)){
      e.preventDefault();if(!e.repeat){coopKeys.add(e.code);if(e.code==='Numpad2')shootout.chargeHeld=true;if(e.code==='NumpadEnter')shootoutKick(Math.max(.35,shootout.charge));if(e.code==='KeyO'){shootout.overlay=!shootout.overlay;updateHud()}}return;
    }
    if(mode==='coop'&&state==='match'&&!shootout&&(coopActions[e.code]||['Numpad8','Numpad4','Numpad5','Numpad6','NumpadAdd','NumpadSubtract','NumpadMultiply','NumpadDecimal'].includes(e.code))){
      e.preventDefault();coopKeys.add(e.code);
      if(!e.repeat&&coopActions[e.code])coopAction(coopActions[e.code],e.code,true);
      if(!e.repeat&&e.code==='NumpadDecimal')selectCoop();
      return;
    }
    setDevice('keyboard');keys.add(e.code);
    if(e.code==='F3'){e.preventDefault();if(!e.repeat)setTelemetry(!telemetry);return}
    if(e.code==='Escape'){e.preventDefault();if(!e.repeat)backAction();return}
    if(state==='match'&&goalPause>0&&(e.code==='Space'||e.code==='Enter')){
      e.preventDefault();if(!e.repeat)goalPause=.001;return;
    }
    if(state==='match'){
      if(shootout){
        const s=shootout;
        if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space','Enter','KeyJ','KeyL','KeyI','KeyK','KeyO'].includes(e.code))e.preventDefault();
        if(e.repeat)return;
        if(e.code==='KeyO'){s.overlay=!s.overlay;updateHud();return}
        if(s.team===0&&s.phase==='aim'){
          if(s.coopTaker)return;
          if(e.code==='Space'||e.code==='KeyL')s.chargeHeld=true;
          if(e.code==='Enter')shootoutKick(Math.max(.35,s.charge));
        }else if(s.team===1&&(s.phase==='keeper'||s.phase==='aiRunup')){
          if(e.code==='KeyR')shootoutDive(s.keeperTarget||-2.8,.5);
          if(e.code==='KeyJ')shootoutDive(-3.1,.25);
          if(e.code==='KeyL')shootoutDive(3.1,.25);
          if(e.code==='KeyI')shootoutDive(s.keeperTarget,.9);
          if(e.code==='KeyK')shootoutDive(s.keeperTarget,0);
          if(e.code==='Space'||e.code==='Enter')shootoutDive(s.keeperTarget,.35);
        }
        return;
      }
      if(e.code==='Tab'){e.preventDefault();setDevice('keyboard');if(!e.repeat)switchPlayer();return}
      if(playKeys.has(e.code))e.preventDefault();
      if(e.repeat)return;
      if(keys.has('KeyR')&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
        let x=e.code==='KeyA'||e.code==='ArrowLeft'?-1:e.code==='KeyD'||e.code==='ArrowRight'?1:0;
        let z=e.code==='KeyW'||e.code==='ArrowUp'?-1:e.code==='KeyS'||e.code==='ArrowDown'?1:0;
        queueSkill(players[controlled],x,z,keys.has('KeyB'));return;
      }
      if(e.code==='KeyQ')modStart();
      if(e.code==='Space')beginCharge('pass',e.code);
      if(e.code==='KeyK')beginCharge('through',e.code);
      if(e.code==='KeyE')beginCharge('lob',e.code);
      if(e.code==='KeyL')beginCharge('shot',e.code);
      if(e.code==='KeyF')startTackle('stand');
    }else if((state==='teams'||state==='setup')&&(e.code==='KeyY'||e.code==='KeyX')){
      if(!e.repeat)openSquad(e.code==='KeyY'?0:1);
    }else if(['ArrowDown','KeyS','ArrowUp','KeyW','ArrowLeft','KeyA','ArrowRight','KeyD','Enter','Space'].includes(e.code)){
      if(e.target.tagName==='SELECT')return;
      e.preventDefault();if(e.repeat)return;
      if(e.code==='Enter'||e.code==='Space')confirm();
      else navigate(['ArrowUp','KeyW','ArrowLeft','KeyA'].includes(e.code)?-1:1);
    }
  });
  window.addEventListener('keyup',e=>{if(editingEvent(e)){e.stopPropagation();return}coopKeys.delete(e.code);if(state==='match'&&shootout?.team===0&&shootout.phase==='aim'&&shootout.coopTaker&&e.code==='Numpad2'){shootout.chargeHeld=false;shootoutKick(Math.max(.3,shootout.charge));return}if(coopActions[e.code]&&!shootout)coopAction(e.code==='Numpad2'?'shot':coopActions[e.code],e.code,false);keys.delete(e.code);if(state==='match'&&shootout&&shootout.team===0&&shootout.phase==='aim'&&!shootout.coopTaker&&(e.code==='Space'||e.code==='KeyL')){shootout.chargeHeld=false;shootoutKick(Math.max(.3,shootout.charge));return}endCharge(e.code);if(e.code==='KeyQ')modEnd()});
  window.addEventListener('pointerdown',e=>{
    if(state==='match'&&e.button===0&&!e.target.closest('button')){setDevice('keyboard');beginCharge('shot','mouse')}
    if(state==='match'&&e.button===2&&!e.target.closest('button')){e.preventDefault?.();setDevice('keyboard');startTackle('stand')}
  });
  window.addEventListener('contextmenu',e=>{if(state==='match')e.preventDefault()});
  window.addEventListener('pointerup',e=>{if(e.button===0)endCharge('mouse')});
  window.addEventListener('pointermove',e=>{if(e.movementX||e.movementY)setDevice('keyboard')});
  window.addEventListener('blur',()=>{coopKeys.clear();coopCharge=null;keys.clear();clearCharge();modDown=false;if(state==='match')backAction()});
  function pollPad(dt){
    if(editingTarget(document.activeElement))return true;
    let pads=connectedPads();notePads(pads);let p=mode==='coop'&&coopPad==='first'&&state==='match'?null:pads[0];
    if(!p){if(state==='match'&&shootout?.chargeHeld){shootout.chargeHeld=false;shootoutKick(Math.max(.3,shootout.charge))}if(chargeSource.startsWith('pad'))clearCharge();padMove=[0,0];padSprint=false;padFine=false;padSpecial=false;padStrafe=false;padStick=[0,0];padPrev=[];return}
    let b=i=>!!p.buttons[i]?.pressed,axis=i=>Math.abs(p.axes[i]||0)>.15?p.axes[i]:0;
    let x=axis(0),z=axis(1),now=p.buttons.map(v=>v.pressed),edge=i=>now[i]&&!padPrev[i];
    if(x||z||now.some(Boolean)){setDevice('pad');padDiagnostic.last=now.some(Boolean)?'button '+now.findIndex(Boolean):'axis '+(Math.abs(x)>Math.abs(z)?'X':'Y')}
    padMove=[x,z];padSprint=(p.buttons[7]?.value||0)>.15;padFine=b(5);padStrafe=b(4);padSpecial=b(6);
    let stick=[Number(p.axes[2])||0,Number(p.axes[3])||0],stickMag=Math.hypot(...stick);
    if(state==='match'&&shootout){
      const s=shootout;
      if(s.team===0&&s.phase==='aim'&&!s.coopTaker){
        const smoothAxis=v=>{let sign=Math.sign(v),t=clamp((Math.abs(v)-.12)/.88,0,1);return sign*t*t*(3-2*t)};
        s.aimX=clamp(s.aimX+smoothAxis(Number(p.axes[0])||0)*dt*4.2,-PITCH_DIMENSIONS.goalHalfWidth+.18,PITCH_DIMENSIONS.goalHalfWidth-.18);
        s.aimY=clamp(s.aimY-smoothAxis(Number(p.axes[1])||0)*dt*2.25,.18,PITCH_DIMENSIONS.goalHeight-.08);
        if(b(0)||b(1))s.chargeHeld=true;else if((padPrev[0]||padPrev[1])&&s.chargeHeld){s.chargeHeld=false;shootoutKick(Math.max(.3,s.charge))}
      }else if(s.team===1&&(s.phase==='keeper'||s.phase==='aiRunup')){
        if(stickMag>.72&&Math.hypot(...padStick)<.45)shootoutDive(Math.abs(stick[0])>.35?Math.sign(stick[0])*3.1:0,Math.abs(stick[1])>.5&&stick[1]<0?.9:0);
        else if(edge(2))shootoutDive(-3.1,.9);
        else if(edge(3))shootoutDive(3.1,.9);
        else if(edge(0))shootoutDive(-3.1,.25);
        else if(edge(1))shootoutDive(3.1,.25);
      }
      if(edge(11)){s.overlay=!s.overlay;updateHud()}
      padStick=stick;padPrev=now;return;
    }
    if(!detailsOpen&&state==='match'&&stickMag>.72&&Math.hypot(...padStick)<.45){if(padFine)queueSkill(players[controlled],stick[0],stick[1],true);else if(settings.switchMode!=='Button Only')switchPlayer(stick)}padStick=stick;
    if(PlayerShowcase.pad(x,edge)){padPrev=now;return}
    if(edge(11)){toggleDetails();padPrev=now;return}
    if(detailsOpen&&(edge(1)||edge(9))){closeDetails();padPrev=now;return}
    if(detailsOpen){
      let scroll=axis(3)||(state!=='match'?z:0)+(b(13)?1:0)-(b(12)?1:0);
      if(scroll){let card=$('details-card');card.scrollTop=(card.scrollTop||0)+scroll*dt*420}
    }
    if(detailsOpen){padPrev=now;return}
    if(state==='match'){
      if(goalPause>0&&edge(0)){goalPause=.001;clearCharge();modDown=false}
      else if(edge(9)){backAction();clearCharge();modDown=false}
      else {
        if(edge(4)){if(settings.switchMode!=='Right-Stick Only')switchPlayer();modStart();modUsed=true}
        for(let [i,type] of [[0,'pass'],[3,'through'],[2,'lob'],[1,'shot']]){
          if(edge(i))beginCharge(type,'pad'+i);
          if(!b(i)&&padPrev[i])endCharge('pad'+i);
        }
        if(!b(4)&&padPrev[4])modEnd();
      }
    }else{
      if((state==='teams'||state==='setup')&&edge(3))openSquad(0);
      else if((state==='teams'||state==='setup')&&edge(2))openSquad(1);
      else if(edge(0))confirm();else if(edge(1)||edge(9))backAction();
      if(edge(4))cycleLeague(-1);if(edge(5))cycleLeague(1);
      padNav-=dt;
      let nav=b(12)||b(14)||x<-.55||z<-.55?-1:b(13)||b(15)||x>.55||z>.55?1:0;
      if(nav&&padNav<=0){navigate(nav);padNav=.19}else if(!nav)padNav=0;
    }
    padPrev=now;
  }
  try{if(!globalThis.UltimateTeamUI)throw new Error('UltimateTeamUI did not load');UltimateTeamUI.init({
    battle(virtualTeams,difficulty){
      mode='ut';settings.difficulty=difficulty;coopPlayer=-1;
      if(!utSlots.length){utSlots=[ROSTERS.length,ROSTERS.length+1];ROSTERS.push(...virtualTeams)}
      else for(let i=0;i<2;i++){ROSTERS[utSlots[i]]=virtualTeams[i];SquadManager.invalidate(utSlots[i])}
      teams=[...utSlots];start();
    },
    preview(card){utPreview=true;PlayerShowcase.open(card.player,kitFor(0,card.teamIndex,card.teamIndex),card)},
    exit(){show('home')}
  })}catch(error){globalThis.FC27Boot?.reportError('Ultimate Team initialization failed',error)}
  if(location.protocol!=='file:')fetch('./data/fc27_cards.json').then(r=>r.ok?r.json():null)
    .then(doc=>{if(doc)UltimateTeam.importCards(doc)}).catch(e=>console.warn('Local card import skipped',e));
  PlayStylePopups.setPlayerResolver(id=>players[id]?.roster);
  // Initialize a visible stadium tableau behind the main menu.
  PlayerShowcase.init();
  active=false;paused=false;restart=0;show('home');updatePrompt();
  if(window.__FC27_PENDING_MODE){let pending=window.__FC27_PENDING_MODE;window.__FC27_PENDING_MODE=null;FC27App.launchMode(pending)}
  requestAnimationFrame(loop);
})();


