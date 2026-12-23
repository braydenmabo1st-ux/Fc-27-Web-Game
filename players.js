// Stable render-only placeholders for profiles without appearance references.
globalThis.resolveRenderAppearance=(()=>{
  const cache=new WeakMap();
  const placeholder=Object.freeze({source:'unverified placeholder',skinToneHex:'#b98d70',hairColorHex:'#39281e',facialHairColorHex:'#39281e',hairStyle:'short_textured',facialHair:'none'});
  return (player,fallback)=>{
    let a=player?.likeness?.appearance||player?.appearance||fallback;
    if(!a)return placeholder;
    if(a.source!=='unverified neutral'||a.skinToneHex!=='#aaa49e')return a;
    if(!cache.has(a))cache.set(a,Object.freeze({...a,...placeholder}));
    return cache.get(a);
  };
})();
// Live joint hierarchy and individual materials for the anatomical footballer meshes.
const PlayerModels=(()=>{
  const {mm,model,draw,shadow,createTexture,releaseTexture,cameraDistance}=Engine, {meshes}=FootballerRig;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  let materials=new WeakMap(),instances=new WeakMap();
  const textures=new Map();
  const striped=new Set(['BOU','NEW','ATM','ATH','RAY','BVB','B04','FCA','M05','SCF','HSV']);
  const material=(color,surface,roughness,metalness=0,texture=null)=>
    Object.freeze({color,surface,roughness,metalness,texture});
  function jerseyMap(p,team,color){
    if(p.official||typeof document.createElement!=='function')return null;
    let name=(p.roster.shirtName||p.roster.name.split(' ').at(-1)).toUpperCase();
    let key=[team.id,color,team.trim,name,p.roster.number].join('|');
    if(textures.has(key))return textures.get(key);
    let canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    let c=canvas.getContext('2d');if(!c)return null;
    c.fillStyle=color;c.fillRect(0,0,256,256);
    // Woven fabric and a subtle panel gradient.
    let grad=c.createLinearGradient(0,0,256,0);
    grad.addColorStop(0,'#00000020');grad.addColorStop(.25,'#ffffff12');
    grad.addColorStop(.5,'#00000020');grad.addColorStop(.75,'#ffffff12');grad.addColorStop(1,'#00000020');
    c.fillStyle=grad;c.fillRect(0,0,256,256);
    if(striped.has(team.id)){
      c.globalAlpha=.72;c.fillStyle=team.trim;
      for(let x=0;x<256;x+=32)c.fillRect(x+4,0,12,256);
      c.globalAlpha=1;
    }
    c.fillStyle='#0000000d';
    for(let y=0;y<256;y+=3)c.fillRect(0,y,256,1);
    c.fillStyle=team.trim;c.fillRect(0,0,256,5);
    c.globalAlpha=.65;c.fillRect(0,9,256,2);c.globalAlpha=1;
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=team.trim;
    c.font='bold 19px Arial';c.fillText(name,64,49,62);
    c.font='900 72px Arial';c.fillText(String(p.roster.number),64,124,65);
    // Front crest and sponsor area, opposite the back panel.
    c.fillStyle=team.trim;c.beginPath();c.moveTo(181,39);c.lineTo(195,39);
    c.lineTo(194,53);c.lineTo(188,59);c.lineTo(182,53);c.closePath();c.fill();
    c.fillStyle=color;c.fillRect(185,43,6,5);
    c.fillStyle=team.trim;c.font='bold 20px Arial';
    c.fillText(team.id||'',192,104,66);
    let tex=createTexture(canvas);textures.set(key,tex);return tex;
  }
  function getMaterials(p,team){
    let a=p.appearance;
    if(!a||!a.skinToneHex||!a.hairColorHex)throw Error('Missing appearance for '+p.roster.name);
    let color=p.slot===0&&!p.official?(p.team===0?'#e9a53e':'#46ad79'):team.color;
    let key=[color,team.trim,team.short,team.id].join('|'),m=materials.get(p);
    if(m&&m.key===key&&m.appearance===a)return m;
    // Each entity owns its material instances. Shared geometry and read-only textures are safe.
    let blend=(x,y,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(x.slice(i,i+2),16)*(1-t)+parseInt(y.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
    m={key,appearance:a,skin:material(a.skinToneHex,4,.66),hair:material(a.hairColorHex,3,.84),
      fade:material(a.skinToneHex,10,.76),facialHair:material(a.facialHairColorHex||a.hairColorHex,3,.86),
      stubble:material(blend(a.skinToneHex,a.hairColorHex,.38),3,.87),
      kit:material(color,1,.88,0,jerseyMap(p,team,color)),cloth:material(color,1,.88),trim:material(team.trim,1,.84),
      shorts:material(team.short,1,.86),sock:material(color,1,.87),
      boot:material(a.bootColorHex||'#dce0d7',2,.32,.06),sole:material('#252b2c',2,.55,.08),
      lace:material('#e6e8dc',1,.82),eyes:material('#e1d7ca',4,.62),
      iris:material(a.eyeColorHex||'#493528',3,.47),pupil:material('#171716',3,.48),
      glint:material('#fff4df',3,.28),lip:material('#92584a',4,.78),
      glove:material('#e5e6d6',2,.56)};
    materials.set(p,m);return m;
  }
  function drawRig(p,team,controlled,time,lod,showIndicator){
    let a=resolveRenderAppearance(p.roster,p.appearance);
    if(p.appearance!==a)p.appearance=a;
    let m=getMaterials(p,team),build=a.build||'athletic';
    let h=clamp((p.roster.heightCm||183)/183,.82,1.15);
    let bmi=p.roster.weightKg&&p.roster.heightCm?p.roster.weightKg/(p.roster.heightCm/100)**2:22.5;
    let width=clamp((build==='stocky'?1.08:build==='lean'?.94:build==='tall'?.97:1)*
      Math.sqrt(bmi/22.5),.88,1.17);
    let speed=Math.hypot(...p.v),gait=clamp(speed/5.5,0,1),wave=Math.sin(p.phase*1.5);
    let pulse=d=>Math.sin(clamp(p.act/d,0,1)*Math.PI);
    let kick=p.action==='kick'?pulse(.48):0,wind=p.action==='windup'?pulse(.28):0,skill=p.action==='skill'?pulse(.38):0;
    let skillTurn=p.skillMove==='Roulette'?.2:p.skillMove==='Elastico'?-.18:p.skillMove==='Body Feint'?.12:0;
    let slide=p.action==='slide'?pulse(.8):0,dive=p.action==='dive'?pulse(p.diveDuration||.72):0,hop=p.action==='keeperHop'?pulse(.34):0;
    let stand=p.action==='stand'?pulse(.48):0,cheer=p.action==='celebrate'?1:0;
    let [x,z]=p.p,close=cameraDistance([x,1,z])<20;
    if(showIndicator)shadow(model([x+.45,.035,z-.35],[0,2.23,0],[.37+slide*.3,.012,.94]));
    if(showIndicator&&(p.id===controlled||p.run?.until>time)){
      draw('ring',model([x,.052,z],[0,0,0],[p.id===controlled?.65:.49,1,p.id===controlled?.65:.49]),p.id===controlled?'#c3ff4d':'#80cfff');
      if(p.id===controlled)draw('oct',model([x,2.13*h,z],[0,.78,0],[.10,.14,.10]),'#c3ff4d');
    }
    if(globalThis.ModelBridge?.submit(p,team,lod))return 0;
    let diveSide=(p.diveSide||1),diveArmSide=Math.sign(-Math.sin(p.yaw)*diveSide)||1;
    let diveAir=dive,diveLaunch=diveAir*(p.diveHigh?.78:.55);
    let root=model([x,(.97-slide*.57+diveLaunch*.25+hop*.10)*h,z+diveSide*diveAir*.12],
      [gait*.12-slide*1.12+stand*.19-kick*.12+wind*.07-skill*.06-diveAir*.15,p.yaw,slide*.12+diveArmSide*diveAir*1.24+skill*(.08+skillTurn)],
      [h*width,h,h*width]);
    const joint=(parent,pos,rot=[0,0,0],scale=[1,1,1])=>mm(parent,model(pos,rot,scale));
    let face=p.roster.likeness?.face||null;
    function part(parent,key,mat,pos=[0,0,0],rot=[0,0,0],scale=[1,1,1]){
      draw(FootballerRig.meshFor(key,face,lod),joint(parent,pos,rot,scale),mat.color,mat.surface,
        mat.surface===10?a.hairColorHex:mat.color,mat);
    }
    let torso=joint(root,[0,0,0],[Math.sin(time*2.2+p.id)*.012+Math.sin(p.phase*3)*.025,0,clamp(-(p.turn||0)*.016,-.12,.12)]);
    part(root,'hips',m.shorts);
    part(torso,'torso',m.kit);
    part(torso,'neck',m.skin,[0,.565,0]);
    part(torso,'collar',m.trim,[0,.578,0]);
    if(team.collarStyle==='v')part(torso,'vCollar',m.trim);
    if(team.collarStyle==='polo')part(torso,'poloFlap',m.trim);
    let head=joint(torso,[0,.615,0],[gait*.025,clamp(-(p.turn||0)*.008,-.08,.08),0],[1/width,1,1/width]);
    part(head,'head',m.skin);part(head,'ears',m.skin);
    let fine=lod==='high'||close;
    if(fine){
      part(head,'eyes',m.eyes);part(head,'iris',m.iris);
      part(head,'pupils',m.pupil);part(head,'glints',m.glint);
      part(head,'brows',m.hair);part(head,'lids',m.skin);part(head,'nostrils',m.lip);
      part(head,'mouth',m.lip);part(head,'upperLip',m.lip);part(head,'lowerLip',m.lip);
    }
    let beard=a.facialHair||'none';
    if(beard==='goatee')part(head,'goatee',m.facialHair);
    else if(beard==='mustache')part(head,'mustache',m.facialHair);
    else if(beard!=='none'){
      part(head,beard==='full_beard'?'fullBeard':'beard',beard==='stubble'||beard==='heavy_stubble'?m.stubble:m.facialHair,
        [0,0,0],[0,0,0],[1,1,beard==='stubble'?1.01:1.035]);
      if(fine&&beard!=='stubble')part(head,'mustache',m.facialHair);
    }
    let aliases={short_textured:'textured_crop',fade:'low_fade',dreadlocks:'locs_long',braids:'box_braids',long_curly:'long_wavy'};
    let style=aliases[a.hairStyle]||a.hairStyle||'none';
    if(style==='bald')style='none';
    if(meshes['hair:'+style]){
      part(head,'hair:'+style,style.includes('fade')||style==='buzz'?m.fade:m.hair);
      if(['bun','man_bun','top_knot'].includes(style))part(head,'bun',m.hair,style==='top_knot'?[0,.12,.035]:[0,0,0]);
      if(['long','long_wavy','ponytail','mullet'].includes(style))part(head,'longHair',m.hair);
      if(['locs','locs_short','locs_long'].includes(style))part(head,'locks',m.hair,[0,0,0],[0,0,0],style==='locs_short'?[1,.62,1]:[1,1,1]);
      if(style==='box_braids')part(head,'braids',m.hair);
      if(style==='cornrows'){if(fine)part(head,'cornrowTracks',m.hair);part(head,'braids',m.hair)}
      if(style==='ponytail')part(head,'bun',m.hair,[0,-.08,-.045],[0,0,0],[.85,1.5,.85]);
      if(style==='curtains')part(head,'curtainsLocks',m.hair);
      if(['textured_crop','french_crop','side_part'].includes(style)&&fine)part(head,'hairStrands',m.hair);
      if(['curly','curly_top','afro','long_wavy'].includes(style)&&fine)part(head,'curlTufts',m.hair);
      if(['slick_back','side_part'].includes(style)&&fine)part(head,'combedRidges',m.hair);
      if(style==='headband')part(head,'headband',m.trim);
    }
    let accessories=new Set((a.accessories||[]).map(v=>String(v).toLowerCase().replace(/[ -]/g,'_')));
    if(accessories.has('headband')&&style!=='headband')part(head,'headband',m.trim);
    let joints=[];
    for(let s of [-1,1]){
      let swing=s*wave*gait*.83-kick*(s===1?1.65:0)+wind*(s===1?.7:0)-stand*(s===1?.9:0)-slide*.55+diveAir*(s===diveArmSide?-.38:.2)+skill*((s===1?.72:-.34)+(s===1?1:-1)*skillTurn);
      let hip=joint(root,[s*.096,-.015,0],[swing,0,s*.018]);
      part(hip,'thigh',m.skin);part(hip,'shorts',m.shorts);
      let bend=.10+gait*Math.max(0,s*wave)*.89+kick*.12+slide*.34+diveAir*(s===diveArmSide?.26:.55);
      let knee=joint(hip,[0,-.455,0],[bend,0,0]);
      part(knee,'shin',m.skin);
      if(accessories.has('knee_sleeve')&&s===1)part(knee,'kneeSleeve',m.cloth);
      let low=accessories.has('low_socks')||(!accessories.has('high_socks')&&a.sockStyle==='low');
      part(knee,'sock',m.sock,low?[0,-.055,0]:[0,0,0],[0,0,0],low?[.96,.87,.96]:[1,1,1]);
      part(knee,'sockBand',m.trim,[0,low?-.18:-.08,0]);
      let ankle=joint(knee,[0,-.42,0],[-gait*s*wave*.15,0,0]);
      part(ankle,'boot',m.boot);part(ankle,'sole',m.sole);
      if(fine){part(ankle,'laces',m.lace);part(ankle,'studs',m.sole)}
      let arm=-s*wave*gait*.68+skill*(s===1?.6:-.2),signal=p.official&&p.action==='signal'&&s===1;
      let throwArm=p.action==='keeperThrow'&&s===1?pulse(.48)*2.1:0;
      let reach=(p.diveHigh?-.48:.14)*diveAir;
      let diveReach=diveAir*(s===diveArmSide?(p.diveHigh?1.48:1.12):.34);
      let shoulder=joint(torso,[s*.205,.485,0],[arm+reach-throwArm,0,s*(.14+cheer*2.1+(signal?2.7:0))+diveReach]);
      let long=a.sleeveStyle==='long';
      part(shoulder,'upperArm',long?m.cloth:m.skin);part(shoulder,'sleeve',m.cloth);
      part(shoulder,'sleeveEdge',m.trim);
      if(accessories.has('captain_armband')&&s===-1)part(shoulder,'armband',m.trim);
      let elbow=joint(shoulder,[0,-.31,0],[-.48-gait*.15+diveAir*.72,0,0]);
      part(elbow,'forearm',long?m.cloth:m.skin);
      if(accessories.has('wrist_tape'))part(elbow,'wristBand',m.lace,[0,-.27,0]);
      let hand=joint(elbow,[0,-.285,0],[.05,0,0],[s<0?-1:1,1,1]);
      if((p.slot===0&&!p.official)||accessories.has('gk_gloves'))part(hand,'hand',m.glove,[0,0,0],[0,0,0],[1.17,1.15,1.18]);
      else part(hand,'hand',m.skin);
      if(accessories.has('finger_tape')&&s===1)part(hand,'fingerTape',m.lace,[-.008,0,.003]);
      if(signal)draw('box',joint(hand,[0,-.10,.015],[0,0,0],[.07,.10,.012]),p.cardColor||'#f8d335');
      if(Array.isArray(p.rigAudit))p.rigAudit.push({side:s,hip:swing,knee:bend,ankle:-gait*s*wave*.15,shoulder:arm+diveAir*.5-throwArm,elbow:-.48-gait*.15+diveAir*.72});
      joints.push(swing,bend,arm);
    }
    let change=joints.reduce((sum,v,i)=>sum+Math.abs(v-(p.joints[i]||0)),0);
    p.joints=joints;return change;
  }
  // One factory drives match bodies and high-detail previews. The renderer owns
  // its materials and pose. Geometry and immutable kit textures may be shared.
  function createRig(playerData,teamKit,options={}){
    let lod=options.lod||'match';
    if(!['high','match'].includes(lod))throw Error('Unknown player rig LOD '+lod);
    if(!playerData||!teamKit)throw Error('Player data and team kit are required');
    let kit=teamKit,pose={id:-1,team:0,slot:playerData.pos==='GK'?0:1,roster:playerData,
      appearance:playerData.appearance,p:[0,0],v:[0,0],yaw:0,phase:0,turn:0,joints:[],action:'',act:0};
    let disposed=false;
    return {
      playerData,likenessKey:playerData.likenessKey||null,lod,
      setPose(next){
        if(disposed)throw Error('Player rig disposed');
        if(next.roster!==playerData)throw Error('Player rig identity mismatch');
        pose=next;return this;
      },
      setTeamKit(next){kit=next;return this},
      render(controlled=null,time=0){
        if(disposed)throw Error('Player rig disposed');
        return drawRig(pose,kit,controlled,time,lod,options.showIndicator??lod==='match');
      },
      dispose(){materials.delete(pose);disposed=true}
    };
  }
  function render(p,team,controlled,time){
    let rig=instances.get(p);
    if(!rig||rig.playerData!==p.roster){
      if(rig)rig.dispose();
      rig=createRig(p.roster,team,{lod:'match'});instances.set(p,rig);
    }
    return rig.setTeamKit(team).setPose(p).render(controlled,time);
  }
  function inspect(p){
    let m=materials.get(p);if(!m)return null;
    return {playerId:p.playerId,likenessKey:p.roster.likenessKey,number:p.roster.number,name:p.roster.name,
      appearance:p.appearance,skin:m.skin,hair:m.hair,kit:m.kit,joints:[...p.joints]};
  }
  function reset(){
    for(let tex of textures.values())releaseTexture(tex);
    textures.clear();materials=new WeakMap();instances=new WeakMap();FootballerRig.clearMorphs();
  }
  return {render,inspect,reset,createRig};
})();
function createPlayerRig(playerData,teamKit,options={}){
  return PlayerModels.createRig(playerData,teamKit,options);
}
