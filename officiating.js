const MatchOfficials=(()=>{
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function create(){
    return {id:-1,team:0,slot:1,official:true,roster:{name:'Referee',number:0,heightCm:184},
      appearance:{skinToneHex:'#b97e56',hairStyle:'buzz',hairColorHex:'#30251c',build:'athletic',sleeveStyle:'short'},
      p:[-6,9],v:[0,0],yaw:0,phase:0,turn:0,joints:[],action:'',act:0};
  }
  function step(ref,ball,players,dt){
    ref.act=Math.max(0,ref.act-dt);if(!ref.act)ref.action='';
    let b=[ball.p[0],ball.p[2]],side=b[1]>0?-1:1;
    let target=[clamp(b[0]-side*7,-47,47),clamp(b[1]+side*9,-29,29)];
    for(let p of players){
      if(p.sentOff)continue;
      let dx=target[0]-p.p[0],dz=target[1]-p.p[1],l=Math.hypot(dx,dz);
      if(l<3&&l>.01){target[0]+=dx/l*(3-l);target[1]+=dz/l*(3-l)}
    }
    target=[clamp(target[0],-49,49),clamp(target[1],-31,31)];
    let dx=target[0]-ref.p[0],dz=target[1]-ref.p[1],l=Math.hypot(dx,dz),s=Math.min(5.5,l*1.7);
    let v=[dx/(l||1)*s,dz/(l||1)*s],old=ref.yaw;
    for(let i=0;i<2;i++){ref.v[i]+=(v[i]-ref.v[i])*Math.min(1,dt*4);ref.p[i]+=ref.v[i]*dt}
    if(l>.2){let want=Math.atan2(dx,dz);ref.yaw+=clamp(Math.atan2(Math.sin(want-old),Math.cos(want-old)),-dt*5,dt*5)}
    ref.turn=Math.atan2(Math.sin(ref.yaw-old),Math.cos(ref.yaw-old))/dt;
    ref.phase+=Math.hypot(...ref.v)*dt*2.5;
  }
  function assess(p,q,ball,kind,lastMan=false){
    let b=[ball.p[0],ball.p[2]],pBall=dist(p.p,b),qBall=dist(q.p,b),contactDelta=pBall-qBall,ballFirst=contactDelta<-.15;
    let toward=[p.p[0]-q.p[0],p.p[1]-q.p[1]];
    let behind=toward[0]*Math.sin(q.yaw)+toward[1]*Math.cos(q.yaw)<-.42;
    let relative=Math.hypot((p.v?.[0]||0)-(q.v?.[0]||0),(p.v?.[1]||0)-(q.v?.[1]||0));
    let speed=Math.hypot(...p.v),late=kind==='slide'&&pBall>1.1;
    let heavy=kind==='body'&&relative>6.5;
    if(ballFirst&&!heavy)return {foul:false,ballFirst};
    let foul=behind||late||heavy;
    let dogso=foul&&!!lastMan&&behind&&relative>4.8;
    let red=foul&&(dogso||(kind==='slide'&&behind&&speed>7.3)||
      (kind==='body'&&behind&&speed>7.7));
    return {foul,ballFirst,contactDelta,relativeSpeed:relative,dogso,severity:red?'red':foul?'yellow':null,
      reason:dogso?'DOGSO · Last defender':late?'Late challenge':behind?'Challenge from behind':'Reckless contact'};
  }
  function discipline(p,severity){
    if(severity==='red'){p.sentOff=true;return 'red'}
    p.yellows=(p.yellows||0)+1;
    if(p.yellows>=2){p.sentOff=true;return 'red'}
    return 'yellow';
  }
  let audio=null;
  function whistle(){
    try{
      let AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)return;
      audio=audio||new AC();if(audio.state==='suspended')audio.resume().catch(()=>{});
      let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
      o.type='sine';o.frequency.setValueAtTime(1850,t);o.frequency.linearRampToValueAtTime(2350,t+.09);
      o.frequency.linearRampToValueAtTime(1750,t+.24);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.055,t+.025);
      g.gain.exponentialRampToValueAtTime(.0001,t+.27);
      o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.28);
    }catch(e){}
  }
  function call(kind,text){
    let el=document.getElementById('ref-call');el.dataset.kind=kind;el.hidden=false;
    document.getElementById('ref-text').textContent=text;
  }
  function clear(){document.getElementById('ref-call').hidden=true}
  return {create,step,assess,discipline,whistle,call,clear};
})();
