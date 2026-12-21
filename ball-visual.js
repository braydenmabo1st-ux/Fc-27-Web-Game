// Seamless spherical panel pattern, sampled on the unit sphere.
const BallVisual=(()=>{
  const radius=.11;
  function makeMap(){
    if(typeof document.createElement!=='function')return null;
    let canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
    let ctx=canvas.getContext('2d');if(!ctx)return null;
    const norm=v=>{let n=Math.hypot(...v);return v.map(x=>x/n)};
    const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    let g=(1+Math.sqrt(5))/2,vertices=[];
    for(let a of [-1,1])for(let b of [-g,g])vertices.push(norm([0,a,b]),norm([a,b,0]),norm([b,0,a]));
    let edge=(a,b)=>dot(a,b)>.44&&dot(a,b)<.46,centers=vertices.map(v=>({v,accent:true}));
    for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++){
      let a=vertices[i],b=vertices[j],c=vertices[k];
      if(edge(a,b)&&edge(b,c)&&edge(c,a))centers.push({v:norm(a.map((x,n)=>x+b[n]+c[n])),accent:false});
    }
    let image=ctx.createImageData(1024,512),px=image.data;
    let cos=[],sin=[];
    for(let x=0;x<1024;x++){let a=((x+.5)/1024-.5)*Math.PI*2;cos.push(Math.cos(a));sin.push(Math.sin(a))}
    for(let y=0;y<512;y++){
      let lat=(.5-(y+.5)/512)*Math.PI,cy=Math.cos(lat),sy=Math.sin(lat);
      for(let x=0;x<1024;x++){
        let vx=cy*cos[x],vz=cy*sin[x],best=-2,next=-2,id=0;
        for(let j=0;j<centers.length;j++){
          let v=centers[j].v,s=vx*v[0]+sy*v[1]+vz*v[2];
          if(s>best){next=best;best=s;id=j}else if(s>next)next=s;
        }
        let gap=best-next,seam=Math.max(0,1-gap/.007),edgeLight=Math.max(0,1-Math.abs(gap-.009)/.003);
        let accent=centers[id].accent,band=accent&&((vx*19+sy*13+vz*7)%1+1)%1<.17;
        let rgb=accent?(band?[245,153,42]:id%3===0?[23,102,191]:[21,64,135]):[244,243,232];
        let shade=1-seam*.45+edgeLight*.04,grain=1+Math.sin(x*1.7+y*2.3)*.007,i=(y*1024+x)*4;
        for(let k=0;k<3;k++)px[i+k]=Math.min(255,rgb[k]*shade*grain);
        px[i+3]=Math.round(255-seam*110);
      }
    }
    ctx.putImageData(image,0,0);return Engine.createTexture(canvas);
  }
  const material={roughness:.47,metalness:.015,texture:makeMap()};
  function render(b){
    let [x,y,z]=b.p;
    Engine.shadow(Engine.model([x,.008,z],[0,0,0],[radius*1.04,.004,radius*1.04]));
    let root=Engine.model(b.p,[b.spin,b.spin*.2,b.spin*.13],[radius*1.16,radius*1.16,radius*1.16]);
    Engine.draw('matchBall',root,'#ffffff',9,'#ffffff',material);
  }
  return {radius,render};
})();
