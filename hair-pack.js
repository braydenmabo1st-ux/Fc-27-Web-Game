// Surface-fitted procedural hair. Geometry is cached and attached in head-bone space.
globalThis.createHairPack=function(T,{surface,localGeometry,V,inverse}){
  const styles={};
  const define=(names,volume,line)=>names.split(' ').forEach(n=>styles[n]={volume,line});
  define('bald',0,1.27);define('buzz',.045,1.29);
  define('low_fade',.13,1.28);define('mid_fade',.19,1.25);define('high_fade',.23,1.23);
  define('burst_fade',.22,1.26);define('taper_fade',.29,1.28);
  define('textured_crop',.42,1.38);define('crew_cut',.22,1.27);define('french_crop',.48,1.42);
  define('high_and_tight',.46,1.23);define('faux_hawk',.72,1.27);define('mohawk',1.25,1.27);
  define('side_part',.45,1.28);define('slick_back',.52,1.24);define('pompadour',.86,1.25);
  define('curtains',.60,1.45);define('layered_shag',.62,1.43);define('mullet',.48,1.36);
  define('curly_top',.66,1.34);define('curly_taper',.55,1.28);define('curly_medium',.83,1.44);
  define('afro_short',1.05,1.48);define('afro_large',1.65,1.56);
  define('cornrows',.11,1.28);define('box_braids',.30,1.31);define('locs_short',.48,1.35);
  define('locs_long',.58,1.38);define('twists_short',.62,1.35);
  define('long_straight',.53,1.40);define('long_wavy',.65,1.43);define('long_layered',.65,1.43);define('ponytail',.37,1.29);define('ponytail_high',.43,1.37);define('ponytail_low',.36,1.31);
  define('short_crop',.42,1.38);define('curly_puff',1.05,1.48);
  define('man_bun',.39,1.27);define('top_knot',.42,1.27);
  const hairCache=new Map();
  const aliases={none:'bald',short:'crew_cut',short_textured:'textured_crop',fade:'low_fade',
    curly:'curly_top',curly_puff:'afro_short',afro:'afro_large',dreadlocks:'locs_long',locs:'locs_long',
    short_crop:'textured_crop',long_layered:'layered_shag',
    braids:'box_braids',bun:'man_bun',long:'long_straight',long_curly:'long_wavy',headband:'crew_cut'};
  function hairGeometry(style,walkout=false){
    let cacheKey=(walkout?'walkout:':'match:')+style;
    if(hairCache.has(cacheKey))return hairCache.get(cacheKey);
    let curly=/curly|afro|twists/.test(style),fade=/fade|buzz|tight|crew|taper/.test(style);
    let long=/long|mullet|shag|curtains|ponytail|bun|knot|locs|braids/.test(style);
    let calibration=styles[style]||styles.textured_crop;
    let volume=style==='afro_large'?1.65:style==='afro_short'?1.05:curly?.63:fade?.10:.36;
    if(style==='high_and_tight')volume=.46;
    if(style==='pompadour')volume=.86;
    if(style==='buzz')volume=.055;
    volume=calibration.volume;
    let points=[],idx=[],coverage=[],uv=[];
    function line(a){
      let front=Math.cos(a),side=Math.abs(Math.sin(a));
      let t=front>0?calibration.line+.32*side*side:1.59+.39*(-front);
      if(/high_fade|high_and_tight/.test(style))t-=.18*side;
      if(style==='mid_fade'||style==='burst_fade')t-=.09*side;
      if(style==='taper_fade')t+=.04*Math.max(0,-front);
      if(/crop|curtains/.test(style))t+=.13*Math.max(0,front);
      return Math.min(2.02,t+.006*Math.sin(7*a));
    }
    const rows=style==='curly_taper'?32:12,cols=style==='curly_taper'?96:40;
    for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++){
      let u=j/rows,a=i*2*Math.PI/cols,t=Math.max(.001,u*line(a));
      let {p,n}=surface(a,t);
      let wave=curly?(.5+.5*Math.sin(a*11+u*18)*Math.cos(a*7-u*21)):.5+.5*Math.sin(a*19+u*5);
      if(style==='curly_taper')wave=.5+.5*Math.sin(a*23+u*42)*Math.cos(a*17-u*31);
      let lift=.09+.025*(1-u)+volume*Math.sin(Math.PI*u)**.75*(.65+.35*wave);
      let hawk=/mohawk|faux_hawk/.test(style),stripe=Math.max(0,1-Math.abs(n.x)/.40);
      if(hawk)lift=.045+(style==='mohawk'?1.25:.72)*stripe*Math.sin(Math.PI*u);
      if(/slick|part|pompadour/.test(style))lift+=.18*Math.max(0,Math.cos(a))*Math.sin(Math.PI*u);
      let edge=Math.min(1,(1-u)/.16);lift*=.15+.85*edge;
      p.addScaledVector(n,lift);points.push(...p.toArray());uv.push(i/cols,u);
      let fadeEdge=Math.min(1,(1-u)/(.16+.31*(1-Math.max(0,Math.cos(a)))));
      coverage.push(hawk?Math.min(1,stripe*3):fade?fadeEdge*fadeEdge*(3-2*fadeEdge):Math.min(1,.12+(1-u)*18));
      if(j<rows){let k=j*cols+i,m=j*cols+(i+1)%cols;idx.push(k,m,k+cols,m,m+cols,k+cols)}
    }
    let cap=localGeometry(points,idx);
    cap.setAttribute('coverage',new T.Float32BufferAttribute(coverage,1));
    cap.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    let extra=[];
    function append(geo,matrix){
      let g=geo.toNonIndexed();g.applyMatrix4(matrix);
      let p=g.getAttribute('position');for(let i=0;i<p.count;i++)extra.push(p.getX(i),p.getY(i),p.getZ(i));g.dispose();geo.dispose();
    }
    function blob(p,s){
      let m=new T.Matrix4().compose(p,new T.Quaternion(),V(...s));
      append(new T.SphereGeometry(1,8,5),m);
    }
    function strand(pts,r){
      let curve=new T.CatmullRomCurve3(pts);
      let segments=Math.max(6,pts.length*2),g=new T.TubeGeometry(curve,segments,r,5,false);
      let attr=g.getAttribute('position'),v=new T.Vector3();
      for(let j=0;j<=segments;j++){
        let center=curve.getPointAt(j/segments),taper=.22+.78*Math.sin(Math.PI*Math.min(.98,Math.max(.02,j/segments)))**.35;
        for(let k=0;k<=5;k++){let n=j*6+k;v.fromBufferAttribute(attr,n).sub(center).multiplyScalar(taper).add(center);attr.setXYZ(n,v.x,v.y,v.z)}
      }
      append(g,new T.Matrix4());
    }
    // Short, curved strands break up the crown on close-cropped styles.
    // The strips are merged into the shared hair geometry.
    if(/taper_fade|low_fade|mid_fade|high_fade|burst_fade|textured_crop|french_crop/.test(style)){
      for(let i=0;i<88;i++){
        let a=i*2.39996323,t=.13+1.02*Math.sqrt((i+.5)/88),strip=[];
        for(let j=0;j<=4;j++){
          let f=j/4,q=surface(a+.11*f,t+.055*f);
          let u=Math.min(.98,(t+.055*f)/1.35);
          let wave=.5+.5*Math.sin((a+.11*f)*19+u*5);
          let lift=.09+.025*(1-u)+volume*Math.sin(Math.PI*u)**.75*(.65+.35*wave);
          let p=q.p.addScaledVector(q.n,lift+.025+.02*Math.sin(f*Math.PI));
          let tangent=V(Math.cos(a),0,-Math.sin(a)).multiplyScalar(.023*(1-.8*f));
          strip.push(p.clone().sub(tangent),p.clone().add(tangent));
        }
        for(let j=0;j<4;j++)for(let k of [j*2,j*2+1,j*2+2,j*2+1,j*2+3,j*2+2])
          extra.push(...strip[k].toArray());
      }
    }
    if(style==='curly_taper'){
      // Tight fitted coils give the short tapered crown visible curl at showcase scale.
      for(let row=0;row<5;row++)for(let col=0;col<9;col++){
        let a=col*2*Math.PI/9+(row%2)*Math.PI/9,t=.20+row*.105;
        let pts=[];
        for(let j=0;j<=7;j++){
          let q=j/7,theta=q*Math.PI*3.2,ring=.085*Math.sin(q*Math.PI);
          let hit=surface(a+Math.cos(theta)*ring,t+Math.sin(theta)*ring*.62);
          let u=Math.min(.98,(t+Math.sin(theta)*ring*.62)/1.35);
          let lift=.10+volume*Math.sin(Math.PI*u)**.75*.68+.024*Math.sin(q*Math.PI);
          pts.push(hit.p.addScaledVector(hit.n,lift));
        }
        strand(pts,.067);
      }
    }
    if(curly&&style!=='curly_taper'){
      for(let i=0;i<54;i++){
        let a=i*2.39996323,t=.12+1.18*Math.sqrt((i+.5)/54);
        let {p,n}=surface(a,t);p.addScaledVector(n,.09+volume*.82);
        let r=style==='afro_large'?.29:.17;blob(p,[r,r*.85,r]);
      }
    }
    if(/cornrows|braids|locs|twists/.test(style)){
      for(let i=0;i<9;i++){
        let a=-1.35+i*2.7/8,pts=[];
        for(let j=0;j<=10;j++){
          let u=j/10,ang=a+(Math.abs(a)<.01?0:.12*Math.sin(u*Math.PI))*Math.sign(a);
          let t=1.27-u*1.18;
          let q=surface(ang,t);pts.push(q.p.addScaledVector(q.n,.17));
        }
        for(let j=1;j<=7;j++){let q=surface(Math.PI-a, j/7*1.8);pts.push(q.p.addScaledVector(q.n,.16))}
        if(style!=='cornrows'){
          let last=pts.at(-1),len=style==='locs_long'?5:style==='locs_short'?1.4:2.8;
          pts.push(last.clone().add(V(.08*Math.sin(i),-len*.5,-.25)),last.clone().add(V(.12*Math.sin(i*2),-len,-.35)));
        }
        strand(pts,style==='cornrows'?.10:.19);
      }
    }else if(!fade){
      for(let i=0;i<22;i++){
        let a=i*2*Math.PI/22,pts=[];
        for(let j=0;j<5;j++){
          let t=.18+j*.27,q=surface(a+.20*j/4,t),u=Math.min(.98,t/1.35);
          let lift=.09+.025*(1-u)+volume*Math.sin(Math.PI*u)**.75*.80;
          pts.push(q.p.addScaledVector(q.n,lift));
        }
        strand(pts,.045);
      }
    }
    if(long&&!/braids|locs/.test(style)){
      if(/bun|knot/.test(style))blob(V(0,style==='top_knot'?71.6:69.3,-3.4),[1.15,1.05,1.1]);
      else if(style.startsWith('ponytail')){
        let high=style!=='ponytail_low',y=high?68.6:66.5;
        blob(V(0,y,-3.45),[.78,.72,.72]);
        if(walkout){
          let tail=[V(0,y,-3.45),V(1.7,y-1,-3.85),V(4.4,y-2.6,-3),V(8,y-4.5,-1.35),V(8.8,y-6,-.35)];
          strand(tail,.84);
          for(let side of [-1,1])strand(tail.map(point=>point.clone().add(V(side*.3,0,.04))),.36);
        }else strand([V(0,y,-3.45),V(0,y-1.8,-4.55),V(.2,y-5.2,-4.9)],.68);
        if(high)for(let side of [-1,1])strand([V(side*.2,70.6,2.35),V(side*.45,69.5,3.05),V(side*.78,67.7,3.35)],.21);
      }
      else if(!/curtains/.test(style)){
        for(let i=-3;i<=3;i++)strand([V(i*.72,68.8,-2.6),V(i*.76,66,-3.5),V(i*.72,style==='mullet'?63:60.8,-3.8)],.43);
      }else for(let s of [-1,1])for(let i=0;i<3;i++)
        strand([V(s*(.5+i*.8),70.2,2.3),V(s*(.9+i*.8),68.8,4.2),V(s*(1.1+i*.8),67.4-i*.18,4.1)],.25);
    }
    let details=null;
    if(extra.length){
      details=new T.BufferGeometry();details.setAttribute('position',new T.Float32BufferAttribute(extra,3));
      details.applyMatrix4(inverse);details.computeVertexNormals();
    }
    let result={cap,details};hairCache.set(cacheKey,result);return result;
  }

  // A small repeating strand normal map shared read-only by the hair materials.
  let n=128,data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let i=(y*n+x)*4,w=Math.sin(x*1.57+Math.sin(y*.098)*.7);
    data.set([128+Math.round(w*24),128+Math.round(Math.cos(y*.29+x*.12)*4),250,255],i);
  }
  let normal=new T.DataTexture(data,n,n);normal.wrapS=normal.wrapT=T.RepeatWrapping;
  normal.repeat.set(3,2);normal.needsUpdate=true;
  function buildHairMesh(style,colorHex,walkout=false){
    style=aliases[style]||style||'bald';if(!styles[style])style='textured_crop';
    let group=new T.Group();group.name='Layered hair: '+style;group.userData.hairStyle=style;if(style==='bald')return group;
    let {cap,details}=hairGeometry(style,walkout),colors=[];
    let color=new T.Color(colorHex||'#383838');
    function addShell(offset,coverageScale,tint,ownsGeometry=true){
      let g=cap.clone(),position=g.getAttribute('position'),normalAttribute=g.getAttribute('normal'),cov=g.getAttribute('coverage');
      for(let i=0;i<position.count;i++){
        position.setXYZ(i,position.getX(i)+normalAttribute.getX(i)*offset,
          position.getY(i)+normalAttribute.getY(i)*offset,position.getZ(i)+normalAttribute.getZ(i)*offset);
        cov.setX(i,cov.getX(i)*coverageScale);
        colors.push(tint.r,tint.g,tint.b,Math.min(1,cov.getX(i)));
      }
      position.needsUpdate=true;cov.needsUpdate=true;g.computeVertexNormals();
      g.setAttribute('color',new T.Float32BufferAttribute(colors.splice(0),4));
      let mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:true,
        alphaTest:.015,roughness:walkout ? .68 : .86,normalMap:normal,normalScale:new T.Vector2(.18,.18),side:T.DoubleSide}));
      mesh.userData.hairLayer=true;mesh.userData.ownsGeometry=ownsGeometry;group.add(mesh);
    }
    if(walkout){
      addShell(0,.52,color.clone().multiplyScalar(.72));
      addShell(.004,.78,color.clone().multiplyScalar(.9));
      addShell(.008,1,color);
    }else{
      let g=cap.clone(),cov=g.getAttribute('coverage');
      for(let i=0;i<cov.count;i++)colors.push(color.r,color.g,color.b,Math.min(1,cov.getX(i)));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
      let mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:true,
        alphaTest:.015,roughness:.86,normalMap:normal,normalScale:new T.Vector2(.18,.18),side:T.DoubleSide}));
      mesh.userData.hairLayer=true;mesh.userData.ownsGeometry=true;group.add(mesh);
    }
    if(details){let mesh=new T.Mesh(details,new T.MeshStandardMaterial({color,roughness:walkout ? .72 : .88,side:T.DoubleSide}));
      mesh.userData.hairLayer=true;group.add(mesh)}
    return group;
  }
  return {buildHairMesh,styles:Object.keys(styles)};
};


