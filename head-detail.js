// Geometry is sampled from the supplied skinned face in bind pose. All detail
// meshes are attached in head-bone space and move with the cloned skeleton.
globalThis.createHeadDetailSystem=function(T,template){
  let face=null,head=null,eye=null;
  template.traverse(o=>{
    if(o.isMesh&&o.material?.name==='texture_1')face=o;
    if(o.isMesh&&o.material?.name==='texture_5')eye=o;
    if(o.isBone&&/Bip01_Head1$/.test(o.name))head=o;
  });
  if(!face||!head)throw Error('Expected face material and Head1 bone');
  template.updateMatrixWorld(true);
  // Both eyes use the same centered iris atlas. Project each eye independently
  // in bind space; the source atlas UVs place one iris off center.
  let eyeMasks=[];
  if(eye?.geometry.index&&eye.geometry.getAttribute('uv')){
    let geo=eye.geometry.clone(),uv=geo.getAttribute('uv'),index=geo.index;
    let groups=[{ids:new Set(),box:new T.Box3()},{ids:new Set(),box:new T.Box3()}],v=new T.Vector3();
    for(let k=0;k<index.count;k++){
      let i=index.getX(k);eye.getVertexPosition(i,v);v.applyMatrix4(eye.matrixWorld);
      let g=groups[v.x<0?0:1];g.ids.add(i);g.box.expandByPoint(v);
    }
    let eyeColors=new Float32Array(uv.count*3).fill(1);
    for(let g of groups){
      if(g.box.isEmpty())continue;
      let size=g.box.getSize(new T.Vector3());
      let c=g.box.getCenter(new T.Vector3()),caster=new T.Raycaster();
      function sampleUV(x,y){
        caster.set(new T.Vector3(x,y,25),new T.Vector3(0,0,-1));
        return caster.intersectObject(face,false)[0]?.uv;
      }
      let mid=sampleUV(c.x,g.box.min.y-size.y*.18);
      let l=sampleUV(c.x-size.x*.62,g.box.min.y-size.y*.18);
      let r=sampleUV(c.x+size.x*.62,g.box.min.y-size.y*.18);
      let top=sampleUV(c.x,g.box.min.y+size.y*.12);
      let bot=sampleUV(c.x,g.box.min.y-size.y*.48);
      if(mid&&l&&r&&top&&bot)eyeMasks.push({u:mid.x,v:mid.y,
        ru:Math.max(Math.abs(r.x-l.x)/2,.001),rv:Math.max(Math.abs(top.y-bot.y)/2,.001)});
      for(let i of g.ids){
        eye.getVertexPosition(i,v);v.applyMatrix4(eye.matrixWorld);
        let u=(v.x-g.box.min.x)/Math.max(.01,size.x),w=(v.y-g.box.min.y)/Math.max(.01,size.y);
        uv.setXY(i,.5+(u-.5)*.80,.5+(w-.5)*.82);
        // Soft upper and lower lid occlusion in the eye surface.
        let shade=1-.32*Math.pow(Math.abs(w-.45)/.55,3);
        eyeColors.set([shade,shade*.98,shade*.96],i*3);
      }
    }
    geo.setAttribute('color',new T.BufferAttribute(eyeColors,3));uv.needsUpdate=true;eye.geometry=geo;
  }
  const inverse=head.matrixWorld.clone().invert(),ray=new T.Raycaster();
  const center=new T.Vector3(0,67.85,.8),V=(x,y,z)=>new T.Vector3(x,y,z);
  const N=40,M=18,scalp=[];
  function cast(origin,direction){
    ray.set(origin,direction);let hit=ray.intersectObject(face,false)[0];
    return hit?.point.clone()||null;
  }
  function scalpPoint(a,t){
    let dir=V(Math.sin(a)*Math.sin(t),Math.cos(t),Math.cos(a)*Math.sin(t));
    let hit=cast(center.clone().addScaledVector(dir,16),dir.clone().negate());
    return {p:hit||center.clone().add(V(dir.x*3.5,dir.y*3.1,dir.z*4.1)),n:dir};
  }
  for(let j=0;j<=M;j++){
    let row=[];for(let i=0;i<N;i++)row.push(scalpPoint(i*2*Math.PI/N,Math.max(.001,j/M*2.02)));
    scalp.push(row);
  }
  function surface(a,t){
    let u=((a/(2*Math.PI)*N)%N+N)%N,v=Math.max(0,Math.min(M-.00001,t/2.02*M));
    let i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j;
    let sample=k=>scalp[k][i].p.clone().lerp(scalp[k][(i+1)%N].p,f);
    let p=sample(j).lerp(sample(j+1),g),n=p.clone().sub(center).normalize();
    return {p,n};
  }
  function localGeometry(points,indices,colors=null){
    let geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(indices);
    if(colors)geo.setAttribute('color',new T.Float32BufferAttribute(colors,colors.length/(points.length/3)));
    geo.applyMatrix4(inverse);geo.computeVertexNormals();return geo;
  }
  const beardCache=new Map();
  const hairPack=globalThis.createHairPack(T,{surface,localGeometry,V,inverse});
  globalThis.HairPack=hairPack;
  function facePoint(x,y){
    let p=cast(V(x,y,25),V(0,0,-1));return p?p.add(V(0,0,.055)):null;
  }
  // Alpha mask with soft edges and fine, deterministic hair grain.
  let beardCanvas=document.createElement('canvas');beardCanvas.width=256;beardCanvas.height=128;
  let bctx=beardCanvas.getContext('2d'),bi=bctx.createImageData(256,128);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){
    let u=(x+.5)/128-1,v=(y+.5)/64-1;
    let edge=Math.max(0,1-u*u-v*v),grain=.68+.32*Math.sin(x*2.7+y*.47)**2;
    let i=(y*256+x)*4;bi.data.set([255,255,255,Math.round(255*Math.min(1,edge*2.4)**1.5*grain)],i);
  }
  bctx.putImageData(bi,0,0);let beardMask=new T.CanvasTexture(beardCanvas);
  function beardGeometry(style){
    if(beardCache.has(style))return beardCache.get(style);
    let pos=[],idx=[],col=[],uv=[];
    function patch(nx,ny,point){
      let start=pos.length/3,valid=[];
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
        let u=i/nx,v=j/ny,[x,y,opacity]=point(u,v),p=facePoint(x,y);
        uv.push(u,v);valid.push(!!p);pos.push(...(p||V(x,y,0)).toArray());col.push(1,1,1,p?opacity:0);
        if(i<nx&&j<ny){let k=start+j*(nx+1)+i;idx.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1)}
      }
    }
    let feather=(u,v)=>Math.max(0,1-(2*u-1)**2-(2*v-1)**2)**1.5;
    if(/stubble|beard/.test(style)){
      let strength=style==='stubble'?.11:style==='heavy_stubble'?.43:style==='full_beard'?.82:.62;
      patch(26,10,(u,v)=>{
        let x=(u*2-1)*3.05,side=Math.abs(u*2-1);
        let bottom=63.15+side*.95,top=64.25+side*(style==='stubble'?1.05:2.1);
        let grain=.79+.21*Math.sin(u*173+v*91)*Math.cos(v*127-u*47);
        return [x,bottom+(top-bottom)*v,strength*feather(u,v)*grain];
      });
    }
    if(/beard|mustache|goatee/.test(style)){
      for(let side of [-1,1])patch(10,4,(u,v)=>{
        let x=side*(.10+u*1.35),y=65.1+v*.40+.06*Math.sin(u*Math.PI);
        return [x,y,.34*feather(u,v)];
      });
    }
    if(style==='goatee'||style==='soul_patch')patch(10,8,(u,v)=>{
      let w=style==='soul_patch'?.42:.8,x=(u*2-1)*w*(.65+.35*v);
      return [x,(style==='soul_patch'?64.1:63.4)+v*(style==='soul_patch'?.75:1.5),.42*feather(u,v)];
    });
    let geo=pos.length?localGeometry(pos,idx,col):null;if(geo)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));beardCache.set(style,geo);return geo;
  }
  function attach(model,bones,a,options={}){
    let bone=bones.Head1?.object;if(!bone)return false;
    let style=a.hairStyle||'bald',group=new T.Group();
    group.name='Procedural head detail';
    let hairColor=new T.Color(a.hairColorHex||'#383838'),skin=new T.Color(a.skinToneHex||'#aaa49e');
    group.add(hairPack.buildHairMesh(style,a.hairColorHex,options.walkout===true));
    let beard=a.facialHair||'none';
    if(beard!=='none'&&beard!=='clean_shaven'){
      let geo=beardGeometry(beard);
      if(geo)group.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:a.facialHairColorHex||a.hairColorHex||'#383838',
        map:beardMask,vertexColors:true,transparent:true,depthWrite:false,roughness:.88,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1})));
    }
    let acc=(a.accessories||[]).map(x=>String(x).toLowerCase().replace(/[ -]/g,'_'));
    if(acc.includes('headband')||a.hairStyle==='headband'){
      let pts=[],idx=[];
      for(let j=0;j<2;j++)for(let i=0;i<N;i++){
        let q=surface(i*2*Math.PI/N,1.34+j*.085);
        pts.push(...q.p.addScaledVector(q.n,.13).toArray());
        if(j===0){let k=i,n=(i+1)%N;idx.push(k,n,k+N,n,n+N,k+N)}
      }
      let band=localGeometry(pts,idx);band.userData.headOwned=true;
      group.add(new T.Mesh(band,new T.MeshStandardMaterial({color:'#e5e5df',roughness:.9,side:T.DoubleSide})));
    }
    model.traverse(o=>{if(o.isMesh&&o.material?.name==='texture_2')o.visible=false});
    bone.add(group);return group;
  }
  function dispose(group){
    group.traverse(o=>{if(o.isMesh){o.material.dispose();if(o.geometry.getAttribute('coverage')||o.geometry.userData.headOwned||o.userData.ownsGeometry)o.geometry.dispose()}});
  }
  return {attach,dispose,eyeMasks};
};
