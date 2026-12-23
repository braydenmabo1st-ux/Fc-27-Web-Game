// Goalkeeper possession, angle closing, 1v1 smother and shot-save decisions.
const GoalkeeperAI=(()=>{
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const P=globalThis.PITCH_DIMENSIONS||{halfLength:73.5,halfWidth:47.6,goalHalfWidth:5.124,penaltyDepth:23.1,penaltyHalfWidth:28.224,goalAreaDepth:7.7};
  const rating=(p,key,fallback=70)=>clamp(Number(p?.roster?.ratings?.[key])||fallback,1,99);
  const keeper=(p)=>p.slot===0&&!p.sentOff;
  function startDive(p,targetZ,high=false,duration=.72,targetX=null){
    if(!p?.p)return false;
    let fromZ=Number(p.p[1])||0,toZ=clamp(Number(targetZ)||0,-P.penaltyHalfWidth+1,P.penaltyHalfWidth-1);
    let fromX=Number(p.p[0])||0,toX=Number.isFinite(targetX)?Number(targetX):fromX;
    let span=clamp(Number(duration)||.72,.42,1.05);
    p.diveSide=Math.sign(toZ-fromZ)||Math.sign(toZ)||1;p.diveHigh=!!high;p.diveDuration=span;
    p.keeperDive={fromX,toX,fromZ,toZ,duration:span};p.action='dive';p.act=span;
    return true;
  }
  function tickDive(p){
    let dive=p?.keeperDive;if(!dive)return;
    if(p.action!=='dive'){p.keeperDive=null;return}
    let t=clamp(1-Math.max(0,p.act||0)/dive.duration,0,1),travel=1-(1-t)*(1-t);
    p.p[0]=dive.fromX+(dive.toX-dive.fromX)*travel;
    p.p[1]=dive.fromZ+(dive.toZ-dive.fromZ)*travel;
    if(t>=1){p.p[0]=dive.toX;p.p[1]=dive.toZ;p.keeperDive=null}
  }
  function choose(p,players,d){
    let mates=players.filter(q=>q.team===p.team&&q.id!==p.id&&!q.sentOff&&q.slot!==0),opponents=players.filter(q=>q.team!==p.team&&!q.sentOff);
    let options=mates.map(q=>{let range=D(p.p,q.p),space=Math.min(...opponents.map(v=>D(v.p,q.p)),42);return {q,range,score:space*1.5-Math.abs(range-21)*.45+(q.p[0]-p.p[0])*d*.18};}).sort((a,b)=>b.score-a.score);
    let best=options[0];if(!best)return {kind:'punt',target:[p.p[0]+d*P.halfLength*.56,p.p[1]*.4],id:null};
    return {kind:best.range<18?'roll':best.range<34?'throw':'punt',target:[best.q.p[0]+best.q.v[0]*.25,best.q.p[1]+best.q.v[1]*.25],id:best.q.id};
  }
  function ownBox(p,d){return p.p[0]*d<-(P.halfLength-P.penaltyDepth-4)&&Math.abs(p.p[1])<P.penaltyHalfWidth+2}
  function smother(p,ball,players,d,now){
    if(ball.owner===p.id||p.keeperProtection>0)return true;
    let threat=players[ball.owner];if(!threat||threat.team===p.team||!ownBox(p,d)||D(p.p,threat.p)>2.35)return false;
    let reactions=.38+.28*rating(p,'DIV')/99+.22*rating(p,'REF')/99+.12*rating(p,'POS')/99;
    if((p.keeperNextSmother||0)>now)return false;
    p.keeperNextSmother=now+.62;p.keeperProtection=.46;startDive(p,threat.p[1],false,.46,threat.p[0]);p.keeperState={phase:'SMOTHER',until:now+.46};
    let dx=threat.p[0]-p.p[0],dz=threat.p[1]-p.p[1],l=Math.hypot(dx,dz)||1;
    p.v=[dx/l*8,dz/l*8];
    if(Math.random()<reactions){ball.owner=p.id;ball.p=[p.p[0],1.15,p.p[1]];ball.v=[0,0,0];ball.lock=.5;return true;}
    ball.owner=null;ball.lock=.24;let side=Math.sign(dz)||1;
    ball.v=[-d*(4.5+Math.random()*2.5),2.2,side*(5+Math.random()*3)];ball.lastTeam=p.team;
    return false;
  }
  function step(p,ball,players,d,now,release,userControlled=false){
    if(!keeper(p))return false;
    if(ball.owner!==null&&players[ball.owner]?.team!==p.team&&ownBox(p,d)&&D(p.p,players[ball.owner].p)<2.35){smother(p,ball,players,d,now);if(ball.owner!==p.id)return false;}
    if(ball.owner!==p.id){if(p.keeperState?.phase==='SMOTHER'&&now<p.keeperState.until)return false;if(p.keeperState)p.keeperState=null;return false;}
    if(userControlled)return false;
    let s=p.keeperState;if(!s||s.phase==='IDLE'||s.phase==='SMOTHER')s=p.keeperState={phase:'CAUGHT',since:now,releaseAt:now+2.6};
    let close=players.some(q=>q.team!==p.team&&!q.sentOff&&D(q.p,p.p)<10);
    if(s.phase==='CAUGHT'&&now-s.since>=.18)s.phase='HOLDING_MAX_TIMER';
    if(s.phase==='HOLDING_MAX_TIMER'&&close)s.releaseAt=Math.min(s.releaseAt,now+.55);
    if(s.phase==='HOLDING_MAX_TIMER'&&now>=s.releaseAt-.4){s.phase='DISTRIBUTING';s.delivery=choose(p,players,d);p.action='keeperThrow';p.act=.4;p.tackle=null;}
    if(s.phase==='DISTRIBUTING'&&now>=s.releaseAt){release(p,s.delivery);p.keeperState={phase:'IDLE'};return false;}
    return true;
  }
  function movement(p,players,d,ball){
    let goalX=-d*P.halfLength,ballX=ball?.p?.[0]??0,ballZ=ball?.p?.[2]??0;
    let opponent=ball?.owner==null?null:players[ball.owner];
    let hasThreat=opponent&&opponent.team!==p.team&&!opponent.sentOff;
    let inBox=Math.abs(ballX-goalX)<P.penaltyDepth+8&&Math.abs(ballZ)<P.penaltyHalfWidth+4;
    let recovering=hasThreat?players.filter(q=>q.team===p.team&&!q.sentOff&&q.slot!==0&&['CB','LB','RB','LWB','RWB'].includes(String(q.position||'').toUpperCase())):[];
    let defendersBack=hasThreat&&recovering.some(q=>D(q.p,opponent.p)<15||D(q.p,[ballX,ballZ])<13);
    let opponentSpeed=hasThreat?Math.hypot(...(opponent.v||[0,0])):0;
    let throughSpace=hasThreat&&opponentSpeed>4.8&&((opponent.p[0]-goalX)*d>0)&&!defendersBack;
    let fastBreak=hasThreat&&inBox&&throughSpace&&D(opponent.p,p.p)<27;
    let targetX=goalX+d*1.8,targetZ=clamp(ballZ*.42,-P.goalHalfWidth*.72,P.goalHalfWidth*.72);
    if(fastBreak){
      // Close on the bisector between the ball carrier and goal centre, but hold a save angle.
      let goal=[goalX,0],toBall=[opponent.p[0]-goalX,opponent.p[1]],toGoal=[0,-opponent.p[1]],bl=Math.hypot(...toBall)||1,gl=Math.hypot(...toGoal)||1;
      let bx=toBall[0]/bl+toGoal[0]/gl,bz=toBall[1]/bl+toGoal[1]/gl,n=Math.hypot(bx,bz)||1;
      let closeDistance=clamp(D(opponent.p,goal)*.34,3.2,10);
      targetX=goalX+d*clamp((opponent.p[0]-bx/n*closeDistance-goalX)*d,1.2,P.penaltyDepth*.72);
      targetZ=clamp(opponent.p[1]-bz/n*closeDistance,-P.penaltyHalfWidth*.72,P.penaltyHalfWidth*.72);
    }else if(ball&&Math.abs(ballX-goalX)<P.penaltyDepth+10){
      let vx=ball.v?.[0]||0,vz=ball.v?.[2]||0,speed=Math.hypot(vx,vz),lead=clamp(speed*.18,0,4.2);
      targetX=goalX+d*clamp(1.4+Math.max(0,(ballX-goalX)*d)*.12,1.4,5.4)+vx*lead*.015;
      targetZ=clamp(ballZ+vz*lead*.16,-P.goalHalfWidth*.82,P.goalHalfWidth*.82);
    }
    // The keeper may shade across the box, but never leaves the penalty area.
    let inward=(targetX-goalX)*d;targetX=goalX+d*clamp(inward,.7,P.penaltyDepth-.5);
    targetZ=clamp(targetZ,-P.penaltyHalfWidth*.82,P.penaltyHalfWidth*.82);
    return [targetX-p.p[0],targetZ-p.p[1]];
  }
  function saveChance(p,speed,depth){return clamp(.24+rating(p,'REF')*.003+rating(p,'DIV')*.0025+rating(p,'POS')*.0015-speed*.014-depth*.004,.18,.9)}
  return {step,smother,startDive,tickDive,protected:p=>(p?.keeperProtection||0)>0||!!p?.keeperState&&p.keeperState.phase!=='IDLE',movement,saveChance};
})();
