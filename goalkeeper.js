// Goalkeeper possession has a bounded lifetime independent of tackle cooldowns.
const GoalkeeperAI=(()=>{
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const protectedKeeper=p=>(p?.keeperProtection||0)>0||
    !!p?.keeperState&&p.keeperState.phase!=='IDLE';
  function choose(p,players,d){
    let mates=players.filter(q=>q.team===p.team&&q.id!==p.id&&!q.sentOff&&q.slot!==0);
    let opponents=players.filter(q=>q.team!==p.team&&!q.sentOff);
    let options=mates.map(q=>{
      let range=distance(p.p,q.p),space=Math.min(...opponents.map(v=>distance(v.p,q.p)),30);
      return {q,range,score:space*1.5-Math.abs(range-15)*.45+(q.p[0]-p.p[0])*d*.18};
    }).sort((a,b)=>b.score-a.score);
    let best=options[0];
    if(!best)return {kind:'punt',target:[p.p[0]+d*32,p.p[1]*.4],id:null};
    let kind=best.range<13?'roll':best.range<26?'throw':'punt';
    return {kind,target:[best.q.p[0]+best.q.v[0]*.25,best.q.p[1]+best.q.v[1]*.25],id:best.q.id};
  }
  function step(p,ball,players,d,now,release){
    if(p.slot!==0||p.sentOff||ball.owner!==p.id){
      if(p.keeperState)p.keeperState={phase:'IDLE'};return false;
    }
    let s=p.keeperState;
    if(!s||s.phase==='IDLE'){
      s=p.keeperState={phase:'CAUGHT',since:now,releaseAt:now+2.7+(p.id%5)*.2};
      p.action='dive';p.act=.65;
    }
    if(s.phase==='CAUGHT'&&now-s.since>=.18)s.phase='HOLDING_MAX_TIMER';
    if(s.phase==='HOLDING_MAX_TIMER'&&now>=s.releaseAt-.42){
      s.phase='DISTRIBUTING';s.delivery=choose(p,players,d);
      p.action='keeperThrow';p.act=.42;p.tackle=null;
    }
    if(s.phase==='DISTRIBUTING'&&now>=s.releaseAt){
      release(p,s.delivery);p.keeperState={phase:'IDLE'};return false;
    }
    return true;
  }
  function movement(p,players,d){
    // Step away from the nearest presser, staying on the goal side inside the area.
    let rival=players.filter(q=>q.team!==p.team&&!q.sentOff)
      .sort((a,b)=>distance(a.p,p.p)-distance(b.p,p.p))[0];
    let dx=rival?p.p[0]-rival.p[0]:0,dz=rival?p.p[1]-rival.p[1]:0,l=Math.hypot(dx,dz)||1;
    let target=[clamp(p.p[0]+dx/l*3,-50,50),clamp(p.p[1]+dz/l*3,-18,18)];
    target[0]=d>0?clamp(target[0],-51,-37):clamp(target[0],37,51);
    return [target[0]-p.p[0],target[1]-p.p[1]];
  }
  return {step,protected:protectedKeeper,movement};
})();
