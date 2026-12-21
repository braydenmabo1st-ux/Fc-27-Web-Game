// Screen-projected indicators, pooled independently of the simulation.
globalThis.PlayStylePopups=(()=>{
  const active=new Map(),last=new Map(),pool=[],limit=12,life=1.25;
  let layer=null,clock=0,resolvePlayer=()=>null;
  function root(){
    if(!layer){layer=document.createElement('div');layer.id='playstyle-popups';layer.setAttribute('aria-hidden','true');document.body.appendChild(layer)}
    return layer;
  }
  function release(id){let p=active.get(id);if(!p)return;p.node.hidden=true;pool.push(p.node);active.delete(id)}
  function trigger(playerId,style,isPlus,time,player=null){
    let id=typeof style==='string'?(FC27_PLAYSTYLES[style]?.id||PlayStyles.resolve(style)):null;
    if(!isPlus||!id||!PlayStyles.isPlus(player||resolvePlayer(playerId),id)||!Number.isFinite(time)||typeof document.createElement!=='function')return false;
    if(time<clock){reset()}
    let key=playerId+':'+id;
    if(time<(last.get(key)??-Infinity)+1.8)return false;
    last.set(key,time);release(playerId);
    if(active.size>=limit){let oldest=[...active].sort((a,b)=>a[1].time-b[1].time)[0];release(oldest[0])}
    let node=pool.pop()||document.createElement('div');node.className='overhead-style'+(isPlus?' enhanced':'');
    node.innerHTML=PlayStyleIconRenderer.badge(id,isPlus,FC27_PLAYSTYLES[id].name);
    if(!node.parentNode)root().appendChild(node);node.hidden=false;
    active.set(playerId,{node,time,id,isPlus});return true;
  }
  function update(players,time,project,enabled=true){
    if(time<clock)reset();clock=time;
    if(!enabled){for(let id of [...active.keys()])release(id);return}
    let byId=new Map(players.map(p=>[p.id,p]));
    for(let [id,item] of active){
      let age=time-item.time,p=byId.get(id);
      if(age<0||age>=life||!p||p.sentOff){release(id);continue}
      // GLB head height in pitch coordinates, matching the player name tag.
      let anchor=globalThis.ModelBridge?.headAnchor(id)||[p.p[0],2.42*(p.roster.heightCm||183)/183,p.p[1]];
      let q=project(anchor);
      if(!q?.visible){item.node.hidden=true;continue}
      let w=document.documentElement.clientWidth,h=document.documentElement.clientHeight;
      let scale=age<.18?.55+.45*(1-(1-age/.18)**3):1;
      let fade=Math.min(1,(life-age)/.32);
      item.node.hidden=false;item.node.style.left=Math.max(28,Math.min(w-28,q.x))+'px';
      item.node.style.top=Math.max(30,Math.min(h-30,q.y-52))+'px';
      item.node.style.transform='translate(-50%,-50%) scale('+scale+')';
      item.node.style.opacity=String(fade);
    }
    if(last.size>512)for(let [key,t] of last)if(time-t>10||time<t)last.delete(key);
  }
  function reset(){for(let id of [...active.keys()])release(id);last.clear();clock=0}
  return {trigger,update,reset,setPlayerResolver(fn){resolvePlayer=typeof fn==='function'?fn:()=>null},get clock(){return clock},get count(){return active.size}};
})();
globalThis.triggerPlayStylePopup=(playerId,playstyleId,isPlus=false,time=PlayStylePopups.clock||0)=>
  PlayStylePopups.trigger(playerId,playstyleId,isPlus,time);
