// The inspector and match share these ordered selections. Source data stays immutable.
const SquadManager=(()=>{
  const selections=new Map();
  function entries(club){
    if(!ROSTERS[club])throw Error('Unknown team '+club);
    if(!selections.has(club)){
      let team=ROSTERS[club];
      let list=team.players.map((player,index)=>Object.freeze({
        playerId:player.id,
        player,appearance:player.appearance,number:player.number,name:player.name,position:player.pos
      }));
      if(new Set(list.map(p=>p.playerId)).size!==list.length)throw Error('Duplicate player ID in '+team.name);
      selections.set(club,list);
    }
    return selections.get(club);
  }
  function get(club){
    return entries(club).map(e=>e.player);
  }
  function snapshot(club){
    let team=ROSTERS[club],list=entries(club);
    if(list.length<11||list[0].position!=='GK')throw Error('Invalid starting XI for '+team.name);
    return Object.freeze({club,teamId:team.id,shape:team.shape,
      xi:Object.freeze(list.slice(0,11).map((e,slot)=>Object.freeze({...e,slot}))),
      bench:Object.freeze(list.slice(11).map((e,index)=>Object.freeze({...e,slot:index+11})))});
  }
  function verify(snapshot,entities,offset){
    let selected=entries(snapshot.club);
    if(entities.length!==11||snapshot.xi.length!==11)throw Error('Incomplete XI for '+snapshot.teamId);
    return snapshot.xi.map((e,i)=>{
      let p=entities[i],expected=selected[i];
      if(e.playerId!==expected.playerId||e.number!==expected.number||
         p.id!==offset+i||p.playerId!==e.playerId||p.roster!==e.player||
         p.appearance!==e.appearance||p.roster.number!==e.number||p.position!==e.position||p.slot!==i)
        throw Error('Kickoff lineup mismatch for '+snapshot.teamId+' at slot '+i);
      return {slot:i,id:e.playerId,number:e.number,name:e.name,position:e.position};
    });
  }
  function valid(club,a,b){
    let list=entries(club);
    return a>=0&&b>=0&&a<list.length&&b<list.length&&a!==b&&(a<11)!==(b<11)&&
      (list[a].position==='GK')===(list[b].position==='GK');
  }
  function swap(club,a,b){
    if(!valid(club,a,b))return false;
    let list=entries(club);[list[a],list[b]]=[list[b],list[a]];return true;
  }
  function ratings(club){
    let xi=get(club).slice(0,11);
    let forwards=xi.filter(p=>['ST','CF','LW','RW','LF','RF'].includes(p.pos));
    let mids=xi.filter(p=>['CM','CDM','CAM','LM','RM'].includes(p.pos));
    let backs=xi.filter(p=>['CB','LB','RB','LWB','RWB'].includes(p.pos));
    let avg=(list,k)=>{let group=list.length?list:xi;return Math.round(group.reduce((s,p)=>s+p.ratings[k],0)/group.length)};
    return [avg(forwards,'SHO'),avg(mids,'PAS'),avg(backs,'DEF'),Math.round(xi.reduce((s,p)=>s+p.overall,0)/xi.length)];
  }
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function view(club,side,selected,pending){
    let team=ROSTERS[club],list=get(club),p=list[selected],shape=team.shape;
    let pitch=shape.map(([x,z],i)=>{
      let q=list[i],left=50+z/68*85,top=90-(x+49)/80*78;
      return '<button class="pitch-player '+(i===selected?'selected ':'')+(i===pending?'pending':'')+
        '" style="left:'+left+'%;top:'+top+'%" data-cmd="inspect'+i+'"><b>'+q.number+'</b><span>'+esc(q.name)+'</span><small>'+q.overall+'</small></button>';
    }).join('');
    let subs=list.slice(11).map((q,i)=>'<button class="sub-row '+(selected===i+11?'selected':'')+
      '" data-cmd="inspect'+(i+11)+'"><b>'+q.number+'</b><span>'+esc(q.name)+'<small>'+q.pos+' · '+q.overall+' OVR</small></span></button>').join('');
    let stats=Object.entries(p.ratings).filter(([k,v])=>typeof v==='number');
    if(p.pos==='GK'&&p.ratings.GK)stats=Object.entries(p.ratings.GK);
    let can=pending!==null&&valid(club,pending,selected);
    return '<section class="panel squad-panel"><div class="eyebrow">SQUAD INSPECTOR · '+side+'</div>'+
      '<div class="row between"><h2>'+esc(team.name)+'</h2><b>'+team.formation+'</b></div>'+
      '<div class="squad-grid"><div><div class="mini-pitch" style="--squad-kit:'+team.color+'">'+pitch+'</div></div>'+
      '<div class="squad-detail"><h3>Substitutes</h3><div class="sub-list">'+subs+'</div>'+
      '<div class="player-detail"><div class="eyebrow">PLAYER DETAILS</div><h3>'+p.number+' · '+esc(p.name)+'</h3>'+
      '<p>'+p.pos+' · '+p.overall+' OVR'+(p.heightCm?' · '+p.heightCm+' cm':'')+'</p>'+
      '<div class="squad-styles">'+PlayStyles.list(p).map(n=>PlayStyles.badge(n,PlayStyles.isPlus(p,n))).join('')+'</div><div class="stat-chips">'+stats.map(([k,v])=>'<span><b>'+v+'</b> '+esc(k.toUpperCase())+'</span>').join('')+'</div></div></div></div>'+
      '<div class="row between"><button data-cmd="squadback">← Back</button><button data-cmd="showcase">View 3D likeness</button>'+
      (pending===null?'<button class="primary" data-cmd="markswap">Mark for swap</button>':
      '<span class="hint">'+(can?'Ready to swap':'Select a '+(pending<11?'substitute':'starter')+' with matching GK status')+'</span>'+
      '<button data-cmd="doswap" '+(can?'class="primary"':'disabled')+'>Confirm swap</button><button data-cmd="cancelswap">Cancel</button>')+
      '</div></section>';
  }
  return {get,valid,swap,view,ratings,snapshot,verify,invalidate(club){selections.delete(club)}};
})();
