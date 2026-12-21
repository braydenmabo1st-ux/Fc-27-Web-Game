// Small bind-pose morphs apply the profile's facial proportions to the shared GLB.
globalThis.prepareFaceMorphs=function(T,root){
  let face=null;
  root.traverse(o=>{if(o.isSkinnedMesh&&o.material?.name==='texture_1')face=o});
  if(!face||!face.geometry.getAttribute('skinIndex'))return false;
  root.updateMatrixWorld(true);
  let geo=face.geometry.clone(),pos=geo.getAttribute('position'),names=['jaw','cheek','nose','chin','brow'];
  let arrays=names.map(()=>new Float32Array(pos.count*3));
  let a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3(),v=new T.Vector3();
  let jac=new T.Matrix3(),delta=new T.Vector3(),world=new T.Vector3();
  const worldAt=(i,x,y,z,out)=>face.applyBoneTransform(i,out.set(x,y,z)).applyMatrix4(face.matrixWorld);
  const gauss=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
  const smooth=x=>Math.max(0,Math.min(1,x));
  for(let i=0;i<pos.count;i++){
    let x0=pos.getX(i),y0=pos.getY(i),z0=pos.getZ(i);
    worldAt(i,x0,y0,z0,a);world.copy(a);
    worldAt(i,x0+1,y0,z0,b).sub(a);
    worldAt(i,x0,y0+1,z0,c).sub(a);
    worldAt(i,x0,y0,z0+1,d).sub(a);
    jac.set(b.x,c.x,d.x,b.y,c.y,d.y,b.z,c.z,d.z);
    if(Math.abs(jac.determinant())<1e-8)continue;
    jac.invert();
    let x=world.x,y=world.y,z=world.z,front=smooth((z-.5)/2);
    let effects=[
      [x*1.7*gauss(y,64.8,1.5)*front,0,0],
      [x*1.7*gauss(y,66.6,1.25)*front,0,0],
      [0,0,5*gauss(x,0,.85)*gauss(y,66.5,1.05)*front],
      [0,-3*gauss(x,0,1.5)*gauss(y,63.4,.85)*front,0],
      [0,0,3*gauss(y,69, .7)*gauss(x,0,2.5)*front]
    ];
    effects.forEach((e,k)=>{delta.set(...e).applyMatrix3(jac);arrays[k].set(delta.toArray(),i*3)});
  }
  geo.morphTargetsRelative=true;
  geo.morphAttributes.position=arrays.map((a,i)=>{let attr=new T.BufferAttribute(a,3);attr.name=names[i];return attr});
  face.geometry=geo;face.updateMorphTargets();return true;
};

