// Small native WebGL scene renderer. All geometry is volumetric.
// Shared full-pitch geometry; game, tactics, camera, officials and renderer use this source.
const PITCH_DIMENSIONS=Object.freeze({scale:1.18,halfLength:61.95,halfWidth:40.12,goalHalfWidth:4.3188,goalHeight:2.8792,goalDepth:2.36,penaltyDepth:19.47,penaltyHalfWidth:23.7888,goalAreaDepth:6.49,goalAreaHalfWidth:10.8088,penaltySpot:48.97,centerRadius:10.797,goalAreaRadius:9.15});globalThis.PITCH_DIMENSIONS=PITCH_DIMENSIONS;
const Engine = (() => {
  const canvas=document.getElementById('pitch');
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false})||canvas.getContext('webgl',{antialias:true,alpha:false});
  if(!gl) throw Error('WebGL is required. Enable hardware acceleration in your browser.');
  function resizeCanvas(){
    let dpr=Math.min(window.devicePixelRatio||1,1.6),rect=canvas.getBoundingClientRect();
    let cssWidth=rect.width||window.innerWidth||640,cssHeight=rect.height||window.innerHeight||360;
    let w=Math.max(1,Math.round(cssWidth*dpr)),h=Math.max(1,Math.round(cssHeight*dpr));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    gl.viewport(0,0,w,h);return [w,h];
  }
  window.addEventListener('resize',resizeCanvas,{passive:true});resizeCanvas();
  const V={
    add:(a,b)=>a.map((v,i)=>v+b[i]), sub:(a,b)=>a.map((v,i)=>v-b[i]),
    mul:(a,s)=>a.map(v=>v*s), dot:(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),
    cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
    norm:a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)}
  };
  function mm(a,b){let c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c}
  function model(p=[0,0,0],r=[0,0,0],s=[1,1,1]){
    let [x,y,z]=r, a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
    let rx=[1,0,0,0,0,a,b,0,0,-b,a,0,0,0,0,1];
    let ry=[c,0,-d,0,0,1,0,0,d,0,c,0,0,0,0,1];
    let rz=[e,f,0,0,-f,e,0,0,0,0,1,0,0,0,0,1];
    let m=mm(mm(ry,rx),rz);for(let j=0;j<3;j++)for(let i=0;i<3;i++)m[j*4+i]*=s[j];
    m[12]=p[0];m[13]=p[1];m[14]=p[2];return m;
  }
  function transform(m,p,w=1){return [0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]*w)}
  function look(eye,at){
    let z=V.norm(V.sub(eye,at)),x=V.norm(V.cross([0,1,0],z)),y=V.cross(z,x);
    return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,eye),-V.dot(y,eye),-V.dot(z,eye),1];
  }
  function perspective(fov,aspect,n,f){let t=1/Math.tan(fov/2);return [t/aspect,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]}
  const shader=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
  let prog=gl.createProgram();
  gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
    attribute vec3 pos; attribute vec3 normal; attribute vec3 color;
    uniform mat4 world; uniform mat4 vp;
    uniform mediump float surface; uniform mediump float sceneTime; uniform float crowdEnergy; uniform float goalWave;
    uniform vec3 netPoint; uniform float netForce;
    varying mediump vec3 n; varying mediump vec3 col; varying mediump vec3 w; varying mediump vec3 localP;
    void main(){
      vec3 q=pos;
      if(surface>4.5 && surface<5.5){
        float wave=sin(pos.x*0.65+pos.z*0.48-sceneTime*5.0);
        float jump=abs(sin(sceneTime*(2.0+crowdEnergy*2.0)+pos.x*0.9+pos.z*0.7));
        q.y+=jump*(0.025+crowdEnergy*0.085)+goalWave*(0.18+0.24*max(0.0,wave));
        q.x+=sin(sceneTime*1.8+pos.x*0.5+pos.z)*0.018;
      }
      if(surface>5.5 && surface<6.5)q.z+=sin(q.x*7.0-sceneTime*4.0)*q.x*0.13;
      if(surface>7.5 && surface<8.5){
        float impact=exp(-distance(pos,netPoint)*1.25)*netForce;
        q.x+=sign(pos.x)*impact*sin(sceneTime*19.0)*0.20;
      }
      vec4 p=world*vec4(q,1.0); w=p.xyz; localP=pos;
      vec3 a=world[0].xyz,b=world[1].xyz,c=world[2].xyz;
      n=normalize(a*normal.x/max(dot(a,a),0.000001)+b*normal.y/max(dot(b,b),0.000001)+c*normal.z/max(dot(c,c),0.000001));
      col=color;gl_Position=vp*p;
    }`));
  gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
    precision mediump float; varying mediump vec3 n; varying mediump vec3 col; varying mediump vec3 w; varying mediump vec3 localP;
    uniform vec3 tint; uniform vec3 accent; uniform vec3 eyePos;
    uniform float night; uniform float opacity; uniform mediump float surface;
    uniform vec3 crowdHome; uniform vec3 crowdAway; uniform mediump float sceneTime;
    uniform float usePbr; uniform float materialRoughness; uniform float materialMetalness;
    uniform float hasKitMap; uniform sampler2D kitMap;
    void main(){
      if(surface>11.5 && surface<12.5){
        float r=length(localP.xz);
        float fade=1.0-smoothstep(0.22,1.0,r);
        gl_FragColor=vec4(vec3(0.035,0.052,0.045),opacity*fade);
        return;
      }
      vec3 N=normalize(n),L=normalize(vec3(-0.45,0.9,0.35)),E=normalize(eyePos-w);
      float light=max(dot(N,L),0.0),hemi=0.5+0.5*N.y;
      float flood=0.0;
      for(int i=0;i<4;i++){
        float sx=(i<2?-1.0:1.0)*62.0;
        float sz=(mod(float(i),2.0)<0.5?-1.0:1.0)*42.0;
        vec3 delta=vec3(sx,20.0,sz)-w;float d2=max(dot(delta,delta),1.0);
        flood+=max(dot(N,normalize(delta)),0.0)*900.0/(d2+900.0);
      }
      light=clamp(light*(night>0.5?0.42:0.86)+flood*night*1.55,0.0,1.15);
      vec3 base=col*tint;
      if(surface>4.5 && surface<5.5){
        vec3 neutral=mix(vec3(0.20,0.27,0.31),vec3(0.75,0.72,0.65),col.b);
        base=col.r>0.01?crowdHome*(0.65+col.r*0.35):col.g>0.01?crowdAway*(0.65+col.g*0.35):neutral;
        float fog=smoothstep(72.0,148.0,distance(eyePos,w))*0.46;
        base=mix(base,vec3(0.19,0.25,0.32),fog);
      }
      if(surface>10.5 && surface<11.5){
        float horizon=clamp(normalize(w-eyePos).y*0.5+0.5,0.0,1.0);
        vec3 sky=mix(vec3(0.055,0.095,0.16),vec3(0.36,0.53,0.68),smoothstep(0.08,0.93,horizon));
        sky=mix(sky,vec3(0.83,0.61,0.39),(1.0-smoothstep(0.03,0.42,horizon))*0.16);
        base=sky;
      }
      if(surface>7.5 && surface<8.5)base=vec3(0.83,0.88,0.85);
      // The scalp mesh stores hair coverage in its vertex color.
      if(surface>9.5 && surface<10.5)base=mix(tint,accent,clamp(col.r,0.0,1.0));
      if(hasKitMap>0.5 && surface>8.5 && surface<9.5){
        vec3 P=normalize(localP);
        vec2 uv=vec2(atan(P.z,P.x)/6.2831853+0.5,asin(clamp(P.y,-1.0,1.0))/3.14159265+0.5);
        base=texture2D(kitMap,uv).rgb;
        float du=texture2D(kitMap,uv+vec2(0.000977,0.0)).a-texture2D(kitMap,uv-vec2(0.000977,0.0)).a;
        float dv=texture2D(kitMap,uv+vec2(0.0,0.001953)).a-texture2D(kitMap,uv-vec2(0.0,0.001953)).a;
        vec3 T=normalize(cross(N,vec3(0.0,1.0,0.001)));
        N=normalize(N+T*du*0.22+cross(T,N)*dv*0.22);
      }else if(hasKitMap>0.5){
        float u=1.0-atan(localP.z,localP.x)/6.2831853;
        float v=clamp((localP.y+0.015)/0.595,0.001,0.999);
        base=texture2D(kitMap,vec2(u,v)).rgb;
      }else if(surface>0.5 && surface<1.5){
        float stripe=1.0-smoothstep(0.08,0.10,abs(fract(localP.x*2.5+0.5)-0.5));
        base=mix(base,accent,stripe*0.30);
        float fade=1.0-smoothstep(2.0,12.0,length(eyePos-w));
        float weave=sin(localP.y*520.0)*sin(localP.x*460.0);
        base*=1.0+weave*0.045*fade;
      }
      float rough=surface>1.5&&surface<2.5?0.34:0.65;
      float spec=pow(max(dot(N,normalize(L+E)),0.0),mix(80.0,12.0,rough));
      float rim=pow(1.0-max(dot(N,E),0.0),3.0);
      vec3 lit=base*(0.34+0.18*hemi+0.48*light)+vec3(0.95,0.97,1.0)*(spec*0.11+rim*0.055);
      if(surface>3.5 && surface<4.5){
        // Skin uses a separate, softly lit response and never inherits kit tint.
        lit=base*(0.84+0.10*hemi+0.06*light)+vec3(1.0,0.93,0.86)*spec*0.055;
      }
      if(usePbr>0.5){
        float r=max(0.12,materialRoughness),a2=r*r*r*r;
        vec3 H=normalize(L+E);
        float nv=max(dot(N,E),0.001),nh=max(dot(N,H),0.0),vh=max(dot(E,H),0.0);
        float den=nh*nh*(a2-1.0)+1.0;
        float D=a2/(3.14159265*den*den+0.0001);
        float k=(r+1.0)*(r+1.0)/8.0;
        float G=(nv/(nv*(1.0-k)+k))*(light/(light*(1.0-k)+k));
        vec3 f0=mix(vec3(0.04),base,materialMetalness);
        vec3 F=f0+(1.0-f0)*pow(1.0-vh,5.0);
        vec3 glossy=D*G*F/(4.0*nv*max(light,0.001)+0.001);
        float ambient=surface>3.5&&surface<4.5?0.62:0.46;
        vec3 fillDir=normalize(vec3(0.55,0.38,-0.74));
        float back=max(dot(N,fillDir),0.0);
        vec3 fillTint=surface>3.5&&surface<4.5?vec3(1.0,0.89,0.79):vec3(0.78,0.88,1.0);
        lit=base*(ambient+0.14*hemi+(0.94-ambient)*light)*(1.0-materialMetalness*0.35)
          +base*fillTint*back*0.055+glossy*light*0.65+vec3(0.95,0.97,1.0)*rim*0.035;
      }
      if(surface>6.5 && surface<7.5){
        float scan=0.94+0.06*sin(w.x*3.0+w.z*2.0+sceneTime*1.5);
        lit=base*(1.05+night*0.65)*scan;
      }
      if(surface<0.5 && w.y<0.08 && abs(w.x)<62.0 && abs(w.z)<40.2){
        float turf=sin(w.x*41.0+w.z*17.0)*sin(w.z*37.0-w.x*13.0);
        float micro=sin(w.x*97.0+w.z*61.0)*sin(w.z*83.0-w.x*47.0);
        float mow=sin(w.x*0.18)*0.012;
        float detail=1.0+turf*0.018+micro*0.009+mow;
        lit*=detail*(1.0-smoothstep(92.0,142.0,length(eyePos-w))*0.16);
        float pools=0.0;
        for(int ix=0;ix<2;ix++)for(int iz=0;iz<2;iz++){
          vec2 lamp=vec2(float(ix)*126.0-63.0,float(iz)*102.0-51.0);
          pools+=1.0-smoothstep(25.0,110.0,distance(w.xz,lamp));
        }
        lit*=1.0+night*min(pools,1.0)*0.22;
      }
      lit=mix(lit,lit*vec3(0.79,0.89,1.08),night*(surface>3.5&&surface<4.5?0.08:0.30));
      vec3 x=max(lit,vec3(0.0));lit=clamp((x*(2.15*x+0.035))/(x*(2.0*x+0.52)+0.12),0.0,1.0);
      gl_FragColor=vec4(lit,opacity);
    }`));
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const attrs=['pos','normal','color'].map(n=>gl.getAttribLocation(prog,n));
  const uni=Object.fromEntries(['world','vp','tint','accent','eyePos','surface','night','opacity','sceneTime','crowdEnergy','goalWave','crowdHome','crowdAway','netPoint','netForce','usePbr','materialRoughness','materialMetalness','hasKitMap','kitMap'].map(n=>[n,gl.getUniformLocation(prog,n)]));
  const identity=model();
  const colors=new Map();
  function rgb(hex){
    if(Array.isArray(hex))return hex;
    if(!colors.has(hex)){let h=parseInt(hex.replace('#',''),16);colors.set(hex,[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255])}
    return colors.get(hex);
  }
  function vertex(out,p,n,c=[1,1,1]){out.push(...p,...n,...c)}
  function tri(out,a,b,c,n){vertex(out,a,n);vertex(out,b,n);vertex(out,c,n)}
  function quad(out,a,b,c,d,n){tri(out,a,b,c,n);tri(out,a,c,d,n)}
  function box(){
    let o=[],h=.5;
    for(let axis=0;axis<3;axis++)for(let sign of [-1,1]){
      let u=(axis+1)%3,v=(axis+2)%3,n=[0,0,0];n[axis]=sign;
      let p=(a,b)=>{let q=[0,0,0];q[axis]=sign*h;q[u]=a*h;q[v]=b*h;return q};
      quad(o,p(-1,-1),p(1,-1),p(1,1),p(-1,1),n);
    }return o;
  }
  function sphere(N=12,M=9){let o=[];
    const p=(i,j)=>{let a=i*Math.PI/M,b=j*2*Math.PI/N;return [Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)]};
    for(let i=0;i<M;i++)for(let j=0;j<N;j++){
      for(let [u,v] of [[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]]){let q=p(u,v);vertex(o,q,q)}
    }return o;
  }
  function octahedron(){
    let o=[],v=[[1,0,0],[0,0,1],[-1,0,0],[0,0,-1]];
    for(let i=0;i<4;i++)for(let y of [-1,1]){
      for(let p of [[0,y,0],v[i],v[(i+1)%4]])vertex(o,p,V.norm(p));
    }
    return o;
  }
  function flag(){
    let o=[];
    for(let i=0;i<8;i++)for(let j=0;j<3;j++){
      let p=(x,y)=>[x/8,y/3,0];
      quad(o,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),[0,0,1]);
    }
    return o;
  }
  function cylinder(){let o=[],N=12;
    for(let i=0;i<N;i++){
      let a=i*2*Math.PI/N,b=(i+1)*2*Math.PI/N;
      let A=[Math.cos(a),-.5,Math.sin(a)],B=[Math.cos(b),-.5,Math.sin(b)],C=[B[0],.5,B[2]],D=[A[0],.5,A[2]];
      for(let p of [A,B,C,A,C,D])vertex(o,p,[p[0],0,p[2]]);
      tri(o,[0,.5,0],D,C,[0,1,0]);tri(o,[0,-.5,0],B,A,[0,-1,0]);
    }return o;
  }
  function ring(){let o=[];for(let i=0;i<40;i++){
    let a=i*2*Math.PI/40,b=(i+1)*2*Math.PI/40;
    let p=(t,r)=>[Math.cos(t)*r,0,Math.sin(t)*r];
    quad(o,p(a,1),p(b,1),p(b,.86),p(a,.86),[0,1,0]);
  }return o}
  function timingRing(){
    let o=[],N=96,stops=[[0,[.96,.20,.24]],[.25,[1,.62,.13]],[.62,[.24,1,.40]],[.82,[1,.62,.13]],[1,[.96,.20,.24]]];
    const colorAt=t=>{let i=0;while(i<stops.length-2&&t>stops[i+1][0])i++;let [a,ca]=stops[i],[b,cb]=stops[i+1],u=(t-a)/(b-a);return ca.map((v,j)=>v+(cb[j]-v)*u)};
    const v=(p,c)=>vertex(o,p,[0,1,0],c);
    for(let i=0;i<N;i++){
      let a=i*2*Math.PI/N,b=(i+1)*2*Math.PI/N,ta=i/N,tb=(i+1)/N,ca=colorAt(ta),cb=colorAt(tb);
      let p=(t,r)=>[Math.cos(t)*r,0,Math.sin(t)*r],A=p(a,1),B=p(b,1),C=p(b,.84),D=p(a,.84);
      v(A,ca);v(B,cb);v(C,cb);v(A,ca);v(C,cb);v(D,ca);
    }return o;
  }
  function shadowDisc(){let o=[],N=48;for(let i=0;i<N;i++){
    let a=i*2*Math.PI/N,b=(i+1)*2*Math.PI/N;
    tri(o,[0,0,0],[Math.cos(b),0,Math.sin(b)],[Math.cos(a),0,Math.sin(a)],[0,1,0]);
  }return o}
  const raw={box:box(),ball:sphere(),matchBall:sphere(48,32),cyl:cylinder(),ring:ring(),timingRing:timingRing(),shadow:shadowDisc(),oct:octahedron(),flag:flag()};
  let bound=null,lastTint='',lastAccent='',lastSurface=-1,lastMaterial='',lastTexture=null,viewProjection=null,cameraEye=[0,0,0];
  function upload(data){let buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);bound=null;gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {buf,count:data.length/9}}
  function releaseMesh(mesh){if(!mesh)return;gl.deleteBuffer(mesh.buf);if(bound===mesh.buf)bound=null}
  const meshes=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,upload(v)]));
  function createTexture(source){
    let tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);lastTexture=undefined;return tex;
  }
  function releaseTexture(tex){
    gl.deleteTexture(tex);if(lastTexture===tex)lastTexture=undefined;
  }
  function cameraDistance(point){return Math.hypot(...V.sub(point,cameraEye))}
  function draw(mesh,m=identity,col='#ffffff',surface=0,accent='#ffffff',material=null){
    let obj=typeof mesh==='string'?meshes[mesh]:mesh;
    if(bound!==obj.buf){
      gl.bindBuffer(gl.ARRAY_BUFFER,obj.buf);
      attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)});
      bound=obj.buf;
    }
    gl.uniformMatrix4fv(uni.world,false,m);
    if(lastTint!==col){gl.uniform3fv(uni.tint,rgb(col));lastTint=col}
    if(lastSurface!==surface){gl.uniform1f(uni.surface,surface);lastSurface=surface}
    if(lastAccent!==accent){gl.uniform3fv(uni.accent,rgb(accent));lastAccent=accent}
    let materialKey=material?material.roughness+'/'+material.metalness:'legacy';
    if(lastMaterial!==materialKey){
      gl.uniform1f(uni.usePbr,material?1:0);
      gl.uniform1f(uni.materialRoughness,material?.roughness??.65);
      gl.uniform1f(uni.materialMetalness,material?.metalness??0);lastMaterial=materialKey;
    }
    let texture=material?.texture||null;
    if(texture!==lastTexture){
      gl.uniform1f(uni.hasKitMap,texture?1:0);
      if(texture){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(uni.kitMap,0)}
      lastTexture=texture;
    }
    gl.drawArrays(gl.TRIANGLES,0,obj.count);
  }
  function shadow(m){
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    let yaw=Math.atan2(m[2],m[0]),sx=Math.hypot(m[0],m[2]),sz=Math.hypot(m[8],m[10]);
    gl.uniform1f(uni.opacity,.24);draw('shadow',model([m[12],.024,m[14]],[0,yaw,0],[sx,1,sz]),'#101a14',12);
    gl.uniform1f(uni.opacity,1);gl.depthMask(true);gl.disable(gl.BLEND);
  }
  // Bake stadium geometry into one buffer.
  let batch=[];
  function bake(shape,p,r,s,col){
    let m=model(p,r,s),c=rgb(col),data=raw[shape];
    for(let i=0;i<data.length;i+=9){
      let q=transform(m,data.slice(i,i+3)),n=[0,1,2].map(k=>m[k]*data[i+3]/(s[0]*s[0])+m[4+k]*data[i+4]/(s[1]*s[1])+m[8+k]*data[i+5]/(s[2]*s[2]));
      vertex(batch,q,V.norm(n),c);
    }
  }
  function block(p,s,c,r=[0,0,0]){bake('box',p,r,s,c)}
  function rod(a,b,r,c){
    let d=V.sub(b,a),len=Math.hypot(...d),mid=V.mul(V.add(a,b),.5);
    let yaw=Math.atan2(d[0],d[2]),pitch=Math.acos(d[1]/len);
    bake('cyl',mid,[pitch,yaw,0],[r,len,r],c);
  }
  let seed=143;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  const P=PITCH_DIMENSIONS,L=P.halfLength,W=P.halfWidth,G=P.goalHalfWidth,GH=P.goalHeight,GD=P.goalDepth;
  block([0,-.55,0],[L*2+18,.9,W*2+18],'#243b31');
  for(let i=0;i<20;i++)block([-L+(i+.5)*(L/10),-.07,0],[L/10,.12,W*2],i%2?'#438b46':'#50994d');
  function line(x,z,sx,sz){block([x,.009,z],[sx,.014,sz],'#e4ead5')}
  let netSegments=[],ledPanels=[],floodPanels=[];
  function netRod(a,b,r){netSegments.push([a,b,r])}
  line(0,-W,L*2,.13);line(0,W,L*2,.13);line(-L,0,.13,W*2);line(L,0,.13,W*2);line(0,0,.13,W*2);
  function arc(cx,cz,rad,start,end){let count=Math.ceil((end-start)*rad*2);for(let i=0;i<count;i++){let a=start+(end-start)*i/count,b=start+(end-start)*(i+1)/count;let x=cx+rad*Math.cos((a+b)/2),z=cz+rad*Math.sin((a+b)/2);block([x,.014,z],[rad*(b-a)+.035,.015,.12],'#e4ead5',[0,-(a+b)/2-Math.PI/2,0]);}}
  arc(0,0,P.centerRadius,0,Math.PI*2);bake('cyl',[0,.005,0],[0,0,0],[.055,.012,.055],'#e9efdb');
  for(let sign of [-1,1]){
    for(let [depth,half] of [[P.penaltyDepth,P.penaltyHalfWidth],[P.goalAreaDepth,P.goalAreaHalfWidth]]){line(sign*(L-depth),0,.13,half*2);line(sign*(L-depth/2),half,depth,.13);line(sign*(L-depth/2),-half,depth,.13);}
    bake('cyl',[sign*P.penaltySpot,.005,0],[0,0,0],[.055,.012,.055],'#e9efdb');let gx=sign*L,back=sign*(L+GD);
    for(let z of [-G,G]){rod([gx,0,z],[gx,GH,z],.085,'#f2f2eb');rod([gx,GH,z],[back,GH*.86,z],.05,'#d1d9d4');rod([back,0,z],[back,GH*.86,z],.045,'#c7d1c9');for(let j=0;j<=5;j++)netRod([gx,j*GH/6,z],[back,j*GH/6,z],.018);for(let j=1;j<5;j++){let x=gx+(back-gx)*j/5;netRod([x,0,z],[x,GH-.34*j/5],.018)}}
    rod([gx,GH,-G],[gx,GH,G],.085,'#f2f2eb');for(let j=0;j<=18;j++){let z=-G+j*G*2/18;netRod([back,0,z],[back,GH*.86,z],.018);netRod([gx,GH,z],[back,GH*.86,z],.018)}for(let j=0;j<=5;j++)netRod([back,j*GH*.86/5,-G],[back,j*GH*.86/5,G],.018);
  }
  for(let x of [-L+.3,L-.3])for(let z of [-W+.3,W-.3])rod([x,0,z],[x,1.7,z],.035,'#e7e9d8');
  const glyph={
    F:['111','100','110','100','100'],L:['100','100','100','100','111'],C:['111','100','100','100','111'],
    '2':['111','001','111','100','111'],'7':['111','001','010','010','010'],
    K:['101','101','110','101','101'],I:['111','010','010','010','111'],
    O:['111','101','101','101','111'],V:['101','101','101','101','010'],E:['111','100','110','100','111']
  };
  function boardText(x,z,side,word){
    let unit=.105,start=-(word.length*4-1)*unit/2;
    [...word].forEach((ch,i)=>(glyph[ch]||[]).forEach((row,j)=>[...row].forEach((bit,k)=>{
      if(bit==='1')block([x-side*(start+(i*4+k)*unit),.79-j*unit,z],[unit*.86,unit*.86,.025],'#d4f77e');
    })));
  }
  for(let side of [-1,1]){
    for(let i=0;i<12;i++){
      let z=side*(W+6+i*1.1),y=.35+i*.48;
      block([0,y-.35,z],[L*2+20,.7,1.15],i%2?'#36454d':'#414d55');
    }
    for(let i=0;i<9;i++){
      let x=side*(L+6+i*1.05),y=.35+i*.48;
      block([x,y-.35,0],[1.1,.7,W*2+12],'#394852');
    }
    for(let x=-L;x<=L;x+=8){
      ledPanels.push([[x,.53,side*(W+3.5)],[7.8,1.02,.18],Math.round(x)%3?'#1c5472':'#286452']);
    }
    for(let z=-W;z<=W;z+=8)ledPanels.push([[side*(L+4),.5,z],[.18,1,7.8],'#20506c']);
  }
  for(let sx of [-1,1])for(let sz of [-1,1])for(let i=0;i<9;i++){
    let x=sx*(L+3+i*.8),z=sz*(W+3+i*.8),y=.4+i*.48;
    block([x,y-.3,z],[4,.6,4],'#394852');
  }
  for(let x of [-L-11,L+11])for(let z of [-W-11,W+11]){
    rod([x,0,z],[x,20,z],.27,'#65717b');block([x,20,z],[5,2,.8],'#89959a');
    for(let k=-2;k<=2;k++)floodPanels.push([[x+k*.85,20,z-Math.sign(z)*.45],[.64,1.45,.12],'#fff5c8']);
  }
  for(let side of [-1,1]){
    for(let y of [6.2,12.0,17.8])rod([-L-3,y,side*(W+7.5)],[L+3,y,side*(W+7.5)],.075,'#87969b');
    for(let x of [-L+9,L-9]){block([x,3.2,side*(W+6.1)],[8,4.4,.25],'#101820');block([x,5.55,side*(W+6.25)],[8,.25,.55],'#65757b');}
  }
  let stadium=upload(batch);batch=[];
  for(let [a,b,r] of netSegments)rod(a,b,r,'#ffffff');
  let nets=upload(batch);batch=[];
  function spectator(x,y,z,side){
    let v=rand(),c=v<.31?[.65+rand()*.35,0,0]:v<.62?[0,.65+rand()*.35,0]:[0,0,.15+rand()*.8];
    bake('box',[x,y+.28,z],[0,side?Math.PI/2:0,0],[.35,.45,.23],c);
    bake('oct',[x,y+.62,z],[0,0,0],[.13,.15,.13],c);
  }
  let crowdMeshes=[],crowdSpecs=[];
  for(let side of [-1,1]){
    for(let i=0;i<12;i++)for(let x=-L-8;x<L+8;x+=.57)crowdSpecs.push([x,.35+i*.48,side*(W+6+i*1.1),false]);
    for(let i=0;i<9;i++)for(let z=-W-6;z<W+6;z+=.6)crowdSpecs.push([side*(L+6+i*1.05),.35+i*.48,z,true]);
  }
  let crowdCursor=0,crowdScheduled=false;
  function buildCrowdSlice(){
    crowdScheduled=false;if(crowdCursor>=crowdSpecs.length)return;
    batch=[];let stop=Math.min(crowdCursor+180,crowdSpecs.length);
    for(;crowdCursor<stop;crowdCursor++)spectator(...crowdSpecs[crowdCursor]);
    if(batch.length)crowdMeshes.push(upload(batch));batch=[];
    if(crowdCursor<crowdSpecs.length)scheduleCrowdSlice();else crowdSpecs=[];
  }
  function scheduleCrowdSlice(){
    if(crowdScheduled)return;crowdScheduled=true;
    if(window.requestIdleCallback)window.requestIdleCallback(buildCrowdSlice,{timeout:700});
    else setTimeout(buildCrowdSlice,0);
  }
  batch=[];scheduleCrowdSlice();
  for(let [p,s,c] of [...ledPanels,...floodPanels])block(p,s,c);
  for(let [p,s] of ledPanels){
    block([p[0],.07,p[2]],[s[0]+.015,.06,s[2]+.015],'#61c8d2');
    block([p[0],1.03,p[2]],[s[0]+.015,.035,s[2]+.015],'#62a9bb');
  }
  for(let side of [-1,1])for(let x=-L;x<=L;x+=8)
    boardText(x,side*(W+3.5),side,['FC27','KICKOFF','LIVE'][Math.round((x+L)/8)%3]);
  let lights=upload(batch);batch=[];
  function beginScene(eye,at,night,atmos={}){
    globalThis.ModelBridge?.begin();gl.useProgram(prog);
    cameraEye=eye;
    let [w,h]=resizeCanvas();gl.enable(gl.DEPTH_TEST);
    gl.clearColor(...(night?[.018,.032,.065,1]:[.11,.18,.27,1]));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    viewProjection=mm(perspective(atmos.fov||.78,w/h,.15,350),look(eye,at));
    gl.uniformMatrix4fv(uni.vp,false,viewProjection);
    gl.uniform3fv(uni.eyePos,eye);gl.uniform1f(uni.night,night?1:0);gl.uniform1f(uni.opacity,1);
    gl.uniform1f(uni.sceneTime,(atmos.time||0)%300);gl.uniform1f(uni.crowdEnergy,atmos.energy||0);
    gl.uniform1f(uni.goalWave,atmos.goal||0);gl.uniform3fv(uni.crowdHome,rgb(atmos.home||'#75bce8'));
    gl.uniform3fv(uni.crowdAway,rgb(atmos.away||'#c82029'));
    gl.uniform3fv(uni.netPoint,atmos.netPoint||[1000,0,0]);gl.uniform1f(uni.netForce,atmos.netForce||0);
  }
  function frame(eye,at,night,atmos={}){
    beginScene(eye,at,night,atmos);
    draw('ball',model([0,18,0],[0,0,0],[170,110,170]),'#5a7797',11);draw(stadium);draw(nets,identity,'#ffffff',8);for(let crowd of crowdMeshes)draw(crowd,identity,'#ffffff',5);
    draw(lights,identity,'#ffffff',7);
    for(let x of [-L+.3,L-.3])for(let z of [-W+.3,W-.3])
      draw('flag',model([x,1.24,z],[0,x>0?Math.PI:0,0],[.76,.43,1]),'#f5cf38',6);
  }
  function showcaseFrame(eye,at,night,time){
    beginScene(eye,at,night,{fov:.70,time});
    gl.clearColor(...(night?[.025,.045,.085,1]:[.075,.12,.15,1]));
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    draw('cyl',model([0,-.105,0],[0,0,0],[1.4,.19,1.4]),'#273a3d',2);
    draw('ring',model([0,-.006,0],[0,0,0],[1.35,1,1.35]),'#66b8a7',7);
    shadow(model([0,.005,0],[0,0,0],[.36,.009,.46]));
  }
  function project(point){
    if(!viewProjection)return null;
    let m=viewProjection,q=[0,1,2,3].map(i=>m[i]*point[0]+m[4+i]*point[1]+m[8+i]*point[2]+m[12+i]);
    if(q[3]<=0)return null;
    return {x:(q[0]/q[3]*.5+.5)*canvas.clientWidth,y:(.5-q[1]/q[3]*.5)*canvas.clientHeight,
      visible:Math.abs(q[0]/q[3])<1&&Math.abs(q[1]/q[3])<1&&Math.abs(q[2]/q[3])<1};
  }
  function resumeNative(){
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(prog);
    bound=null;lastTint='';lastAccent='';lastSurface=-1;lastMaterial='';lastTexture=undefined;
  }
  function getRenderState(){return {gl,canvas,viewProjection,cameraEye}}
  return {getRenderState,resumeNative,resizeCanvas,V,mm,model,transform,draw,shadow,frame,showcaseFrame,rgb,createMesh:upload,releaseMesh,createTexture,releaseTexture,cameraDistance,project};
})();
