// Canonical game catalog. Event names correspond to the match engine's action hooks.
globalThis.FC27_PLAYSTYLES=Object.freeze(Object.fromEntries([
  ['finesse_shot','Finesse Shot',"Scoring",'finesse'],
  ['chip_shot','Chip Shot',"Scoring",'chip'],
  ['power_shot','Power Shot',"Scoring",'powerShot'],
  ['dead_ball','Dead Ball',"Scoring",'deadBall'],
  ['precision_header','Precision Header',"Scoring",'header'],
  ['acrobatic','Acrobatic',"Scoring",'acrobatic'],
  ['low_driven_shot','Low Driven Shot',"Scoring",'lowDriven'],
  ['gamechanger','Gamechanger',"Scoring",'trivela','finesse'],
  ['incisive_pass','Incisive Pass',"Passing",'through'],
  ['pinged_pass','Pinged Pass',"Passing",'pass'],
  ['long_ball_pass','Long Ball Pass',"Passing",'lob'],
  ['tiki_taka','Tiki Taka',"Passing",'shortPass'],
  ['whipped_pass','Whipped Pass',"Passing",'cross'],
  ['inventive','Inventive',"Passing",'inventive','trivela'],
  ['technical','Technical',"Ball Control",'turn'],
  ['rapid','Rapid',"Ball Control",'rapidSprint','carry'],
  ['first_touch','First Touch',"Ball Control",'receive'],
  ['trickster','Trickster',"Ball Control",'trick','turn'],
  ['press_proven','Press Proven',"Ball Control",'shield'],
  ['jockey','Jockey',"Defending",'jockey'],
  ['block','Block',"Defending",'block'],
  ['intercept','Intercept',"Defending",'intercept'],
  ['anticipate','Anticipate',"Defending",'stand','receive'],
  ['slide_tackle','Slide Tackle',"Defending",'slide'],
  ['aerial_fortress','Aerial Fortress',"Defending",'header','keeperCatch'],
  ['quick_step','Quick Step',"Physical",'burst'],
  ['relentless','Relentless',"Physical",'stamina'],
  ['long_throw','Long Throw',"Physical",'throwIn'],
  ['bruiser','Bruiser',"Physical",'stand'],
  ['enforcer','Enforcer',"Physical",'stand','shield'],
  ['far_throw','Far Throw',"Goalkeeper",'keeperThrow'],
  ['footwork','Footwork',"Goalkeeper",'keeperSave'],
  ['cross_claimer','Cross Claimer',"Goalkeeper",'keeperCatch'],
  ['one_v_one_close_down','1v1 Close Down',"Goalkeeper",'keeperRush'],
  ['far_reach','Far Reach',"Goalkeeper",'keeperReach'],
  ['deflector','Deflector',"Goalkeeper",'keeperParry']
].map(([id,name,category,...events])=>[id,Object.freeze({id,name,category,
  accentColor:({Scoring:'#ef805e',Passing:'#62aaf0','Ball Control':'#ae8df1',Defending:'#5ed2a6',Physical:'#e5ac61',Goalkeeper:'#69c6cf'})[category],
  plusColor:'#f5c653',triggerEvent:events[0],events:Object.freeze(events),
  description:name+' action proficiency.'})])));
const PlayStyles=(()=>{
  const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const byName=new Map(Object.values(FC27_PLAYSTYLES).map(d=>[normalize(d.name),d.id]));
  const aliases={flair:'gamechanger','game changer':'gamechanger','power header':'precision_header',aerial:'aerial_fortress',trivela:'gamechanger','rush out':'one_v_one_close_down',rush_out:'one_v_one_close_down','1v1_close_down':'one_v_one_close_down','1v1 close down':'one_v_one_close_down','1v1 close-down':'one_v_one_close_down'};
  function resolve(s){return FC27_PLAYSTYLES[s]?.id||byName.get(normalize(s))||aliases[normalize(s)]||null}
  const catalog=Object.fromEntries(Object.values(FC27_PLAYSTYLES).map(d=>[d.name,d]));
  for(let [name,id] of Object.entries(aliases))catalog[name.replace(/\b\w/g,c=>c.toUpperCase())]=FC27_PLAYSTYLES[id];
  function setStyles(p,base=[],plus=[]){
    let enhanced=[...new Set(plus.map(resolve).filter(Boolean))].slice(0,3);
    let standard=[...new Set(base.map(resolve).filter(Boolean))].filter(id=>!enhanced.includes(id));
    p.playStylesPlus=enhanced.map(id=>FC27_PLAYSTYLES[id].name);
    p.playStylePlus=p.playStylesPlus[0]||null;
    p.playStyles=standard.map(id=>FC27_PLAYSTYLES[id].name);
  }
  function plusList(p){return [...new Set((p?.playStylesPlus||[p?.playStylePlus]).map(resolve).filter(Boolean))]}
  function isPlus(p,s){return plusList(p).includes(resolve(s))}
  function normalList(p){let r=p?.roster||p,enhanced=plusList(r);return [...new Set((r?.playStyles||[]).map(resolve).filter(id=>id&&!enhanced.includes(id)))].map(id=>FC27_PLAYSTYLES[id].name)}
  function list(p){let r=p?.roster||p;return [...normalList(r),...plusList(r).map(id=>FC27_PLAYSTYLES[id].name)]}
  function matches(p,event){return list(p).filter(s=>FC27_PLAYSTYLES[resolve(s)].events.includes(event))}
  function scale(p,event){let found=matches(p,event),r=p?.roster||p;return found.some(s=>isPlus(r,s))?1.15:found.length?1.06:1}
  function activate(p,event,time){
    let found=matches(p,event),r=p?.roster||p;
    if(found.length&&p?.roster){
      let next=found.find(s=>isPlus(r,s))||found[0],id=resolve(next),plus=isPlus(r,next);
      p.stylePulse=next;p.stylePulseUntil=time+1.4;
      if(plus)globalThis.PlayStylePopups?.trigger(p.id,id,true,time,r);
    }
    return scale(p,event);
  }
  function badge(name,plus=false){let id=resolve(name);return id?PlayStyleIconRenderer.badge(id,plus,FC27_PLAYSTYLES[id].name):''}
  // Existing rating-based assignments are preserved by the enrichment pass below.
  const stars={
    'erling haaland':'Power Header','kylian mbappe':'Quick Step','jude bellingham':'First Touch',
    'vinicius junior':'Rapid','vinicius jr.':'Rapid','mohamed salah':'Finesse Shot',
    'kevin de bruyne':'Incisive Pass','rodri':'Tiki Taka','harry kane':'Finesse Shot',
    'lionel messi':'Technical','lamine yamal':'Flair','virgil van dijk':'Aerial',
    'gianluigi donnarumma':'Far Reach','thibaut courtois':'Far Reach','manuel neuer':'Rush Out',
    'alisson':'Far Reach','pedri':'Tiki Taka','jamal musiala':'Technical',
    'bukayo saka':'Finesse Shot','martin odegaard':'Incisive Pass',
    'antoine griezmann':'Finesse Shot','neymar':'Flair','cristiano ronaldo':'Power Header',
    'federico valverde':'Power Shot'
  };
  function enrich(teams){
    for(let team of teams)for(let p of team.players){
      let r=p.ratings||{},pos=p.pos,gk=pos==='GK',build=p.appearance?.build;
      p.heightCm=Number.isFinite(p.heightCm)&&p.heightCm>140?p.heightCm:gk?190:['CB','ST'].includes(pos)?185:179;
      p.weightKg=Number.isFinite(p.weightKg)&&p.weightKg>40?p.weightKg:
        Math.round((p.heightCm/100)**2*(build==='stocky'?24:build==='lean'?21.5:22.5));
      p.preferredFoot=['Left','Right'].includes(p.preferredFoot)?p.preferredFoot:'Right';
      p.altPositions=[...new Set((p.altPositions||p.alternatePositions||[]).filter(x=>
        typeof x==='string'&&/^(GK|CB|LB|RB|LWB|RWB|CDM|CM|CAM|LM|RM|LW|RW|CF|ST|LF|RF)$/.test(x)&&x!==pos))];
      let choices=gk?[['Far Reach',r.GK?.diving],['Deflector',r.GK?.reflexes],['1v1 Close Down',r.PAC],
        ['Cross Claimer',r.GK?.handling],['Far Throw',r.GK?.kicking],['Footwork',r.GK?.positioning]]:
        ['CB','LB','RB','LWB','RWB','CDM'].includes(pos)?
          [['Intercept',r.DEF],['Anticipate',r.DEF-1],['Block',r.PHY],['Jockey',r.PAC],
           ['Slide Tackle',r.DEF-4],['Bruiser',r.PHY-2],['Long Ball Pass',r.PAS],
           ['Long Throw',pos==='LB'||pos==='RB'?r.PHY-1:45],['Aerial',r.PHY-3]]:
        ['ST','CF','LW','RW','LF','RF'].includes(pos)?
          [['Finesse Shot',r.SHO],['Quick Step',r.PAC],['Technical',r.DRI],['Power Header',r.PHY],
           ['First Touch',r.DRI-1],['Power Shot',r.SHO-3],['Rapid',r.PAC-2],['Flair',r.DRI-3],
           ['Chip Shot',r.SHO-5],['Trivela',r.SHO-6],['Acrobatic',r.DRI-5],['Trickster',r.DRI-4]]:
          [['Tiki Taka',r.PAS],['Incisive Pass',r.PAS-1],['Technical',r.DRI],['Relentless',r.PHY],
           ['Pinged Pass',r.PAS-3],['First Touch',r.DRI-2],['Press Proven',r.PHY-4],
           ['Whipped Pass',r.PAS-4],['Flair',r.DRI-4],['Trickster',r.DRI-5],['Rapid',r.PAC-4],
           ['Dead Ball',r.PAS-5],['Long Ball Pass',r.PAS-5]];
      choices.push(['Relentless',(r.PHY||65)-5]);
      let seed=[...normalize(p.name)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
      let ranked=[...new Map(choices.map(([name,score],i)=>[name,(score||60)+((seed>>>((i%5)*5))%7-3)*.65])).entries()]
        .sort((a,b)=>b[1]-a[1]);
      let count=p.overall>=85?4:p.overall>=75?3:2;
      let star=stars[normalize(p.name)],plus=star&&p.overall>=80?star:null;
      setStyles(p,ranked.map(x=>x[0]).filter(x=>x!==plus).slice(0,count-(plus?1:0)),plus?[plus]:[]);
    }
  }

  return {catalog,resolve,setStyles,plusList,normalList,isPlus,enrich,list,matches,scale,activate,badge};
})();
PlayStyles.enrich(ROSTERS);

