// Anatomical surfaces shared by the articulated footballer rigs.
const FootballerRig=(()=>{
  const {V,createMesh}=Engine;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const TAU=Math.PI*2;
  const gauss=(x,s)=>Math.exp(-x*x/(s*s));
  function vertex(out,p,n,c=[1,1,1]){out.push(...p,...n,...c)}
  // Wrapped surfaces with normals derived from neighboring samples.
  function grid(rows,columns,point,reverse=false,colorAt=null){
    let points=Array.from({length:rows+1},(_,j)=>Array.from({length:columns},(_,i)=>point(j/rows,i*TAU/columns)));
    let normals=points.map((row,j)=>row.map((p,i)=>{
      let tangent=V.sub(row[(i+1)%columns],row[(i+columns-1)%columns]);
      let vertical=V.sub(points[Math.min(rows,j+1)][i],points[Math.max(0,j-1)][i]);
      return V.mul(V.norm(V.cross(tangent,vertical)),reverse?-1:1);
    }));
    let data=[];
    for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
      let k=(i+1)%columns;
      for(let [a,b] of [[j,i],[j,k],[j+1,k],[j,i],[j+1,k],[j+1,i]])
        vertex(data,points[a][b],normals[a][b],colorAt?colorAt(a/rows,b*TAU/columns):[1,1,1]);
    }
    return data;
  }
  // Rows contain y, half width, front depth, back depth and optional z offset.
  function profile(rows,t){
    let f=clamp(t,0,1)*(rows.length-1),i=Math.min(rows.length-2,Math.floor(f)),u=f-i;
    let a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)];
    return Array.from({length:5},(_,k)=>{
      let p=a[k]||0,q=b[k]||0,r=c[k]||0,s=d[k]||0;
      return .5*((2*q)+(-p+r)*u+(2*p-5*q+4*r-s)*u*u+(-p+3*q-3*r+s)*u*u*u);
    });
  }
  function shape(rows,detail=24,deform=null,subdiv=3){
    return grid((rows.length-1)*subdiv,detail,(t,a)=>{
      let [y,w,front,back,z]=profile(rows,t),x=Math.sin(a)*Math.max(.0001,w);
      let zz=z+Math.cos(a)*(Math.cos(a)>=0?front:back);
      return deform?deform([x,y,zz],a,t):[x,y,zz];
    });
  }
  // Tapered swept surfaces are used for brows, hair strands, laces and fingers.
  function sweep(points,radii,sides=8){
    let data=[],rings=[],norms=[];
    for(let i=0;i<points.length;i++){
      let tangent=V.norm(V.sub(points[Math.min(i+1,points.length-1)],points[Math.max(i-1,0)]));
      let ref=Math.abs(tangent[1])>.9?[1,0,0]:[0,1,0],u=V.norm(V.cross(tangent,ref)),v=V.cross(tangent,u);
      let ring=[],normal=[];
      for(let k=0;k<sides;k++){
        let a=k*TAU/sides,n=V.add(V.mul(u,Math.cos(a)),V.mul(v,Math.sin(a)));
        ring.push(V.add(points[i],V.mul(n,radii[i])));normal.push(n);
      }
      rings.push(ring);norms.push(normal);
    }
    for(let i=0;i<rings.length-1;i++)for(let k=0;k<sides;k++){
      let n=(k+1)%sides;
      for(let [j,s] of [[i,k],[i,n],[i+1,n],[i,k],[i+1,n],[i+1,k]])vertex(data,rings[j][s],norms[j][s]);
    }
    return data;
  }
  function join(...parts){return parts.flat()}
  function shifted(data,x,y,z){
    let out=data.slice();for(let i=0;i<out.length;i+=9){out[i]+=x;out[i+1]+=y;out[i+2]+=z}return out;
  }
  const torsoRows=[
    [-.015,.178,.111,.116],[.025,.185,.117,.120],[.07,.182,.114,.118],
    [.14,.171,.109,.109],[.27,.190,.125,.115],[.40,.226,.139,.125],
    [.49,.236,.122,.115],[.545,.20,.095,.10],[.58,.085,.073,.072]
  ];
  const headRows=[
    [0,.027,.047,.039,.012],[.017,.053,.067,.056,.005],
    [.044,.070,.077,.070,0],[.075,.082,.078,.085,-.006],
    [.105,.088,.079,.090,-.008],[.137,.088,.077,.093,-.008],
    [.166,.087,.080,.093,-.009],[.197,.083,.081,.087,-.010],
    [.222,.067,.067,.073,-.010],[.241,.038,.042,.043,-.010],[.25,.0001,.0001,.0001,-.010]
  ];
  function faceRelief(x,y){
    let eyes=gauss(Math.abs(x)-.033,.020)*gauss(y-.137,.013);
    let brow=gauss(Math.abs(x)-.032,.030)*gauss(y-.156,.011);
    let cheek=gauss(Math.abs(x)-.050,.024)*gauss(y-.103,.022);
    let bridge=gauss(x,.012)*gauss(y-.131,.040);
    let tip=gauss(x,.019)*gauss(y-.102,.016);
    let lip=gauss(x,.032)*gauss(y-.064,.010);
    let alar=gauss(Math.abs(x)-.016,.008)*gauss(y-.100,.008);
    let chin=gauss(x,.035)*gauss(y-.027,.016);
    let philtrum=gauss(x,.008)*gauss(y-.080,.012);
    return -.012*eyes+.007*brow+.012*cheek+.020*bridge+.018*tip+.008*alar+.006*lip+.008*chin-.003*philtrum;
  }
  function headPoint(p,a){
    let [x,y,z]=p,front=Math.pow(Math.max(0,Math.cos(a)),5);
    return [x,y,z+faceRelief(x,y)*front];
  }
  function faceZ(x,y){
    let [_,w,f,,z]=headAt(y);
    let c=Math.sqrt(Math.max(0,1-x*x/(w*w)));
    return z+f*c+faceRelief(x,y)*Math.pow(c,5);
  }
  function headAt(y){
    let lo=0,hi=1;
    for(let n=0;n<14;n++){let mid=(lo+hi)/2;if(profile(headRows,mid)[0]<y)lo=mid;else hi=mid}
    return profile(headRows,(lo+hi)/2);
  }
  function faceLine(points,radii){return sweep(points.map(([x,y,d])=>[x,y,faceZ(x,y)+(d||.001)]),radii)}
  function eyePatch(side,iris=false){
    let data=[],cx=side*.032,cy=.138,rx=iris?.0043:.0115,ry=iris?.0046:.0045;
    let p=(r,a)=>{
      let x=cx+Math.cos(a)*rx*r,y=cy+Math.sin(a)*ry*r*(iris?1:Math.abs(Math.sin(a))**.35);
      return [x,y,faceZ(x,y)+(iris?.0037:.0023)];
    };
    for(let i=0;i<12;i++){
      let a=i*TAU/12,b=(i+1)*TAU/12;
      for(let q of [p(0,0),p(1,a),p(1,b)])vertex(data,q,[0,0,1]);
    }
    return data;
  }
  let ears=[];
  for(let s of [-1,1]){
    let outer=shape([[-.033,.003,.007,.008],[-.022,.010,.015,.012],[0,.012,.018,.016],
      [.023,.010,.015,.012],[.030,.003,.005,.005]],18);
    ears.push(shifted(outer,s*.083,.104,-.015));
  }
  let brows=[],lids=[],eyeWhite=[],iris=[];
  for(let s of [-1,1]){
    brows.push(faceLine([[s*.015,.157],[s*.028,.161],[s*.043,.159],[s*.052,.154]],[.0006,.0028,.0024,.0006]));
    lids.push(faceLine([[s*.017,.138],[s*.029,.145],[s*.041,.144],[s*.047,.139]],[.0005,.0015,.0014,.0005]));
    eyeWhite.push(eyePatch(s));iris.push(eyePatch(s,true));
  }
  let mouth=faceLine([[-.026,.063],[-.012,.061],[0,.060],[.012,.061],[.026,.063]],[.0004,.0017,.0018,.0017,.0004]);
  const meshes={},sources={};
  const upload=(name,data)=>{meshes[name]=createMesh(data);sources[name]=new Float32Array(data)};
  upload('torso',shape(torsoRows,32,(p,a)=>{
    let [x,y,z]=p,front=Math.max(0,Math.cos(a));
    return [x,y,z+front*gauss(y-.39,.10)*gauss(Math.abs(x)-.105,.07)*.009];
  }));
  upload('hips',shape([[-.12,.118,.085,.090],[-.075,.157,.105,.108],
    [-.03,.179,.113,.116],[.025,.170,.106,.108]],28));
  upload('neck',shape([[-.025,.07,.06,.062],[.015,.069,.064,.065],[.07,.060,.060,.063],[.105,.063,.062,.064]],20));
  upload('headband',shape([[.166,.087,.081,.093,-.009],[.174,.089,.082,.095,-.009],[.183,.087,.081,.093,-.009]],32));
  upload('armband',shape([[-.14,.063,.068,.066],[-.11,.069,.072,.069],[-.08,.071,.073,.070]],24));
  upload('kneeSleeve',shape([[-.075,.055,.061,.067],[-.025,.052,.058,.060],[.025,.050,.055,.055]],24));
  // Sewn collar variants and small accessory surfaces share the same torso coordinates.
  upload('vCollar',join(
    sweep([[-.074,.588,.040],[-.041,.566,.071],[0,.548,.079]],[.004,.004,.004]),
    sweep([[0,.548,.079],[.041,.566,.071],[.074,.588,.040]],[.004,.004,.004])));
  upload('poloFlap',join(
    sweep([[-.071,.588,.036],[-.049,.565,.067],[-.025,.578,.074]],[.007,.010,.003]),
    sweep([[.071,.588,.036],[.049,.565,.067],[.025,.578,.074]],[.007,.010,.003])));
  upload('fingerTape',shape([[-.104,.009,.009,.009],[-.096,.010,.010,.010],[-.088,.009,.009,.009]],12));
  upload('collar',shape([[-.018,.089,.077,.080],[0,.088,.078,.081],[.014,.073,.067,.071]],24));
  let face=shape(headRows,48,headPoint);
  for(let i=0;i<face.length;i+=9){
    let [x,y,z]=face.slice(i,i+3),front=clamp(z*35,0,1);
    let cheek=front*gauss(Math.abs(x)-.049,.026)*gauss(y-.102,.024);
    let eye=front*gauss(Math.abs(x)-.033,.020)*gauss(y-.137,.015);
    face[i+6]=1-.025*eye;face[i+7]=1-.065*cheek-.07*eye;face[i+8]=1-.075*cheek-.06*eye;
  }
  upload('head',face);upload('ears',join(...ears));
  upload('brows',join(...brows));upload('lids',join(...lids));upload('eyes',join(...eyeWhite));
  upload('iris',join(...iris));upload('mouth',mouth);
  let pupils=[],glints=[],nostrils=[],upperLip=[];
  for(let s of [-1,1]){
    let x=s*.032,y=.138;
    function disc(cx,cy,r,depth){
      let out=[];
      for(let i=0;i<20;i++)for(let [xx,yy] of [[cx,cy],[cx+Math.cos(i*TAU/20)*r,cy+Math.sin(i*TAU/20)*r],
        [cx+Math.cos((i+1)*TAU/20)*r,cy+Math.sin((i+1)*TAU/20)*r]])
        vertex(out,[xx,yy,faceZ(xx,yy)+depth],[0,0,1]);
      return out;
    }
    pupils.push(disc(x,y,.0024,.0046));glints.push(disc(x-.0015,y+.002,.0009,.0052));
    nostrils.push(faceLine([[s*.010,.095],[s*.015,.094],[s*.019,.097]],[.0003,.0015,.0004]));
    upperLip.push(faceLine([[0,.065],[s*.009,.067],[s*.019,.065],[s*.026,.063]],[.0008,.0018,.0012,.0003]));
  }
  upload('pupils',join(...pupils));upload('glints',join(...glints));
  upload('nostrils',join(...nostrils));upload('upperLip',join(...upperLip));
  upload('lowerLip',faceLine([[-.019,.057],[0,.055],[.019,.057]],[.0005,.0021,.0005]));
  upload('mustache',join(
    faceLine([[-.028,.071],[-.016,.075],[-.004,.074]],[.0005,.003,.002]),
    faceLine([[.004,.074],[.016,.075],[.028,.071]],[.002,.003,.0005])));
  let beardRows=[[-.006,.023,.047,.033,.013],[.01,.048,.060,.043,.007],[.029,.065,.073,.055,.004],
    [.052,.073,.077,.063,0],[.077,.079,.080,.071,-.004]];
  // Hair follows the face surface. Coverage feathers at the cheek line and lips.
  function beardPatch(full){
    let rows=24,cols=48,points=[],coverage=[];
    for(let j=0;j<=rows;j++){
      let t=j/rows,row=[],colors=[];
      for(let i=0;i<=cols;i++){
        let a=(i/cols*2-1)*1.85,side=Math.abs(a),top=.047+.052*clamp((side-.28)/1.35,0,1);
        let bottom=full?-.036:-.009,y=mix(bottom,top,t),hy=clamp(y,0,.249),r=headAt(hy);
        let shrink=y<0?clamp(1+y/(full?.058:.025),.08,1):1;
        let x=Math.sin(a)*r[1]*shrink,z=r[4]+Math.cos(a)*(Math.cos(a)>=0?r[2]:r[3])*shrink;
        z+=faceRelief(x,hy)*Math.pow(Math.max(0,Math.cos(a)),5);
        let thick=(full?.005:.0025)*Math.sin(Math.PI*t);
        row.push([x+Math.sin(a)*(.001+thick),y,z+Math.cos(a)*(.001+thick)]);
        let edge=clamp((1-t)/.19,0,1)*clamp((1.85-side)/.25,0,1);
        let grain=.89+.07*Math.sin(a*93+y*670)*Math.sin(a*61-y*410);
        colors.push(clamp(edge*grain,0,1));
      }
      points.push(row);coverage.push(colors);
    }
    let data=[];
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      for(let [v,u] of [[j,i],[j,i+1],[j+1,i+1],[j,i],[j+1,i+1],[j+1,i]]){
        let dx=V.sub(points[v][Math.min(cols,u+1)],points[v][Math.max(0,u-1)]);
        let dy=V.sub(points[Math.min(rows,v+1)][u],points[Math.max(0,v-1)][u]);
        let c=coverage[v][u];vertex(data,points[v][u],V.norm(V.cross(dx,dy)),[c,c,c]);
      }
    }
    return data;
  }
  upload('beard',beardPatch(false));upload('fullBeard',beardPatch(true));
  upload('goatee',faceLine([[-.020,.064],[-.011,.045],[0,.035],[.011,.045],[.020,.064]],
    [.0006,.006,.009,.006,.0006]));
  upload('thigh',shape([[-.455,.045,.047,.052],[-.42,.061,.063,.067],[-.36,.075,.080,.075],
    [-.30,.080,.085,.080],[-.255,.084,.089,.083]],24,
    (p,a,t)=>[p[0],p[1],p[2]+Math.max(0,Math.cos(a))*Math.sin(Math.PI*t)*.006]));
  upload('shorts',shape([[-.308,.091,.103,.099],[-.28,.094,.105,.102],[-.15,.106,.117,.110],
    [-.03,.106,.112,.109],[.045,.080,.088,.087]],24));
  upload('shin',shape([[-.435,.040,.042,.047],[-.39,.047,.048,.054],[-.29,.055,.060,.065],
    [-.18,.064,.066,.083],[-.095,.060,.064,.072],[-.025,.048,.053,.055],[.018,.045,.049,.050]],24));
  upload('sock',shape([[-.405,.052,.057,.063],[-.30,.062,.069,.075],[-.19,.070,.076,.090],
    [-.095,.068,.074,.082],[-.065,.064,.071,.077]],24));
  upload('sockBand',shape([[-.016,.063,.070,.075],[0,.065,.071,.076],[.017,.061,.068,.073]],24));
  upload('upperArm',shape([[-.325,.043,.047,.047],[-.28,.050,.054,.054],[-.19,.059,.065,.059],
    [-.09,.068,.070,.066],[-.02,.070,.071,.069],[.035,.045,.051,.048]],24));
  upload('sleeve',shape([[-.165,.061,.066,.063],[-.13,.067,.070,.067],[-.05,.075,.075,.072],
    [.015,.067,.069,.065],[.044,.042,.048,.045]],24));
  upload('sleeveEdge',shape([[-.166,.062,.067,.064],[-.158,.064,.069,.066]],24));
  upload('forearm',shape([[-.30,.032,.035,.032],[-.25,.039,.040,.038],[-.16,.047,.049,.045],
    [-.075,.049,.051,.048],[-.02,.042,.045,.043],[.018,.038,.040,.039]],24));
  upload('wristBand',shape([[-.018,.036,.038,.036],[0,.037,.039,.037],[.018,.036,.038,.036]],20));
  let hand=shape([[-.093,.025,.018,.020],[-.077,.038,.021,.022],[-.035,.039,.023,.024],
    [0,.029,.019,.020],[.017,.025,.018,.018]],18);
  let fingers=[];
  for(let i=0;i<4;i++){
    let x=(i-1.5)*.017,len=[.046,.056,.052,.041][i];
    fingers.push(sweep([[x,-.071,.001],[x*1.04,-.089,.003],[x*1.06,-.075-len,.009],
      [x*1.05,-.081-len,.011]],[.008,.008,.006,.0015],7));
  }
  fingers.push(sweep([[-.026,-.027,.007],[-.042,-.048,.014],[-.049,-.067,.019],[-.047,-.076,.020]],[.012,.011,.008,.002],8));
  upload('hand',join(hand,...fingers));
  // Boot cross-sections run heel to toe. The upper and sole have separate surfaces.
  function bootSurface(sole=false){
    let rows=sole?[
      [-.083,.010,-.035,.005],[-.068,.038,-.034,.012],[0,.048,-.035,.013],
      [.105,.051,-.034,.012],[.180,.040,-.030,.010],[.205,.002,-.024,.003]
    ]:[
      [-.080,.012,.008,.031],[-.064,.038,.020,.043],[0,.046,.025,.048],
      [.070,.050,.008,.035],[.140,.046,-.004,.025],[.185,.030,-.010,.017],[.201,.002,-.016,.004]
    ];
    return grid((rows.length-1)*3,22,(t,a)=>{
      let [z,w,y,h]=profile(rows,t);
      return [Math.sin(a)*Math.max(.0001,w),y+Math.cos(a)*Math.max(.0001,h),z];
    },true);
  }
  upload('boot',bootSurface());upload('sole',bootSurface(true));
  let laces=[];
  for(let i=0;i<5;i++){
    let z=.005+i*.020,y=.075-i*.009;
    laces.push(sweep([[-.024,y-.006,z],[0,y,z+.008],[.024,y-.006,z+.012]],[.0015,.0024,.0015],6));
  }
  upload('laces',join(...laces));
  let studs=[];
  for(let z of [-.048,.045,.145])for(let x of [-.027,.027])
    studs.push(sweep([[x,-.038,z],[x,-.053,z],[x,-.060,z]],[.010,.008,.006],8));
  upload('studs',join(...studs));
  function hairPoint(style,t,a){
    let curly=['curly','curly_top','afro','long_wavy'].includes(style),fade=style.includes('fade')||style==='buzz';
    let puff=({afro:.075,curly_top:.032,curly:.029,long_wavy:.035,
      slick_back:.018,side_part:.018,curtains:.024,mullet:.019,
      buzz:.002,low_fade:.006,mid_fade:.009,high_fade:.013,burst_fade:.010,
      taper_fade:.008,french_crop:.017,textured_crop:.015})[style]??.011;
      let front=Math.cos(a),side=Math.abs(Math.sin(a));
      let line=front>=0?mix(fade?.168:.155,fade?.198:.205,front**3):mix(.155,.105,-front);
      if(style==='high_fade')line+=.025*Math.abs(Math.sin(a));
      if(style==='mid_fade')line+=.014*Math.abs(Math.sin(a));
      if(style==='taper_fade')line-=.012*Math.abs(Math.sin(a));
      if(style==='burst_fade')line+=.031*Math.abs(Math.sin(a))**4;
      if(style==='french_crop')line-=.016*Math.max(0,front)**4;
      if(style==='curtains')line-=.026*Math.max(0,front)**3*(.5+.5*Math.abs(Math.sin(a*2)));
      if(style==='buzz')line+=.008;
      if(style==='textured_crop')line-=.009*Math.max(0,front)**4;
      if(style==='side_part')line+=.012*Math.sin(a)*Math.max(0,front)**3;
      if(style==='mullet'||style==='long_wavy')line-=.025*Math.max(0,-front);
      line+=Math.max(0,front)*(Math.sin(13*a)*.0018+Math.sin(7*a)*.0028);
      let y=mix(line,.249,t),i=0;
      while(i<headRows.length-2&&headRows[i+1][0]<y)i++;
      let r=headRows[i],s=headRows[i+1],v=clamp((y-r[0])/(s[0]-r[0]),0,1);
      let w=mix(r[1],s[1],v),f=mix(r[2],s[2],v),b=mix(r[3],s[3],v),z=mix(r[4]||0,s[4]||0,v);
      let ridge=curly?Math.sin(a*13+t*24)*Math.sin(a*9-t*19)*.006:
        Math.sin(a*27+t*4)*(.0015+side*.0005);
      let edge=fade?Math.min(1,t*7):Math.min(1,.20+t*14);
      // The crown follows the scalp; curls and combed styles have distinct volumes.
      let crown=Math.sin(Math.PI*t)**.7;
      let lobe=style==='afro'?1+.08*Math.sin(a*9+t*18)*Math.sin(a*7-t*13):1;
      let sweep=style==='side_part'?1+.28*Math.sin(a)*crown:1;
      let thick=(.004+puff*crown*lobe*sweep+ridge)*(1-t*.92)*edge;
      return [Math.sin(a)*(w+thick),y+puff*t*t,z+front*((front>=0?f:b)+thick)];
  }
  function hairShell(style){
    let fade=style.includes('fade')||style==='buzz';
    return grid(18,40,(t,a)=>hairPoint(style,t,a),false,fade?(t,a)=>{
      let side=1-Math.max(0,Math.cos(a))**4;
      let q=clamp(t/(.12+side*(style==='high_fade'?.34:style==='mid_fade'?.26:.19)),0,1);
      let coverage=q*q*(3-2*q);return [coverage,coverage,coverage];
    }:null);
  }
  let styles=['short_textured','short','fade','low_fade','mid_fade','high_fade','burst_fade','taper_fade','buzz','textured_crop','french_crop',
    'curly','curly_top','afro','dreadlocks','locs','braids','cornrows','slick_back','curtains',
    'ponytail','long','long_curly','long_wavy','bun','headband','locs','locs_short','locs_long','box_braids',
    'side_part','mullet','man_bun','top_knot'];
  for(let style of styles)upload('hair:'+style,hairShell(style));
  let strands=[];
  for(let i=0;i<38;i++){
    let a=i*TAU/38,pts=[],radii=[];
    for(let j=0;j<7;j++){
      let t=.08+j*.135,theta=a+Math.sin(t*Math.PI)*.23;
      let p=hairPoint('short_textured',t,theta);
      p[0]+=Math.sin(theta)*.0015;p[2]+=Math.cos(theta)*.0015;
      pts.push(p);radii.push([.0003,.0015,.002,.002,.0017,.0011,.0002][j]);
    }
    strands.push(sweep(pts,radii,5));
  }
  upload('hairStrands',join(...strands));
  let curtains=[];
  for(let s of [-1,1])for(let i=0;i<7;i++){
    let x=s*(.006+i*.009),z=.072-Math.abs(x)*.20;
    curtains.push(sweep([[x*.5,.245,-.015],[x,.232,.038],[x*1.15,.206,z],
      [x*1.18,.184,z+.003],[x*1.2,.173+i*.002,z]],
      [.001,.005,.006,.004,.0006],7));
  }
  upload('curtainsLocks',join(...curtains));
  let rows=[];
  for(let i=-3;i<=3;i++){
    let a=i*.28,pts=[],rs=[];
    for(let j=0;j<=24;j++){
      let t=j/24,front=t<.5,level=front?.10+1.76*t:.98-1.56*(t-.5);
      let theta=front?a:Math.PI-a;
      if(i<0&&!front)theta=-Math.PI-a;
      let p=hairPoint('cornrows',clamp(level,0,1),theta);
      p[0]+=Math.sin(j*2.7)*.0015;p[1]+=.002+Math.cos(j*2.7)*.0013;
      pts.push(p);rs.push(.0015+.002*Math.sin(Math.PI*t));
    }
    rows.push(sweep(pts,rs,6));
  }
  upload('cornrowTracks',join(...rows));
  let locks=[],braids=[];
  for(let i=0;i<11;i++){
    let a=Math.PI*(.48+i/10*1.04),x=Math.sin(a)*.079,z=Math.cos(a)*.088-.010;
    locks.push(sweep([[x,.165,z],[x*1.08,.115,z-.006],[x*1.13,.057,z-.012],
      [x*1.1,-.015,z-.017],[x*1.04,-.073,z-.019]],[.009,.013,.013,.011,.003],9));
    let pts=[],rs=[];
    for(let j=0;j<15;j++){
      let t=j/14;pts.push([x*(1+t*.13)+Math.sin(t*TAU*3)*.003,.16-t*.25,z-.025*t+Math.cos(t*TAU*3)*.003]);
      rs.push(.009*(1-t*.65));
    }
    braids.push(sweep(pts,rs,7));
  }
  upload('locks',join(...locks));upload('braids',join(...braids));
  upload('bun',shape([[.105,.012,.015,.015,-.09],[.12,.039,.039,.039,-.11],
    [.153,.045,.045,.045,-.112],[.184,.031,.031,.031,-.108],[.19,.001,.001,.001,-.105]],22));
  upload('longHair',shape([[-.12,.048,.025,.032,-.078],[-.075,.064,.035,.044,-.080],
    [.02,.075,.047,.052,-.075],[.10,.079,.045,.053,-.058],[.16,.068,.040,.049,-.048]],26,
    (p,a,t)=>[p[0]+Math.sin(a*15)*.002,p[1],p[2]+Math.cos(a*15)*.003]));
  // Small, tapered curls sit on the scalp surface. Their placement is geometry,
  // independent of player identity or skin color.
  let curls=[];
  for(let row=0;row<4;row++)for(let i=0;i<13;i++){
    let a=(i+(row%2)*.5)*TAU/13,t=.17+row*.19,center=hairPoint('curly_top',t,a);
    let pts=[],r=[];
    for(let j=0;j<7;j++){
      let u=j/6,angle=u*TAU*1.15,rad=.006*(1-u*.62);
      pts.push([center[0]+Math.cos(a)*Math.cos(angle)*rad+Math.sin(a)*u*.004,
        center[1]+Math.sin(angle)*rad+.003*u,center[2]-Math.sin(a)*Math.cos(angle)*rad+Math.cos(a)*u*.004]);
      r.push(.0018*(1-u*.75));
    }
    curls.push(sweep(pts,r,5));
  }
  upload('curlTufts',join(...curls));
  let partLines=[];
  for(let i=0;i<13;i++){
    let a=-1.35+i*.22,pts=[],r=[];
    for(let j=0;j<8;j++){
      let t=.06+j*.123,theta=a+t*.7,p=hairPoint('slick_back',t,theta);
      p[0]+=Math.sin(theta)*.0015;p[2]+=Math.cos(theta)*.0015;
      pts.push(p);r.push(.0014*Math.sin(Math.PI*j/7)+.0002);
    }
    partLines.push(sweep(pts,r,5));
  }
  upload('combedRidges',join(...partLines));

  // Lower tessellation preserves the silhouette at broadcast distance.
  const low={};
  function lowUpload(name,data){low[name]=createMesh(data);sources['low:'+name]=new Float32Array(data)}
  const lowShape=(rows,n=16,deform=null)=>shape(rows,n,deform,1);
  lowUpload('torso',lowShape(torsoRows,20,(p,a)=>[p[0],p[1],p[2]+Math.max(0,Math.cos(a))*gauss(p[1]-.39,.1)*.004]));
  lowUpload('head',lowShape(headRows,24,headPoint));
  lowUpload('hips',lowShape([[-.12,.118,.085,.090],[-.075,.157,.105,.108],[-.03,.179,.113,.116],[.025,.170,.106,.108]]));
  lowUpload('neck',lowShape([[-.025,.07,.06,.062],[.015,.069,.064,.065],[.07,.06,.06,.063],[.105,.063,.062,.064]]));
  lowUpload('collar',lowShape([[-.018,.089,.077,.08],[0,.088,.078,.081],[.014,.073,.067,.071]]));
  for(let name of ['thigh','shorts','shin','sock','sockBand','upperArm','sleeve','sleeveEdge','forearm','wristBand']){
    // These surfaces have regular 24/20-sided rings and three subdivisions per row.
    // Retain every third ring and every second side, including the end rings.
    let data=sources[name],sides=name==='wristBand'?20:24;
    let rings=data.length/(sides*6*9),out=[];
    const at=(j,i)=>((j*sides+(i%sides))*6*9);
    for(let j=0;j<rings;j+=3)for(let i=0;i<sides;i+=2){
      let end=Math.min(rings,j+3),next=(i+2)%sides;
      function corner(row,col){
        let r=Math.min(row,rings-1),idx=at(r,col)+(row===rings?5*9:0);
        return Array.from(data.slice(idx,idx+9));
      }
      let a=corner(j,i),b=corner(j,next),c=corner(end,next),d=corner(end,i);
      out.push(...a,...b,...c,...a,...c,...d);
    }
    lowUpload(name,out.length?out:data);
  }
  for(let style of styles){
    let fade=style.includes('fade')||style==='buzz';
    lowUpload('hair:'+style,grid(7,18,(t,a)=>hairPoint(style,t,a),false,fade?(t,a)=>{
      let q=clamp(t/(.12+(1-Math.max(0,Math.cos(a))**4)*.22),0,1),v=q*q*(3-2*q);return [v,v,v];
    }:null));
  }

  const headNames=new Set(['head','ears','brows','lids','eyes','iris','pupils','glints','nostrils','mouth',
    'upperLip','lowerLip','mustache','beard','fullBeard','goatee','hairStrands','curtainsLocks',
    'cornrowTracks','locks','braids','bun','longHair','curlTufts','combedRidges']);
  const morphed=new Map();
  function meshFor(name,face,lod='match'){
    let isHead=headNames.has(name)||name.startsWith('hair:');
    let useLow=lod==='match'&&!!low[name],base=useLow?low[name]:meshes[name];
    if(!isHead||!face||!Object.values(face).some(Boolean))return base;
    let source=sources[(useLow?'low:':'')+name];if(!source)return base;
    let key=lod+'|'+name+'|'+[face.jaw,face.cheek,face.nose,face.chin,face.brow].join(',');
    if(morphed.has(key)){let m=morphed.get(key);morphed.delete(key);morphed.set(key,m);return m}
    function warp(x,y,z){
      let front=clamp((z+.005)/.075,0,1);
      return [x*(1+face.jaw*gauss(y-.043,.048)+face.cheek*.24*gauss(y-.103,.03)),
        y-face.chin*.12*gauss(y-.019,.033)+front*face.brow*.06*gauss(y-.157,.024),
        z+front*(face.nose*.09*gauss(x,.026)*gauss(y-.116,.043)+
          face.cheek*.07*gauss(Math.abs(x)-.048,.029)*gauss(y-.103,.029))];
    }
    let data=new Float32Array(source.length),eps=.0001;
    for(let i=0;i<source.length;i+=9){
      let [x,y,z,nx,ny,nz]=source.slice(i,i+6),p=warp(x,y,z);
      let dx=V.mul(V.sub(warp(x+eps,y,z),p),1/eps),dy=V.mul(V.sub(warp(x,y+eps,z),p),1/eps),dz=V.mul(V.sub(warp(x,y,z+eps),p),1/eps);
      let n=V.norm(V.add(V.add(V.mul(V.cross(dy,dz),nx),V.mul(V.cross(dz,dx),ny)),V.mul(V.cross(dx,dy),nz)));
      data.set([...p,...n,source[i+6],source[i+7],source[i+8]],i);
    }
    let mesh=createMesh(data);morphed.set(key,mesh);
    if(morphed.size>256){let oldest=morphed.keys().next().value;Engine.releaseMesh(morphed.get(oldest));morphed.delete(oldest)}
    return mesh;
  }
  function clearMorphs(){for(let m of morphed.values())Engine.releaseMesh(m);morphed.clear()}
  // Diagnostic measurements in unposed template space, in metres.
  // These are proximity checks and cannot certify intersections in animated poses.
  function auditGeometry(){
    let hair=[],beards=[];
    for(let style of styles){
      let min=Infinity,max=-Infinity,earHits=0,skullInside=0,count=0;
      for(let i=0;i<96;i++){
        let a=i*TAU/96,p=hairPoint(style,0,a),r=headAt(clamp(p[1],0,.249));
        let c=Math.cos(a),q=headPoint([Math.sin(a)*r[1],p[1],r[4]+c*(c>=0?r[2]:r[3])],a);
        let gap=(p[0]-q[0])*Math.sin(a)+(p[2]-q[2])*c;
        min=Math.min(min,gap);max=Math.max(max,gap);
      }
      let src=sources['hair:'+style];
      for(let i=0;i<src.length;i+=9){
        let [x,y,z]=src.slice(i,i+3);if(y<0||y>.249)continue;
        let r=headAt(y),dz=z-r[4],depth=dz>=0?r[2]:r[3];
        let a=Math.atan2(x/r[1],dz/depth),c=Math.cos(a);
        let q=headPoint([Math.sin(a)*r[1],y,r[4]+c*(c>=0?r[2]:r[3])],a);
        if((x-q[0])*Math.sin(a)+(z-q[2])*c<-.002)skullInside++;
        for(let s of [-1,1])if(((x-s*.083)/.012)**2+((y-.104)/.033)**2+((z+.015)/.018)**2<1)earHits++;
        count++;
      }
      hair.push({style,rootGapMin:min,rootGapMax:max,skullInsideVertices:skullInside,earOverlapVertices:earHits,sampledVertices:count});
    }
    for(let name of ['beard','fullBeard','goatee','mustache']){
      let src=sources[name],min=Infinity,max=-Infinity,n=0;
      for(let i=0;i<src.length;i+=9){let [x,y,z]=src.slice(i,i+3);
        if(y<.01||y>.24||Math.abs(x)>headAt(y)[1]*.95||z<0)continue;
        let d=z-faceZ(x,y);min=Math.min(min,d);max=Math.max(max,d);n++;
      }
      beards.push({name,samples:n,minFaceOffset:n?min:null,maxFaceOffset:n?max:null});
    }
    return {hair,beards,limitations:'Template-space proximity estimates. Ear volumes are approximate. Animated clipping and z-fighting require visual inspection.'};
  }
  return {meshes,styles,meshFor,clearMorphs,auditGeometry};
})();
