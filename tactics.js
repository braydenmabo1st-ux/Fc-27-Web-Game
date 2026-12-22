// Tactical targets are refreshed at 8 Hz. Movement is integrated every physics tick.
const Tactics=(()=>{
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),len=v=>Math.hypot(...v),P=globalThis.PITCH_DIMENSIONS||{scale:1.4,halfLength:73.5,halfWidth:47.6,goalHalfWidth:5.124,penaltyDepth:23.1};
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],unit=v=>{let l=len(v)||1;return [v[0]/l,v[1]/l]};
  function segmentDistance(p,a,b){
    let d=sub(b,a),q=sub(p,a),t=clamp((q[0]*d[0]+q[1]*d[1])/(len(d)**2||1),0,1);
    return len(sub(p,[a[0]+t*d[0],a[1]+t*d[1]]));
  }
  function laneScore(p,from,to,opponents){
    return Math.min(12,...opponents.map(q=>segmentDistance(q.p,from,to))) - len(sub(p,to))*.025;
  }
  function run(p,ball,d,opponents,time,kind='trigger'){
    let side=Math.sign(p.p[1]-ball.p[2])||((p.id%2)?1:-1);
    let end=[clamp(p.p[0]+d*(kind==='give'?15:21)*P.scale,-P.halfLength+4,P.halfLength-4),clamp(p.p[1]+side*5*P.scale,-P.halfWidth+4,P.halfWidth-4)];
    return {until:time+(kind==='give'?2.5:3.2),end,side,kind};
  }
  function target(p,ctx){
    const {players,ball,dir,time,shape,defending}=ctx,d=dir(p.team);
    let opponents=players.filter(q=>!q.sentOff&&q.team!==p.team),mates=players.filter(q=>!q.sentOff&&q.team===p.team&&q.id!==p.id);
    let b=[ball.p[0],ball.p[2]],owner=ball.owner===null?null:players[ball.owner];
    let attack=owner?owner.team===p.team:true;
    let raw=shape[p.slot],base=[raw[0]*P.scale,raw[1]*P.scale],bx=base[0]*d,bz=base[1]*d;
    if(p.slot===0)return {p:[-d*(P.halfLength-2),clamp(b[1]*.68,-P.goalHalfWidth*.7,P.goalHalfWidth*.7)],speed:4,mode:'keeper'};
    if(owner?.id===p.id)return {p:[d*(P.halfLength-1),clamp(p.p[1]*.65,-P.halfWidth*.68,P.halfWidth*.68)],speed:6,mode:'carry'};
    let ranked=[...mates,p].filter(q=>q.slot!==0).sort((a,c)=>len(sub(a.p,b))-len(sub(c.p,b)));
    if(!owner&&ranked[0]?.id===p.id&&len(sub(p.p,b))<14)
      return {p:[clamp(b[0]+ball.v[0]*.12,-P.halfLength+2,P.halfLength-2),clamp(b[1]+ball.v[2]*.12,-P.halfWidth+2,P.halfWidth-2)],speed:6.4,mode:'collect'};
    if(attack&&p.run&&p.run.until>time){
      let end=p.run.end;
      // Keep an attacking runner onside until the pass is released.
      if(owner?.team===p.team){
        let line=opponents.map(q=>q.p[0]*d).sort((a,b)=>b-a)[1]??P.halfLength-2;
        end=[d*Math.min(end[0]*d,Math.max(b[0]*d,line)-.7),end[1]];
      }
      return {p:end,speed:7.5,mode:'run'};
    }
    // Compact lines move together. Wide forwards retain width in possession.
    let depth=clamp(b[0]*d*.38,-16,16),wide=clamp(b[1]*.24,-8,8);
    let tx=bx+d*depth,tz=bz+wide;
    if(attack){
      if(Math.abs(raw[1])>17&&raw[0]>-20)tz=clamp(bz+b[1]*.10,-P.halfWidth*.94,P.halfWidth*.94);
      else tz=clamp(tz,-P.halfWidth*.82,P.halfWidth*.82);
      if(owner&&len(sub(p.p,b))<25){
        let side=(p.id%2?1:-1),phase=Math.sin(time*.85+p.id*1.7);
        tx+=d*(phase*3+(base[0]>0?3:0));
        tz+=side*phase*2.5;
        if(b[0]*d>P.halfLength*.58&&raw[0]>0){
          tx=d*(P.halfLength*.82-(p.slot%3)*2.5*P.scale);
          tz=(p.id%2?1:-1)*(p.slot%3===0?12:5)*P.scale;
        }else{
          // Pick the clearer of two passing lanes, checking away from a marker.
          let opts=[-1,1].map(s=>[tx-d*2,tz+s*3.5]);
          opts.sort((a,c)=>laneScore(p.p,owner.p,c,opponents)-laneScore(p.p,owner.p,a,opponents));
          tz=opts[0][1];
        }
      }
    }else{
      // Zone first. Defenders stay goal-side and leave direct challenges to the user.
      let threat=opponents.filter(q=>q.slot!==0).sort((a,c)=>{
        let value=q=>q.p[0]*-d-len(sub(q.p,p.p))*.8;
        return value(c)-value(a);
      })[0];
      if(threat&&base[0]<0&&len(sub(threat.p,p.p))<16){
        tx=tx*.55+(threat.p[0]-d*2)*.45;tz=tz*.5+threat.p[1]*.5;
      }
      if(defending==='Balanced'&&ranked[0]?.id===p.id&&len(sub(p.p,b))<18){
        tx=tx*.4+(b[0]-d*2)*.6;tz=tz*.4+b[1]*.6;
      }
      if(raw[0]<-25){
        let lapse=Math.max(0,Math.sin(time*.55+p.id*2.1)-.65)*2*P.scale;
        tx=clamp(tx*d-lapse,-P.halfLength*.82,-P.halfLength*.3)*d;
      }
      tx=clamp(tx*d,-P.halfLength*.91,P.halfLength*.91)*d;
      tz=clamp(tz,-P.halfWidth*.91,P.halfWidth*.91);
    }
    if(attack&&owner){
      const position=String(p.position||'').toUpperCase();
      if(position==='LB'||position==='RB'){
        const flank=(position==='LB'?-1:1)*d;
        const winger=mates.filter(q=>{let pos=String(q.position||'').toUpperCase();return pos===(flank<0?'LW':'RW')}).sort((a,c)=>Math.abs(a.p[1]-p.p[1])-Math.abs(c.p[1]-p.p[1]))[0];
        const cutsInside=winger&&Math.abs(winger.p[1])<P.halfWidth*.34&&winger.p[0]*d>0;
        if(cutsInside){tx=d*Math.max(tx*d,P.halfLength*.45);tz=flank*P.halfWidth*.86;}
      }
      if(position==='CDM'){let fullback=mates.some(q=>['LB','RB'].includes(String(q.position||'').toUpperCase())&&q.p[0]*d>P.halfLength*.35);if(fullback){tx=d*Math.min(tx*d,P.halfLength*.12);tz*=.42;}}
      if(raw[0]<-22&&b[0]*d>P.halfLength*.52)tx=d*Math.max(tx*d,P.halfLength*.24);
    }
    return {p:[clamp(tx,-P.halfLength+3,P.halfLength-3),clamp(tz,-P.halfWidth+3,P.halfWidth-3)],speed:attack?5.2:4.8,mode:attack?'support':'cover'};
  }
  function steer(p,goal,players,dt){
    let delta=sub(goal.p,p.p),distance=len(delta),v=unit(delta),side=p.id%2?1:-1;
    // Steer tangentially around nearby bodies. The side remains stable through the turn.
    for(let q of players){
      if(q.sentOff||q.id===p.id)continue;
      let away=sub(p.p,q.p),l=len(away);
      if(l<3.1&&l>.01){
        let n=unit(away),strength=(3.1-l)/3.1;
        v[0]+=n[0]*strength*1.4-n[1]*side*strength*.75;
        v[1]+=n[1]*strength*1.4+n[0]*side*strength*.75;
      }
    }
    v=unit(v);
    let want=Math.atan2(v[0],v[1]),diff=Math.atan2(Math.sin(want-p.yaw),Math.cos(want-p.yaw));
    let yaw=p.yaw+clamp(diff,-dt*5.2,dt*5.2);
    let speed=goal.speed*clamp(distance/3,0,1)*(1-.48*Math.min(1,Math.abs(diff)/Math.PI));
    let desired=[Math.sin(yaw)*speed,Math.cos(yaw)*speed],rate=Math.min(1,dt*(speed>len(p.v)?3.6:5.5));
    return {yaw,v:p.v.map((x,i)=>x+(desired[i]-x)*rate)};
  }
  return {target,steer,run};
})();
