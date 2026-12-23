// Three.js shares the game's WebGL context and depth buffer. The native rig remains
// active until the GLB and its skeleton are ready.
globalThis.ModelBridge=(()=>{
  let panelInfo;
  let T,clone,template,renderer,scene,camera,details,kitPanels,units=1,baseY=0,ready=false,failed=false;
  const rigs=new Map(),queue=new Map(),pending=new Map(),maps=new Map(),surfaceLevels=new Map();
  let buildScheduled=false,frameNumber=0;
  const yieldFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
  function scheduleBuild(){
    if(buildScheduled||!pending.size||!ready)return;buildScheduled=true;
    let run=()=>{
      buildScheduled=false;if(!ready||!pending.size)return;
      let [key,job]=pending.entries().next().value;pending.delete(key);
      if(frameNumber-job.seen>2){if(pending.size)scheduleBuild();return}
      try{if(!rigs.has(key)){let r=makeRig(job.p.roster,job.team);r.entityId=job.p.id;r.lastSeen=job.seen;rigs.set(key,r)}}
      catch(e){console.warn('Deferred player rig fallback',e)}
      if(pending.size)scheduleBuild();
    };
    if(window.requestIdleCallback)window.requestIdleCallback(run,{timeout:1500});else setTimeout(run,32);
  }
  const roles={texture_8:'socks',texture_5:'eyes',texture_3:'skin',texture_4:'skin',
    texture_6:'jersey',texture_1:'face',texture_7:'shorts',texture_9:'boots',texture_2:'hair'};
  function textureFor(mat,role,a,team,p){
    if(['jersey','shorts','socks'].includes(role)){
      let key=JSON.stringify(['kit',role,team.id,team.kitSource,team.color,team.trim,team.short,role==='jersey'?p.id:null,role==='jersey'?p.number:null]);
      if(maps.has(key))return maps.get(key);
      let tex=new T.CanvasTexture(generateTeamKitTexture(team,{role,player:p}));
      tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;maps.set(key,tex);return tex;
    }
    if(!mat.map?.image||typeof document.createElement!=='function')return mat.map;
    if(!['skin','face','jersey','shorts','socks','hair'].includes(role))return mat.map;
    let skin=a.skinToneHex||'#aaa49e',hair=a.hairColorHex||'#383838';
    let primary=team.primaryHex||team.color||'#ffffff',secondary=team.secondaryHex||team.trim||'#222222';
    let key=JSON.stringify(['surface',mat.map.uuid,role,role==='hair'?hair:skin]);
    if(maps.has(key))return maps.get(key);
    // Match rigs use a compact atlas. The source detail is preserved in the
    // sampled luminance while avoiding a 512² CPU pass per skin color.
    const size=256;
    let c=document.createElement('canvas');c.width=c.height=size;
    let ctx=c.getContext('2d',{willReadFrequently:true});
    if(['jersey','shorts','socks'].includes(role)){
      ctx.fillStyle=role==='shorts'?(team.short||primary):primary;ctx.fillRect(0,0,512,512);
      if(role==='jersey'&&['NEW','ATM','ATH','BVB','BOU'].includes(team.id)&&team.variant!=='away'){
        ctx.fillStyle=secondary;for(let x=0;x<512;x+=64)ctx.fillRect(x,0,22,512);
      }
      ctx.fillStyle='#0000000a';for(let y=0;y<512;y+=4)ctx.fillRect(0,y,512,1);
      if(role==='jersey'){
        ctx.fillStyle=secondary;ctx.fillRect(0,0,512,7);

      }
    }else{
      let levelKey=mat.map.uuid+'|'+role,levels=surfaceLevels.get(levelKey);
      if(!levels){
        ctx.drawImage(mat.map.image,0,0,size,size);
        let d=ctx.getImageData(0,0,size,size).data,sum=0,count=0;
        for(let y=90;y<183;y+=2)for(let x=60;x<195;x+=2){
          let i=(y*size+x)*4,l=d[i]*.3+d[i+1]*.59+d[i+2]*.11;
          if(l>45&&l<210){sum+=l;count++}
        }
        let baseline=count?sum/count:145;
        levels=new Float32Array(size*size);
        for(let n=0;n<levels.length;n++){
          let i=n*4,l=d[i]*.3+d[i+1]*.59+d[i+2]*.11;
          let level=Math.max(.70,Math.min(1.22,1+(l-baseline)/255*.65));
          let u=(n%size)/size,v=Math.floor(n/size)/size;
          if(role==='face'&&details?.eyeMasks)for(let m of details.eyeMasks){
            let dist=((u-m.u)/m.ru)**2+((v-m.v)/m.rv)**2;
            if(dist<1){let blend=(1-dist)**2*.78;level=level*(1-blend)+blend}
          }
          if(role==='face'&&v>.73){let t=Math.min(1,(v-.73)/.06);level=level*(1-t)+t}
          levels[n]=level;
        }
        surfaceLevels.set(levelKey,levels);
      }
      let pixels=ctx.createImageData(size,size),d=pixels.data;
      let col=[1,3,5].map(i=>parseInt((role==='hair'?hair:skin).slice(i,i+2),16));
      for(let n=0;n<levels.length;n++){
        let i=n*4,l=levels[n];d[i]=col[0]*l;d[i+1]=col[1]*l;d[i+2]=col[2]*l;d[i+3]=255;
      }
      ctx.putImageData(pixels,0,0);
    }
    let tex=new T.CanvasTexture(c);tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;
    maps.set(key,tex);return tex;
  }
  const eyeMaps=new Map();
  function eyeTexture(hex){
    hex=/^#[0-9a-f]{6}$/i.test(hex||'')?hex:'#513725';
    if(eyeMaps.has(hex))return eyeMaps.get(hex);
    let c=document.createElement('canvas');c.width=c.height=256;let x=c.getContext('2d');
    let white=x.createLinearGradient(0,0,0,256);
    white.addColorStop(0,'#ad9181');white.addColorStop(.32,'#ded0bd');white.addColorStop(.75,'#d9c9b7');white.addColorStop(1,'#b49a89');
    x.fillStyle=white;x.fillRect(0,0,256,256);
    x.fillStyle='#35271e';x.beginPath();x.arc(128,128,54,0,Math.PI*2);x.fill();
    x.fillStyle=hex;x.beginPath();x.arc(128,128,49,0,Math.PI*2);x.fill();
    x.strokeStyle='#ab865e';x.globalAlpha=.32;x.lineWidth=1.5;
    for(let i=0;i<80;i++){let a=i*Math.PI*2/80,r=24+5*Math.sin(i*2.1);x.beginPath();
      x.moveTo(128+Math.cos(a)*r,128+Math.sin(a)*r);x.lineTo(128+Math.cos(a)*46,128+Math.sin(a)*46);x.stroke()}
    x.globalAlpha=1;x.fillStyle='#171311';x.beginPath();x.arc(128,128,23,0,Math.PI*2);x.fill();
    x.fillStyle='#f0dfca';x.beginPath();x.arc(114,110,5,0,Math.PI*2);x.fill();
    let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;eyeMaps.set(hex,t);return t;
  }
  function makeRig(p,team){
    let appearance={...p,...(globalThis.resolveRenderAppearance?.(p)||p.likeness?.appearance||p.appearance||{}),...(p.walkoutAppearance||{})};
    let model=clone(template),root=new T.Group(),bones={},mats=[];
    model.position.y-=baseY;root.add(model);
    model.traverse(o=>{
      if(o.isBone){
        let name=o.name.replace(/^.*Bip01_/,'');
        let q=o.getWorldQuaternion(new T.Quaternion());
        bones[name]={object:o,local:o.quaternion.clone(),world:q};
      }
      if(o.isMesh){
        if(o.material?.name==='texture_1'&&o.morphTargetDictionary){
          for(let [name,index] of Object.entries(o.morphTargetDictionary)){
            let value=p.likeness?.face?.[name]||0;o.morphTargetInfluences[index]=Math.max(-.2,Math.min(.2,value));
          }
        }
        let bind=m=>{
          let c=m.clone(),role=roles[m.name]||'unknown';
          if(role==='eyes'){c.vertexColors=true}
          c.roughness=role==='eyes'?.48:role==='boots'?.38:role==='hair'?.84:role==='skin'||role==='face'?.66:.88;
          if(role!=='unknown'){
            try{
              c.map=textureFor(m,role,appearance,team,p);
              // An untextured material must retain its player color. White here
              // made missing atlas maps render as grey heads and hair.
              if(c.map)c.color.set(0xffffff);
              else if(['skin','face'].includes(role))c.color.set(appearance.skinToneHex||'#b98d70');
              else if(role==='hair')c.color.set(appearance.hairColorHex||'#39281e');
              else if(role==='shorts')c.color.set(team.short||team.color);
              else if(['jersey','socks'].includes(role))c.color.set(team.color||'#ffffff');
              else if(role==='boots')c.color.set(appearance.bootColorHex||'#dce0d7');
            }catch(e){
              if(['skin','face'].includes(role)){c.map=null;c.color.set(appearance.skinToneHex||'#b98d70')}
              else if(role==='hair'){c.map=null;c.color.set(appearance.hairColorHex||'#39281e')}
              console.warn('Player texture fallback',role,e);
            }
          }
          if(role==='eyes'){c.map=eyeTexture(appearance.eyeColorHex);c.color.set(0xffffff);c.roughness=.46;}
          if(['jersey','shorts','socks'].includes(role)){
            // Remove source-kit maps, which contain the original sponsor embossing.
            c.aoMap=null;c.bumpMap=null;c.displacementMap=null;c.emissiveMap=null;
            c.alphaMap=null;c.metalnessMap=null;c.metalness=0;
            let fabric=TeamKitArt.fabric(T);c.normalMap=fabric.normal;c.normalScale=new T.Vector2(.24,.24);
            c.roughnessMap=fabric.roughness;c.roughness=.90;
          }
          mats.push(c);return c;
        };
        o.material=Array.isArray(o.material)?o.material.map(bind):bind(o.material);
        o.frustumCulled=false;
      }
    });
    if(kitPanels&&bones.Spine)attachKitPanels(bones.Spine.object,p,team);
    let headDetail=null;
    try{headDetail=details?.attach(model,bones,appearance)}
    catch(e){console.warn('Head detail fallback',e)}
    scene.add(root);return {root,bones,mats,headDetail,player:p,team};
  }
  function dispose(r){
    scene.remove(r.root);if(r.headDetail)details.dispose(r.headDetail);for(let m of r.mats)m.dispose();
    r.root.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();if(o.userData.kitDecal){o.material.map.dispose();o.material.dispose()}});
  }
  function pose(r,p){
    let h=(p.roster.heightCm||180)/180,weight=p.roster.weightKg||75;
    let bmi=weight/Math.pow((p.roster.heightCm||180)/100,2);
    let build=p.roster.appearance?.build, factor=build==='stocky'?1.04:build==='lean'?.97:1;
    let width=Math.max(.9,Math.min(1.12,Math.sqrt(bmi/23)*factor));
    r.root.position.set(p.p[0],.025,p.p[1]);r.root.rotation.y=p.yaw;
    r.root.scale.set(units*h*width,units*h,units*h*width);
    let gait=Math.min(1,Math.hypot(...p.v)/5.5),wave=Math.sin(p.phase*1.5);
    let pulse=d=>Math.sin(Math.max(0,Math.min(1,(p.act||0)/d))*Math.PI);
    let kick=p.action==='kick'?pulse(.48):0,slide=p.action==='slide'?pulse(.8):0,skill=p.action==='skill'?pulse(.38):0;
    let skillTurn=p.skillMove==='Roulette'?.2:p.skillMove==='Elastico'?-.18:p.skillMove==='Body Feint'?.12:0;
    let dive=p.action==='dive'?pulse(p.diveDuration||.72):0,cheer=p.action==='celebrate'?1:0;
    let diveSide=p.diveSide||1,diveArmSide=Math.sign(-Math.sin(p.yaw)*diveSide)||1;
    let diveAir=dive;
    r.root.position.set(p.p[0],.025+diveAir*(p.diveHigh?.14:.07),p.p[1]+diveSide*diveAir*.12);
    r.root.rotation.set(-diveAir*.15,p.yaw,diveArmSide*diveAir*1.18);
    function rotate(name,x=0,y=0,z=0){
      let b=r.bones[name];if(!b)return;
      let delta=new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'XYZ'));
      b.object.quaternion.copy(b.local).multiply(b.world.clone().invert()).multiply(delta).multiply(b.world);
    }
    rotate('Spine',gait*.12-slide*.6-kick*.12-skill*.07,0,dive*.7+skill*(.09+skillTurn));
    rotate('Head1',gait*.025,-Math.max(-.15,Math.min(.15,(p.turn||0)*.008)));
    for(let side of [-1,1]){
      let s=side===1?'L':'R',swing=side*wave*gait*.83-kick*(side===1?1.65:0)-slide*.55+skill*((side===1?.72:-.34)+(side===1?1:-1)*skillTurn);
      swing+=diveAir*(side===diveArmSide?-.38:.2);
      rotate(s+'_Thigh',swing,0,side*.018);
      rotate(s+'_Calf',.10+gait*Math.max(0,side*wave)*.89+slide*.34+diveAir*(side===diveArmSide?.26:.55));
      rotate(s+'_Foot',-gait*side*wave*.15);
      let sideReach=diveAir*(side===diveArmSide?(p.diveHigh?1.48:1.12):.34);
      rotate(s+'_UpperArm',-side*wave*gait*.68+diveAir*(p.diveHigh?-.48:.14)+skill*(side===1?.6:-.2),0,-side*(.65+cheer*1.7)+sideReach);
      rotate(s+'_Forearm',-.48-gait*.15+diveAir*.72);
    }
  }
  function createWalkoutStage(canvas,card,team){
    if(!ready||!canvas||!card?.player||!team)return null;
    let player=card.player,rig=null,stageRenderer=null,stageScene=null,stageCamera=null,floor=null,room=[],disposed=false;
    try{
      let actor={id:-27,roster:player,appearance:player.likeness?.appearance||player.appearance,team:card.teamIndex,
        slot:String(card.position||player.position||player.pos).toUpperCase()==='GK'?0:1,p:[0,-3.1],v:[0,4.7],yaw:0,
        phase:0,turn:0,joints:[],action:'',act:0};
      let isMia=/^mia hamm$/i.test(String(player.name||'')),walkoutPlayer=isMia?{...player,walkoutAppearance:{hairStyle:'ponytail_high',hairColorHex:'#68452e',skinToneHex:'#d0a285',facialHair:'none'}}:player;
      rig=makeRig(walkoutPlayer,team);
      stageScene=new T.Scene();
      stageScene.fog=new T.FogExp2(0x100d0e,.047);
      stageScene.add(new T.HemisphereLight(0xffe5bd,0x151521,2.05));
      let key=new T.DirectionalLight(0xffdda0,3.35);key.position.set(-3,5,4);stageScene.add(key);
      let rim=new T.DirectionalLight(0xc3d4ff,1.75);rim.position.set(3,3,-3);stageScene.add(rim);
      const material=(color,roughness=.5,metalness=.2,emissive=0)=>{let m=new T.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:emissive?1.4:0});room.push(m);return m};
      const box=(w,h,d,x,y,z,mat)=>{let geometry=new T.BoxGeometry(w,h,d),m=new T.Mesh(geometry,mat);room.push(geometry);m.position.set(x,y,z);stageScene.add(m);return m};
      floor=new T.Mesh(new T.PlaneGeometry(12,16),material(0x211d1b,.16,.72));
      floor.rotation.x=-Math.PI/2;floor.position.y=-.018;stageScene.add(floor);
      box(.16,4.2,9,-2.55,2.1,-2.1,material(0x10141d,.7,.25));box(.16,4.2,9,2.55,2.1,-2.1,material(0x10141d,.7,.25));
      box(5.2,.14,9,0,4.13,-2.1,material(0x0b0e15,.8,.3));box(5.2,4.2,.2,0,2.1,-6.55,material(0x11151d,.65,.2));
      for(let i=0;i<6;i++){let z=-5.8+i*.82;box(.045,3.7,.07,-2.42,2,z,material(0x392b20,.42,.42,0x8f612c));box(.045,3.7,.07,2.42,2,z,material(0x392b20,.42,.42,0x8f612c));box(4.85,.05,.07,0,3.83,z,material(0x392b20,.42,.42,0x8f612c));box(.055,3.1,.09,-2.29,1.98,z+.06,material(0x100f0d,.25,.25,0xe6ba63));box(.055,3.1,.09,2.29,1.98,z+.06,material(0x100f0d,.25,.25,0xe6ba63));}
      // Broadcast fascia and inlaid runway guides give the walkout room clear depth.
      box(5.15,.22,.34,0,3.91,1.55,material(0x24242b,.42,.48));
      for(let x of [-1.75,-1.2,1.2,1.75])box(.018,.009,11.8,x,.003,-1.35,material(0x79603b,.3,.7,0x684118));
      for(let z of [-5.7,-4.1,-2.5,-.9,.7,2.3,3.9])box(3.6,.009,.012,0,.004,z,material(0x735735,.32,.58,0x493117));
      // Low-contrast instanced silhouettes sit above the far concourse.
      let crowdGeometry=new T.CylinderGeometry(.045,.065,.18,5);room.push(crowdGeometry);
      let crowdMaterial=material(0x272d37,.94,.02),crowd=new T.InstancedMesh(crowdGeometry,crowdMaterial,48),crowdPose=new T.Object3D();
      for(let i=0;i<48;i++){let row=Math.floor(i/24),col=i%24;crowdPose.position.set(-2.12+col*(4.24/23),3.02+row*.19,-6.18-row*.16);crowdPose.rotation.y=(col%3)*.19;crowdPose.scale.setScalar(.8+(i%5)*.08);crowdPose.updateMatrix();crowd.setMatrixAt(i,crowdPose.matrix)}
      crowd.instanceMatrix.needsUpdate=true;stageScene.add(crowd);
      for(let x of [-1.7,1.7]){let spot=new T.SpotLight(0xffe5b4,34,12,.48,.6,1.1);spot.position.set(x,4,-1.1);spot.target.position.set(0,.1,.1);stageScene.add(spot,spot.target);}
      stageScene.add(rig.root);
      stageCamera=new T.PerspectiveCamera(35,1,.1,40);stageCamera.position.set(.2,1.28,5.35);stageCamera.lookAt(0,.92,0);
      stageRenderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
      stageRenderer.outputColorSpace=T.SRGBColorSpace;stageRenderer.toneMapping=T.ACESFilmicToneMapping;stageRenderer.toneMappingExposure=1.05;stageRenderer.setClearColor(0x000000,0);
      let width=0,height=0,last=performance.now();
      return {
        update(progress){
          if(disposed)return;
          let rect=canvas.getBoundingClientRect(),w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height));
          if(w!==width||h!==height){width=w;height=h;stageRenderer.setPixelRatio(Math.min(1.5,globalThis.devicePixelRatio||1));stageRenderer.setSize(w,h,false);stageCamera.aspect=w/h;stageCamera.updateProjectionMatrix()}
          let now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
          progress=Math.max(0,Math.min(1,Number(progress)||0));
          let walk=Math.min(1,progress/.40),ease=walk*walk*(3-2*walk);
          actor.p[0]=.95;actor.p[1]=-3.1+3.1*ease;
          actor.v=progress<.40?[0,4.7]:[0,0];actor.phase+=dt*(progress<.40?4.2:1.6);
          actor.yaw=progress<.72?0:-.16;actor.action=progress>=.40?'celebrate':'';actor.act=progress>=.40?1:0;
          pose(rig,actor);
          // Frame the player on the right so the large HTML card can anchor the left.
          // The offset follows the viewport aspect ratio to keep the player visible on phones too.
          let viewWidth=2*Math.tan(35*Math.PI/360)*5.35*stageCamera.aspect,targetX=actor.p[0]-viewWidth*(.04+.015*progress);
          stageCamera.position.set(targetX+.12,1.28,5.35);stageCamera.lookAt(targetX,.92,0);
          stageRenderer.render(stageScene,stageCamera);
        },
        dispose(){
          if(disposed)return;disposed=true;
          if(rig){stageScene?.remove(rig.root);disposeRig(rig);rig=null}
          if(floor){floor.geometry.dispose();floor=null}for(let m of new Set(room))m.dispose();room=[];
          stageRenderer?.dispose();stageRenderer=null;stageScene?.clear();stageScene=null;stageCamera=null;
        }
      };
    }catch(e){
      if(rig){stageScene?.remove(rig.root);disposeRig(rig)}
      if(floor)floor.geometry.dispose();for(let m of new Set(room))m.dispose();room=[];
      stageRenderer?.dispose();stageScene?.clear();console.warn('Walkout player render fallback',e);return null;
    }
  }
  function disposeRig(r){
    // Walkout rigs live outside the match scene but use the same cloned skin and materials.
    if(r.headDetail)details?.dispose(r.headDetail);
    for(let m of r.mats)m.dispose();
    r.root.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();if(o.userData.kitDecal){o.material.map.dispose();o.material.dispose()}});
  }
  function prepareKitPanels(root){
    let jersey=null,spine=null;
    root.traverse(o=>{if(o.isMesh&&o.material?.name==='texture_6')jersey=o;
      if(o.isBone&&/Bip01_Spine$/.test(o.name))spine=o});
    if(!jersey||!spine)return null;
    let box=new T.Box3().setFromObject(jersey,true),size=box.getSize(new T.Vector3()),inv=spine.matrixWorld.clone().invert();
    let ray=new T.Raycaster(),panels=[];panelInfo={box:[box.min.toArray(),box.max.toArray()],hits:[]};
    for(let side of [1,-1]){
      let xyz=[],uv=[],idx=[],nx=12,ny=12,hits=0;
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
        let u=i/nx,v=j/ny,x=(u-.5)*12*side;
        let y=57-v*12;
        ray.set(new T.Vector3(x,y,side>0?box.max.z+10:box.min.z-10),new T.Vector3(0,0,-side));
        let hit=ray.intersectObject(jersey,false)[0];
        if(hit)hits++;
        let q=hit?hit.point.clone().add(new T.Vector3(0,0,side*.18)):new T.Vector3(x,y,(box.min.z+box.max.z)/2);
        q.applyMatrix4(inv);xyz.push(...q.toArray());uv.push(u,1-v);
        if(i<nx&&j<ny){let k=j*(nx+1)+i;idx.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1)}
      }
      let g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();panels.push(g);panelInfo.hits.push(hits);
    }
    return panels;
  }
  function attachKitPanels(bone,p,team){
    kitPanels.forEach((g,i)=>{
      if(i!==0)return;
      let c=document.createElement('canvas');c.width=512;c.height=512;let x=c.getContext('2d');
      let h=team.color||'#ffffff',l=parseInt(h.slice(1,3),16)*.3+parseInt(h.slice(3,5),16)*.59+parseInt(h.slice(5,7),16)*.11;
      x.fillStyle=l>150?'#24344d':'#f4f1e8';x.textAlign='center';x.textBaseline='middle';
      if(i===0){
        x.save();x.translate(355,60);x.strokeStyle=x.fillStyle;x.lineWidth=5;
        if(team.id==='RMA'){
          x.beginPath();x.arc(0,2,22,0,Math.PI*2);x.stroke();
          x.beginPath();x.moveTo(-14,16);x.lineTo(14,-12);x.stroke();
          x.beginPath();x.moveTo(-17,-23);x.lineTo(-20,-35);x.lineTo(-8,-29);x.lineTo(0,-39);
          x.lineTo(8,-29);x.lineTo(20,-35);x.lineTo(17,-23);x.closePath();x.stroke();
          x.font='bold 11px Arial';x.fillText('MCF',0,3,24);
        }else{
          x.beginPath();x.moveTo(-22,-14);x.lineTo(22,-14);x.lineTo(18,12);x.lineTo(0,25);x.lineTo(-18,12);x.closePath();x.stroke();
          x.font='bold 15px Arial';x.fillText(team.id||'',0,1,36);
        }
        x.restore();
        if(team.id==='BAR'){
          x.fillStyle='#f5efe4';x.beginPath();x.arc(108,222,22,0,Math.PI*2);x.fill();
          x.strokeStyle='#24344b';x.lineWidth=2.5;
          for(let k=0;k<3;k++){x.beginPath();x.arc(108,229+k*4,15-k*2,3.65,5.7);x.stroke()}
          x.font='bold 43px Arial';x.fillText('Spotify',270,222,240);
        }else{x.font='bold 43px Arial';x.fillText(team.sponsor||'',256,240,480)}
      }else{
        x.font='bold 49px Arial';x.fillText((p.shirtName||p.name.split(' ').at(-1)).toUpperCase(),256,103,470);
        x.font='bold 240px Arial';x.fillText(String(p.number),256,309,460);
      }
      let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
      if(i===0)TeamKitArt.loadCrest(team).then(image=>{
        if(!image)return;
        x.clearRect(311,12,88,96);x.drawImage(image,318,14,74,88);tex.needsUpdate=true;
      });
      let mat=new T.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,roughness:.88,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
      let mesh=new T.Mesh(g,mat);mesh.userData.kitDecal=true;bone.add(mesh);
    });
  }
  // Project the jersey's bind-pose vertices into separate front/back panels.
  // The source atlas contains a baked sponsor, so the generated kit needs its own UVs.
  function prepareKitUV(sceneRoot){
    sceneRoot.traverse(o=>{
      if(!o.isMesh||o.material?.name!=='texture_6')return;
      // Split triangles at the atlas boundary so no triangle interpolates
      // between the front and back panels. Skin weights remain intact.
      let source=o.geometry,index=source.index,g=index?source.toNonIndexed():source.clone();
      let pos=g.getAttribute('position'),uv=new T.BufferAttribute(new Float32Array(pos.count*2),2);
      let v=new T.Vector3(),points=[],zmin=Infinity,zmax=-Infinity;
      for(let i=0;i<pos.count;i++){
        let original=index?index.getX(i):i;
        if(o.isSkinnedMesh)o.getVertexPosition(original,v);else v.fromBufferAttribute(source.getAttribute('position'),original);
        v.applyMatrix4(o.matrixWorld);points.push(v.clone());zmin=Math.min(zmin,v.z);zmax=Math.max(zmax,v.z);
      }
      let middle=(zmin+zmax)/2;
      for(let i=0;i+2<points.length;i+=3){
        let front=(points[i].z+points[i+1].z+points[i+2].z)/3>=middle;
        for(let j=0;j<3;j++){
          let q=points[i+j],x=Math.max(0,Math.min(1,(q.x+12)/24)),y=Math.max(0,Math.min(1,(60-q.y)/26));
          uv.setXY(i+j,(front?0:.5)+.025+.45*(front?x:1-x),.02+.96*y);
        }
      }
      g.setAttribute('uv',uv);o.geometry=g;
    });
  }
  async function init(){
    if(location.protocol==='file:'){failed=true;console.info('GLB: file:// uses procedural fallback. Start the local HTTP server.');return}
    try{
      T=await import('three');
      const [{GLTFLoader},utils]=await Promise.all([
        import('./vendor/three/addons/loaders/GLTFLoader.js'),import('./vendor/three/addons/utils/SkeletonUtils.js')]);
      clone=utils.clone;
      let gltf=await new GLTFLoader().loadAsync(new URL('./assets/models/player_base.glb',document.baseURI).href);
      template=gltf.scene;await yieldFrame();template.updateMatrixWorld(true);prepareKitUV(template);await yieldFrame();
      try{globalThis.prepareFaceMorphs?.(T,template)}catch(e){console.warn("Face morph preparation unavailable",e)}
      await yieldFrame();try{kitPanels=prepareKitPanels(template)}catch(e){console.warn('Kit panels unavailable',e)}
      await yieldFrame();
      try{details=globalThis.createHeadDetailSystem(T,template)}
      catch(e){console.warn('Procedural head details unavailable',e)}
      let box=new T.Box3().setFromObject(template,true);baseY=box.min.y;units=1.8/(box.max.y-box.min.y);
      let inventory=[];template.traverse(o=>{if(o.isMesh)inventory.push({mesh:o.name,materials:(Array.isArray(o.material)?o.material:[o.material]).map(m=>m.name)})});
      console.table(inventory);console.info('GLB bounds',box.min.toArray(),box.max.toArray());
      let state=Engine.getRenderState();
      if(!(state.gl instanceof WebGL2RenderingContext))throw Error('GLB skinning requires WebGL 2');
      renderer=new T.WebGLRenderer({canvas:state.canvas,context:state.gl,antialias:true});
      renderer.autoClear=false;renderer.outputColorSpace=T.SRGBColorSpace;
      scene=new T.Scene();camera=new T.Camera();camera.matrixAutoUpdate=false;
      scene.add(new T.HemisphereLight(0xfff1df,0xb3c9e0,2.0));
      let key=new T.DirectionalLight(0xfff1df,2.2);key.position.set(-.45,.9,.35);scene.add(key);
      let rim=new T.DirectionalLight(0xc8ddff,1.0);rim.position.set(.55,.4,-.74);scene.add(rim);
      Engine.resumeNative();ready=true;scheduleBuild();
    }catch(e){failed=true;pending.clear();console.warn('GLB unavailable; using procedural players.',e);Engine.resumeNative()}
  }
  function begin(){frameNumber++;queue.clear()}
  function submit(p,team,lod){
    if(!ready||p.official)return false;
    // GLB rigs currently use the same geometry for both LOD requests. Keep
    // their identity stable when the camera crosses the procedural LOD range.
    let key=p.id;
    let r=rigs.get(key);
    if(r&&(r.player!==p.roster||r.team.id!==team.id||r.team.kitSource!==team.kitSource||r.team.color!==team.color||r.team.trim!==team.trim||r.team.short!==team.short||r.team.sponsor!==team.sponsor)){dispose(r);rigs.delete(key);r=null}
    try{
      if(!r){pending.set(key,{p,team,lod,seen:frameNumber});scheduleBuild();return false}
      pending.delete(key);
      r.entityId=p.id;r.lastSeen=frameNumber;pose(r,p);queue.set(key,r);return true;
    }catch(e){console.warn('Player rig fallback',e);if(r){dispose(r);rigs.delete(key)}return false}
  }
  function trimTextureCache(){
    if(maps.size<=128)return;
    let used=new Set();for(let r of rigs.values())for(let m of r.mats)if(m.map)used.add(m.map);
    for(let [key,tex] of maps){if(maps.size<=96)break;if(!used.has(tex)){tex.dispose();maps.delete(key)}}
  }
  function flush(){
    if(!ready)return;
    // Retain hidden rigs briefly across replays, menus and substitutions.
    // Disposing on every missing frame causes costly clone/texture rebuilds.
    for(let [key,r] of rigs)if(!queue.has(key)&&frameNumber-(r.lastSeen??frameNumber)>120){
      dispose(r);rigs.delete(key);
    }
    if(!queue.size)return;
    let state=Engine.getRenderState();
      if(!(state.gl instanceof WebGL2RenderingContext))throw Error('GLB skinning requires WebGL 2');
    try{
      for(let [key,r] of rigs)r.root.visible=queue.has(key);
      camera.projectionMatrix.fromArray(state.viewProjection);
      camera.matrixWorld.makeTranslation(...state.cameraEye);
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
      camera.projectionMatrix.multiply(camera.matrixWorld);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      renderer.setViewport(0,0,state.canvas.width,state.canvas.height);
      renderer.render(scene,camera);
      trimTextureCache();
    }catch(e){console.warn('GLB render failed; switching to procedural rig',e);ready=false;failed=true}
    finally{renderer.resetState();Engine.resumeNative()}
  }
  if(typeof window!=='undefined')window.addEventListener('DOMContentLoaded',init,{once:true});
  function describe(player,team){
    let a=player.likeness?.appearance||player.appearance||player;
    return {playerId:player.id,playerName:player.name,teamId:team.id,kitSource:team.kitSource||team.id,
      faceMapSource:'player_base.glb / normalized face atlas',hairAttachment:ready?'Head1 bone / '+(a.hairStyle||'bald'):'Procedural fallback',
      skinToneHex:a.skinToneHex,hairStyle:a.hairStyle,hairColorHex:a.hairColorHex,facialHair:a.facialHair,
      faceTextureUrl:player.faceTextureUrl||null,headModelUrl:player.headModelUrl||null};
  }
  function headAnchor(id){
    for(let r of queue.values()){
      if(r.player&&r.entityId===id&&r.bones.Head1){
        let v=r.bones.Head1.object.getWorldPosition(new T.Vector3());
        v.y+=.20*(r.player.heightCm||180)/180;return [v.x,v.y,v.z];
      }
    }
    return null;
  }
  return {begin,submit,flush,describe,headAnchor,createWalkoutStage,get status(){return failed?'fallback':ready?'ready':'loading'},
    get faceMorphAudit(){let values=[];for(let r of queue.values())r.root.traverse(o=>{if(o.isMesh&&o.material?.name==="texture_1"&&o.morphTargetInfluences?.length)values.push([...o.morphTargetInfluences])});return {count:values.length,distinct:new Set(values.map(v=>JSON.stringify(v))).size}},
    get activeRigs(){return queue.size},
    get uniquePelvisBones(){return new Set([...queue.values()].map(r=>r.bones.Pelvis?.object).filter(Boolean)).size}};
})();




