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
  function sleeveGeometry(direction,start,end,radiusStart,radiusEnd){
    const radial=16,sections=8,axis=direction.clone().normalize();
    let reference=Math.abs(axis.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
    let u=new T.Vector3().crossVectors(axis,reference).normalize(),v=new T.Vector3().crossVectors(axis,u).normalize();
    let positions=[],uv=[],indices=[];
    for(let j=0;j<=sections;j++){
      let t=j/sections,distance=start+(end-start)*t,radius=radiusStart+(radiusEnd-radiusStart)*t;
      for(let i=0;i<radial;i++){
        let angle=i*2*Math.PI/radial,ring=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));
        let point=axis.clone().multiplyScalar(distance).addScaledVector(ring,radius);
        positions.push(point.x,point.y,point.z);uv.push(.02+(i/radial)*.46,1-t);
        if(j<sections){let a=j*radial+i,b=j*radial+(i+1)%radial,c=(j+1)*radial+(i+1)%radial,d=(j+1)*radial+i;
          indices.push(a,b,c,a,c,d)}
      }
    }
    let geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
    return geometry;
  }
  function attachWalkoutSleeves(bones,material){
    if(!material)return [];
    let meshes=[];
    for(let side of ['L','R']){
      let upper=bones[side+'_UpperArm']?.object,forearm=bones[side+'_Forearm']?.object,hand=bones[side+'_Hand']?.object;
      if(!upper||!forearm||!hand)continue;
      function attach(bone,child,start,end,radiusStart,radiusEnd,label){
        let length=child.position.length();if(!(length>start+.5))return;
        let geometry=sleeveGeometry(child.position,start,Math.min(end,length),radiusStart,radiusEnd);
        let mesh=new T.Mesh(geometry,material);mesh.name='Walkout jersey '+label;mesh.userData.walkoutSleeve=true;
        mesh.frustumCulled=false;bone.add(mesh);meshes.push(mesh);
      }
      let upperLength=forearm.position.length(),forearmLength=hand.position.length();
      attach(upper,forearm,.25,upperLength-.15,2.65,2.1,side+' upper sleeve');
      attach(forearm,hand,.12,forearmLength-.65,2.1,1.55,side+' forearm sleeve');
    }
    return meshes;
  }
  function makeRig(p,team,options={}){
    let appearance={...p,...(globalThis.resolveRenderAppearance?.(p)||p.likeness?.appearance||p.appearance||{}),...(p.walkoutAppearance||{})};
    let model=clone(template),root=new T.Group(),bones={},mats=[],kitMaterials={};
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
              if(c.map)c.color.set(role==='boots'&&options.walkout?(appearance.bootColorHex||'#dce0d7'):0xffffff);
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
          if(options.walkout&&['jersey','shorts','socks'].includes(role))c.roughness=role==='jersey' ? .66 : .72;
          if(['jersey','shorts','socks','boots'].includes(role))kitMaterials[role]=c;
          mats.push(c);return c;
        };
        o.material=Array.isArray(o.material)?o.material.map(bind):bind(o.material);
        o.frustumCulled=false;
      }
    });
    if(kitPanels&&bones.Spine)attachKitPanels(bones.Spine.object,p,team);
    let headDetail=null;
    try{headDetail=details?.attach(model,bones,appearance,{walkout:options.walkout===true})}
    catch(e){console.warn('Head detail fallback',e)}
    let walkoutSleeves=options.walkout?attachWalkoutSleeves(bones,kitMaterials.jersey):[];
    scene.add(root);return {root,bones,mats,kitMaterials,walkoutSleeves,headDetail,player:p,team};
  }
  function dispose(r){
    scene.remove(r.root);if(r.headDetail)details.dispose(r.headDetail);for(let m of r.mats)m.dispose();
    r.root.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();if(o.userData.walkoutSleeve)o.geometry.dispose();if(o.userData.kitDecal){o.material.map.dispose();o.material.dispose()}});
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
  const walkoutPoseBones=['Spine','Head1','L_Clavicle','R_Clavicle','L_Thigh','R_Thigh','L_Calf','R_Calf','L_Foot','R_Foot','L_UpperArm','R_UpperArm','L_Forearm','R_Forearm'];
  function walkoutPoseAngles(state,phase){
    let swing=Math.sin(phase),breath=Math.sin(phase*.72);
    if(state==='tunnel_stride'){
      let leg=swing*.34,arm=swing*.25;
      return {Spine:[.045,0,.02],Head1:[-.025,0,0],L_Clavicle:[0,0,.035],R_Clavicle:[0,0,-.035],
        L_Thigh:[-leg,0,0],R_Thigh:[leg,0,0],
        L_Calf:[.12+Math.max(0,leg)*.75,0,0],R_Calf:[.12+Math.max(0,-leg)*.75,0,0],
        L_Foot:[leg*.35,0,0],R_Foot:[-leg*.35,0,0],
        L_UpperArm:[-arm,0,.12],R_UpperArm:[arm,0,-.12],
        L_Forearm:[-.24-Math.max(0,arm)*.25,0,0],R_Forearm:[-.24-Math.max(0,-arm)*.25,0,0]};
    }
    if(state==='stage_arrive')return {Spine:[-.025,0,-.035],Head1:[.015,0,0],
      L_Clavicle:[0,0,.025],R_Clavicle:[0,0,-.025],L_Thigh:[-.08,0,0],R_Thigh:[.12,0,0],
      L_Calf:[.22,0,0],R_Calf:[.08,0,0],L_Foot:[-.08,0,0],R_Foot:[.02,0,0],
      L_UpperArm:[-.08,0,.16],R_UpperArm:[.08,0,-.16],L_Forearm:[-.28,0,0],R_Forearm:[-.28,0,0]};
    if(state==='celebrate')return {Spine:[-.06,0,0],Head1:[-.035,0,0],
      L_Clavicle:[0,0,-.08],R_Clavicle:[0,0,.08],L_Thigh:[-.06,0,0],R_Thigh:[.06,0,0],
      L_Calf:[.08,0,0],R_Calf:[.08,0,0],L_Foot:[0,0,0],R_Foot:[0,0,0],
      L_UpperArm:[-.08,0,-2.25],R_UpperArm:[-.08,0,2.25],
      L_Forearm:[-.62,0,-.12],R_Forearm:[-.62,0,.12]};
    return {Spine:[breath*.012,0,breath*.006],Head1:[breath*.008,0,0],
      L_Clavicle:[0,0,.018+breath*.008],R_Clavicle:[0,0,-.018-breath*.008],
      L_Thigh:[0,0,0],R_Thigh:[0,0,0],L_Calf:[.10,0,0],R_Calf:[.10,0,0],
      L_Foot:[0,0,0],R_Foot:[0,0,0],L_UpperArm:[0,0,.08+breath*.012],
      R_UpperArm:[0,0,-.08-breath*.012],L_Forearm:[-.28,0,0],R_Forearm:[-.28,0,0]};
  }
  function walkoutPose(r,p,state,phase,previous=null,blend=1){
    let angles=walkoutPoseAngles(state,phase);
    if(previous&&blend<1){
      let from=walkoutPoseAngles(previous,phase);
      for(let name of walkoutPoseBones){
        let a=from[name]||[0,0,0],b=angles[name]||[0,0,0];
        angles[name]=a.map((value,index)=>value+(b[index]-value)*blend);
      }
    }
    let h=(p.roster.heightCm||180)/180,bmi=(p.roster.weightKg||75)/Math.pow((p.roster.heightCm||180)/100,2);
    let build=p.roster.appearance?.build,factor=build==='stocky'?1.04:build==='lean'?.97:1;
    let width=Math.max(.9,Math.min(1.12,Math.sqrt(bmi/23)*factor));
    r.root.position.set(p.p[0],.025,p.p[1]);r.root.rotation.set(0,p.yaw,0);
    r.root.scale.set(units*h*width,units*h,units*h*width);r.root.userData.walkoutState=state;
    for(let name of walkoutPoseBones){
      let b=r.bones[name];if(!b)continue;
      let [x=0,y=0,z=0]=angles[name]||[0,0,0],delta=new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'XYZ'));
      b.object.quaternion.copy(b.local).multiply(b.world.clone().invert()).multiply(delta).multiply(b.world);
    }
  }
  function createWalkoutStage(canvas,card,team){
    if(!ready||!canvas||!card?.player||!team)return null;
    const palettes={
      gold:{accent:0xd69b43,rim:0xffe0ab,spark:0xffdf9b,fog:0x171114},
      'future-stars':{accent:0x9f74f8,rim:0xb9efff,spark:0xc5edff,fog:0x101224},
      thunderstruck:{accent:0xe0a83d,rim:0xffd77b,spark:0xffe2a0,fog:0x17130e},
      icon:{accent:0xd6b06d,rim:0xfff2d0,spark:0xffefd0,fog:0x17140e}
    };
    let theme=card.walkoutTheme||card.rarity||'gold',palette=card.walkoutIcon?palettes.icon:(palettes[theme]||palettes.gold);
    let player=card.player,rig=null,stageRenderer=null,stageScene=null,stageCamera=null,floor=null,contactShadow=null,sparkGeometry=null,sparkMaterial=null,sparks=null,sparkSeeds=[],room=[],disposed=false;
    try{
      let actor={id:-27,roster:player,appearance:player.likeness?.appearance||player.appearance,team:card.teamIndex,
        slot:String(card.position||player.position||player.pos).toUpperCase()==='GK'?0:1,p:[.95,-3.1],yaw:0,
        phase:0,walkoutState:'tunnel_stride'};
      let isMia=/^mia hamm$/i.test(String(player.name||'')),walkoutPlayer=isMia?{...player,walkoutAppearance:{hairStyle:'ponytail_high',hairColorHex:'#68452e',skinToneHex:'#d0a285',facialHair:'none'}}:player;
      rig=makeRig(walkoutPlayer,team,{walkout:true});
      let requiredBones=['Spine','Head1','L_Thigh','R_Thigh','L_Calf','R_Calf','L_Foot','R_Foot','L_UpperArm','R_UpperArm','L_Forearm','R_Forearm'];
      let missingBones=requiredBones.filter(name=>!rig.bones[name]);
      let missingKit=['jersey','shorts','socks','boots'].filter(role=>!rig.kitMaterials[role]);
      if(missingBones.length||missingKit.length)throw Error('Walkout rig is missing '+[...missingBones,...missingKit].join(', '));
      stageScene=new T.Scene();
      stageScene.fog=new T.FogExp2(palette.fog,.039);
      stageScene.add(new T.HemisphereLight(0xffe5bd,0x151521,2.05));
      let key=new T.DirectionalLight(0xffd4a0,3.6);key.position.set(-3,5,4);stageScene.add(key);
      let rim=new T.DirectionalLight(palette.rim,2.35);rim.position.set(3,3,-3);stageScene.add(rim);
      let kitFill=new T.DirectionalLight(palette.accent,.48);kitFill.position.set(-1,1,4);stageScene.add(kitFill);
      const material=(color,roughness=.5,metalness=.2,emissive=0)=>{let m=new T.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:emissive?1.4:0});room.push(m);return m};
      const box=(w,h,d,x,y,z,mat)=>{let geometry=new T.BoxGeometry(w,h,d),m=new T.Mesh(geometry,mat);room.push(geometry);m.position.set(x,y,z);stageScene.add(m);return m};
      let floorMaterial=new T.MeshPhysicalMaterial({color:0x352d25,roughness:.23,metalness:.28,clearcoat:.72,clearcoatRoughness:.16});
      room.push(floorMaterial);floor=new T.Mesh(new T.PlaneGeometry(12,16),floorMaterial);
      floor.rotation.x=-Math.PI/2;floor.position.y=-.018;stageScene.add(floor);
      let shadowCanvas=document.createElement('canvas');shadowCanvas.width=256;shadowCanvas.height=128;
      let shadowContext=shadowCanvas.getContext('2d');
      if(!shadowContext)throw Error('Walkout contact shadow canvas is unavailable');
      let gradient=shadowContext.createRadialGradient(128,64,2,128,64,62);
      gradient.addColorStop(0,'rgba(4,5,9,.72)');gradient.addColorStop(.42,'rgba(4,5,9,.43)');
      gradient.addColorStop(.78,'rgba(4,5,9,.12)');gradient.addColorStop(1,'rgba(4,5,9,0)');
      shadowContext.fillStyle=gradient;shadowContext.fillRect(0,0,256,128);
      let shadowTexture=new T.CanvasTexture(shadowCanvas);shadowTexture.colorSpace=T.SRGBColorSpace;
      let shadowGeometry=new T.PlaneGeometry(1.75,.9);
      let shadowMaterial=new T.MeshBasicMaterial({map:shadowTexture,transparent:true,opacity:.8,depthWrite:false,toneMapped:false});
      contactShadow=new T.Mesh(shadowGeometry,shadowMaterial);contactShadow.name='Walkout ground contact shadow';
      contactShadow.rotation.x=-Math.PI/2;contactShadow.position.y=.004;contactShadow.renderOrder=1;
      room.push(shadowTexture,shadowGeometry,shadowMaterial);stageScene.add(contactShadow);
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
      for(let x of [-1.7,1.7]){let spot=new T.SpotLight(0xffdfb1,38,13,.52,.62,1.1);spot.position.set(x,4,-1.1);spot.target.position.set(0,.1,.1);stageScene.add(spot,spot.target);}
      sparkGeometry=new T.BufferGeometry();
      let sparkPositions=new Float32Array(40*3),sparkColors=new Float32Array(40*3),sparkColor=new T.Color(palette.spark);
      for(let i=0;i<40;i++){
        let angle=i*2.39996323,radius=.52+(i%7)*.14,phase=i*.73;
        sparkSeeds.push({x:Math.cos(angle)*radius,y:(i%10)*.31,z:-.5+Math.sin(angle)*.38,speed:.18+(i%5)*.055,phase});
        sparkPositions.set([.95+sparkSeeds[i].x,sparkSeeds[i].y,sparkSeeds[i].z],i*3);
        sparkColors.set([sparkColor.r,sparkColor.g,sparkColor.b],i*3);
      }
      sparkGeometry.setAttribute('position',new T.Float32BufferAttribute(sparkPositions,3));
      sparkGeometry.setAttribute('color',new T.Float32BufferAttribute(sparkColors,3));
      sparkMaterial=new T.PointsMaterial({size:.043,sizeAttenuation:true,vertexColors:true,transparent:true,opacity:.66,
        blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
      sparks=new T.Points(sparkGeometry,sparkMaterial);sparks.name='Walkout rarity sparks';sparks.frustumCulled=false;
      stageScene.add(sparks);room.push(sparkGeometry,sparkMaterial);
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
          const states=[{name:'tunnel_stride',start:0,end:.34},{name:'stage_arrive',start:.34,end:.50},
            {name:'celebrate',start:.50,end:.78},{name:'idle_breathe',start:.78,end:1.01}];
          let stateIndex=states.findIndex(state=>progress<state.end);if(stateIndex<0)stateIndex=states.length-1;
          let state=states[stateIndex],previous=stateIndex?states[stateIndex-1].name:null;
          let blend=stateIndex?Math.max(0,Math.min(1,(progress-state.start)/.055)):1;
          let walk=Math.min(1,progress/.49),ease=walk*walk*(3-2*walk);
          actor.p[1]=-3.1+3.1*ease;actor.phase+=dt*(state.name==='tunnel_stride'?5.4:1.6);
          actor.walkoutState=state.name;actor.yaw=progress<.76?0:-.16;
          walkoutPose(rig,actor,state.name,actor.phase,previous,blend);
          contactShadow.position.set(actor.p[0],.004,actor.p[1]);
          let sparkTime=now/1000,positions=sparkGeometry.getAttribute('position'),colors=sparkGeometry.getAttribute('color'),sparkTint=new T.Color(palette.spark);
          for(let i=0;i<sparkSeeds.length;i++){
            let seed=sparkSeeds[i],twinkle=.22+.78*(.5+.5*Math.sin(sparkTime*2.7+seed.phase));
            positions.setXYZ(i,actor.p[0]+seed.x+Math.sin(sparkTime+seed.phase)*.035,
              .18+((seed.y+sparkTime*seed.speed)%3.15),actor.p[1]+seed.z);
            colors.setXYZ(i,sparkTint.r*twinkle,sparkTint.g*twinkle,sparkTint.b*twinkle);
          }
          positions.needsUpdate=true;colors.needsUpdate=true;sparks.visible=progress>.015;
          // Frame the player on the right so the large HTML card can anchor the left.
          // The offset follows the viewport aspect ratio to keep the player visible on phones too.
          let viewWidth=2*Math.tan(35*Math.PI/360)*5.35*stageCamera.aspect,targetX=actor.p[0]-viewWidth*(.04+.015*progress);
          stageCamera.position.set(targetX+.12,1.28,5.35);stageCamera.lookAt(targetX,.92,0);
          stageRenderer.render(stageScene,stageCamera);
        },
        inspect(){
          let hairGeometry=[],skinnedMeshes=0,skinMeshesWithHeadBone=0;
          rig.headDetail?.traverse(o=>{
            if(!o.isMesh||!o.userData.hairLayer)return;
            let attribute=o.geometry.getAttribute('position');if(!attribute)return;
            let words=new Uint32Array(attribute.array.buffer,attribute.array.byteOffset,attribute.array.length),hash=2166136261;
            for(let word of words)hash=Math.imul(hash^word,16777619);
            hairGeometry.push({vertices:attribute.count,hash:hash>>>0});
          });
          rig.root.traverse(o=>{
            if(!o.isSkinnedMesh)return;skinnedMeshes++;
            if(o.skeleton.bones.includes(rig.bones.Head1.object))skinMeshesWithHeadBone++;
          });
          const limbLinks=[['L_UpperArm','L_Forearm'],['L_Forearm','L_Hand'],['R_UpperArm','R_Forearm'],['R_Forearm','R_Hand'],
            ['L_Thigh','L_Calf'],['L_Calf','L_Foot'],['R_Thigh','R_Calf'],['R_Calf','R_Foot']];
          let connectedLimbLinks=limbLinks.filter(([parent,child])=>{
            for(let bone=rig.bones[child]?.object;bone;bone=bone.parent)if(bone===rig.bones[parent]?.object)return true;
            return false;
          }).length;
          let posedJointCount=walkoutPoseBones.filter(name=>rig.bones[name]?.object.quaternion.angleTo(rig.bones[name].local)>.01).length;
          return {state:actor.walkoutState,rarityTheme:theme,sparkCount:sparkSeeds.length,hairStyle:rig.headDetail?.children.find(child=>child.userData?.hairStyle)?.userData.hairStyle,
            headBoneParented:rig.headDetail?.parent===rig.bones.Head1?.object,
            hairGeometry,sleeveCount:rig.walkoutSleeves.length,kitBindings:Object.fromEntries(['jersey','shorts','socks','boots'].map(role=>[role,!!rig.kitMaterials[role]])),
            groundedShadow:!!contactShadow&&contactShadow.geometry.type==='PlaneGeometry'&&Math.abs(contactShadow.position.y)<.01&&Math.abs(contactShadow.rotation.x+Math.PI/2)<.001,
            skinnedMeshes,skinMeshesWithHeadBone,connectedLimbLinks,posedJointCount};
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
    r.root.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();if(o.userData.walkoutSleeve)o.geometry.dispose();if(o.userData.kitDecal){o.material.map.dispose();o.material.dispose()}});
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




