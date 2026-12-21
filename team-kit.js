// Procedural kit artwork. Colors come from the selected team's kit record.
globalThis.TeamKitArt=(()=>{
  const patterns={
    BOU:'stripes',NEW:'stripes',ATM:'stripes',ATH:'stripes',BAR:'halves',
    RSO:'stripes',BVB:'pinstripes',B04:'jacquard',BMG:'sash',SGE:'stripes',
    SVW:'hoops',VFB:'band',NFO:'jacquard',LIV:'jacquard',MUN:'jacquard',
    RMA:'jacquard',MCI:'jacquard',ARS:'jacquard',CHE:'jacquard',
    ARG:'stripes',CRO:'checks',NED:'jacquard',JPN:'jacquard',
    USA:'stripes',PER:'sash',GER:'jacquard',FRA:'jacquard',BRA:'jacquard'
  };
  const cache=new Map(),fabricCache=new WeakMap(),crestCache=new Map();
  function loadCrest(kit){
    let entry=globalThis.CREST_INDEX?.[kit.name];
    if(!entry){
      let matches=Object.values(globalThis.CREST_INDEX||{}).filter(v=>v.id===kit.id);
      if(matches.length===1)entry=matches[0];
    }
    if(!entry)return Promise.resolve(null);
    if(!crestCache.has(entry.path)){
      crestCache.set(entry.path,new Promise(resolve=>{
        let image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=entry.path;
      }));
    }
    return crestCache.get(entry.path);
  }
  function generateTeamKitTexture(kit,options={}){
    let role=options.role||'jersey',p=options.player||{},base=role==='shorts'?(kit.short||kit.color):kit.color;
    base=base||'#ffffff';let trim=kit.trim||'#222222',pattern=kit.variant==='away'?'jacquard':patterns[kit.id]||'jacquard';
    let key=JSON.stringify([kit.id,kit.kitSource,base,trim,pattern,role,p.id,p.shirtName||p.name,p.number]);
    if(cache.has(key))return cache.get(key);
    let c=document.createElement('canvas');c.width=c.height=1024;let x=c.getContext('2d');
    x.fillStyle=base;x.fillRect(0,0,1024,1024);
    if(role==='jersey'){
      for(let side=0;side<2;side++){
        x.save();x.translate(side*512,0);if(side===1){x.translate(512,0);x.scale(-1,1)}x.beginPath();x.rect(0,0,512,1024);x.clip();
        if(pattern==='stripes'||pattern==='pinstripes'){
          x.globalAlpha=pattern==='stripes'?.9:.5;x.fillStyle=trim;
          for(let i=0;i<512;i+=85)x.fillRect(i,0,pattern==='stripes'?32:3,1024);
        }else if(pattern==='halves'){
          x.fillStyle=trim;x.fillRect(256,0,256,1024);
        }else if(pattern==='hoops'||pattern==='band'){
          x.fillStyle=trim;for(let y=pattern==='band'?390:0;y<1024;y+=pattern==='band'?1200:180)x.fillRect(0,y,512,pattern==='band'?170:65);
        }else if(pattern==='sash'){
          x.fillStyle=trim;x.beginPath();x.moveTo(0,40);x.lineTo(85,0);x.lineTo(512,870);x.lineTo(512,1024);x.closePath();x.fill();
        }else if(pattern==='checks'){
          x.globalAlpha=.65;x.fillStyle=trim;for(let y=0;y<1024;y+=65)for(let i=0;i<512;i+=65)if(((i/65+y/65)&1)===0)x.fillRect(i,y,65,65);
        }else{
          x.globalAlpha=.035;x.strokeStyle=trim;x.lineWidth=3;
          for(let y=-512;y<1100;y+=38){x.beginPath();x.moveTo(0,y);x.lineTo(256,y+140);x.lineTo(512,y);x.stroke()}
        }
      if(kit.id==='RMA'&&kit.variant!=='away'){
          x.globalAlpha=1;
          x.fillStyle='#26344b';
          for(let k=0;k<3;k++){x.fillRect(42+k*19,0,8,220);x.fillRect(462-k*19,0,8,220)}
          x.fillStyle='#c2a45b';x.fillRect(36,216,60,4);x.fillRect(416,216,60,4);
        }
        x.restore();
      }
      // Back panel name and number, in the UV space used by prepareKitUV.
      x.fillStyle=kit.ink||'#ffffff';if(!kit.ink)x.fillStyle=light(base)?'#26344b':'#f6f2e8';
      x.textAlign='center';x.textBaseline='middle';x.font='bold 37px Arial';
      x.fillText((p.shirtName||p.name?.split(' ').at(-1)||'').toUpperCase(),768,215,390);
      x.font='bold 220px Arial';x.fillText(String(p.number||''),768,470,360);
    }else{
      x.fillStyle=trim;
      if(role==='socks'){x.fillRect(0,55,1024,24);x.fillRect(0,110,1024,9)}
      else for(let i of [22,48,74,934,960,986])x.fillRect(i,0,8,1024);
    }
    // Fine, low-contrast knit over the dye.
    x.fillStyle='#00000009';for(let y=0;y<1024;y+=4)x.fillRect(0,y,1024,1);
    if(role==='jersey'){
      for(let side=0;side<2;side++){
        let l=side*512;
        x.drawImage(c,l+26,0,1,1024,l,0,26,1024);
        x.drawImage(c,l+485,0,1,1024,l+486,0,26,1024);
      }
    }
    cache.set(key,c);return c;
  }
  function light(h){return parseInt(h.slice(1,3),16)*.3+parseInt(h.slice(3,5),16)*.59+parseInt(h.slice(5,7),16)*.11>150}
  function fabric(T){
    if(fabricCache.has(T))return fabricCache.get(T);
    let n=128,data=new Uint8Array(n*n*4),rough=new Uint8Array(n*n*4);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      let i=(y*n+x)*4,dx=Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2),dy=Math.cos(x*Math.PI/2)*Math.sin(y*Math.PI/2);
      data.set([128+dx*21,128+dy*21,252,255],i);
      let r=222+Math.round(10*dx*dy);rough.set([r,r,r,255],i);
    }
    const tex=a=>{let t=new T.DataTexture(a,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(12,12);t.needsUpdate=true;return t};
    let maps={normal:tex(data),roughness:tex(rough)};fabricCache.set(T,maps);return maps;
  }
  return {generateTeamKitTexture,fabric,light,loadCrest};
})();
globalThis.generateTeamKitTexture=TeamKitArt.generateTeamKitTexture;
