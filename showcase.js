// High-detail portrait and full-body preview using the same rig as the match.
const PlayerShowcase=(()=>{
  let current=null,angle=0,face=false,spin=false,clock=0,dragX=null,lightOverride=null,detail='high';
  const $=id=>document.getElementById(id);
  function open(player,kit,card=null){
    if(!player||!kit)return false;
    close();
    $('showcase').classList.toggle('showcase--future-stars',globalThis.CardArt?.theme(card)==='future-stars');
    detail='high';lightOverride=null;
    let rig=createPlayerRig(player,kit,{lod:detail,showIndicator:false});
    let pose={id:-2,team:0,slot:player.pos==='GK'?0:1,roster:player,appearance:player.appearance,
      p:[0,0],v:[0,0],yaw:0,phase:0,turn:0,joints:[],action:'',act:0};
    rig.setPose(pose);current={player,kit,rig,pose};angle=0;face=false;spin=false;clock=0;
    $('showcase-name').textContent=player.name+' · #'+player.number;
    $('showcase-meta').textContent=(globalThis.CardArt?.theme(card)==='future-stars'?'FUTURE STARS · ':'')+(player.pos||'')+' · '+(player.overall||'')+' OVR · '+
      (player.likeness?.faceStatus==='artist guide'?'Artist-guided profile':'Procedural profile');
    $('showcase-styles').innerHTML=PlayStyles.list(player).map(s=>
      '<span title="'+s+'">'+PlayStyles.badge(s,PlayStyles.isPlus(player,s))+'<small>'+s+'</small></span>').join('');
    let debug=globalThis.ModelBridge?.describe(player,kit)||{};
    $('showcase-debug').textContent=JSON.stringify(debug,null,2);
    console.info('Inspector identity',debug);
    $('showcase').hidden=false;document.body.classList.toggle('showcasing',true);update();return true;
  }
  function close(){
    if(current)current.rig.dispose();current=null;
    $('showcase').classList.remove('showcase--future-stars');$('showcase').hidden=true;document.body.classList.toggle('showcasing',false);dragX=null;
  }
  function update(){
    $('showcase-view').textContent=face?'Full body':'Face close-up';
    $('showcase-spin').textContent=spin?'Stop rotation':'Auto rotate';
  }
  function action(cmd){
    if(cmd==='close')close();
    else if(cmd==='left')angle-=Math.PI/6;
    else if(cmd==='right')angle+=Math.PI/6;
    else if(cmd==='view')face=!face;
    else if(cmd==='spin')spin=!spin;
    else if(cmd==='light')lightOverride=lightOverride===null?true:!lightOverride;
    else if(cmd==='lod'&&current){
      detail=detail==='high'?'match':'high';current.rig.dispose();
      current.rig=createPlayerRig(current.player,current.kit,{lod:detail,showIndicator:false});current.rig.setPose(current.pose);
    }
    update();
  }
  function key(e){
    if(!current)return false;
    let map={Escape:'close',Tab:'close',KeyV:'close',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
      KeyF:'view',Enter:'view',Space:'spin'};
    if(map[e.code]){e.preventDefault();if(!e.repeat)action(map[e.code]);return true}
    return true;
  }
  function pad(x,edge){
    if(!current)return false;
    if(edge(1)||edge(9)||edge(11))action('close');
    else if(edge(0))action('view');
    else if(edge(4))action('left');
    else if(edge(5))action('right');
    else if(edge(14))action('left');
    else if(edge(15))action('right');
    else if(edge(3))action('spin');
    if(current&&Math.abs(x)>.15)current.stick=x;
    return true;
  }
  function render(dt,night){
    if(!current)return;
    clock+=dt;angle+=dt*((spin?.65:0)+(current.stick||0)*2);current.stick=0;
    current.pose.phase=clock;current.pose.yaw=0;
    // Orbit the camera around the same pose used by the match renderer.
    let d=face?1.15:3.45,y=face?1.65:1.00,offset=face?.24:.46;
    let sn=Math.sin(angle),cs=Math.cos(angle),right=[cs,0,-sn];
    let at=[right[0]*offset,y,right[2]*offset];
    let eye=[sn*d+at[0],y+(face?.04:.16),cs*d+at[2]];
    Engine.showcaseFrame(eye,at,lightOverride??night,clock);current.rig.render(null,clock);globalThis.ModelBridge?.flush();
  }
  function init(){
    $('showcase').addEventListener('click',e=>{let b=e.target.closest('[data-showcase]');if(b)action(b.dataset.showcase)});
    $('pitch').addEventListener('pointerdown',e=>{if(current){dragX=e.clientX;$('pitch').setPointerCapture?.(e.pointerId)}});
    $('pitch').addEventListener('pointermove',e=>{if(current&&dragX!==null){angle-=(e.clientX-dragX)*.008;dragX=e.clientX}});
    $('pitch').addEventListener('pointerup',()=>dragX=null);
  }
  return {open,close,action,key,pad,render,init,get active(){return !!current}};
})();
