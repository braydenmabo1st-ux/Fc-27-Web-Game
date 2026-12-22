// Local Ultimate Team progression. Player identities always resolve to the existing roster.
globalThis.UltimateTeam=(()=>{
  const E=globalThis.FC27_ECONOMY, O=globalThis.FC27Objectives;
  const leagues={"Premier League":"premier_league","La Liga":"laliga",Bundesliga:"bundesliga",International:"international"};
  const leagueLabels=Object.fromEntries(Object.entries(leagues).map(([a,b])=>[b,a]));
  const tiers=['bronze','silver','gold'];
  const packs={bronze:{name:'Bronze Pack',cost:750,odds:[.9,.1,0]},silver:{name:'Silver Pack',cost:2500,odds:[0,.88,.12]},gold:{name:'Gold Pack',cost:5000,odds:[0,0,1]},players:{name:'Players Pack',cost:1400,odds:[.25,.45,.3]},elite:{name:'Elite Upgrade Pack',cost:2400,odds:[0,0,1]}};
  const adminPackCatalog=['Bronze Pack','Premium Bronze Pack','Silver Pack','Premium Silver Pack','Gold Pack','Premium Gold Pack','Rare Gold Pack','Mega Pack','Rare Mega Pack','Jumbo Rare Players Pack','Ultimate Pack','2x 81+ Rare Gold Players','3x 80+','5x 81+','2x 82+','3x 83+','2x 84+','3x 84+','2x 85+','3x 85+','86+ Double Upgrade','87+ Single Guarantee','88+ Guarantee','1 of 3 80+ Player Pick','1 of 3 82+ Player Pick','1 of 4 84+ Player Pick','1 of 3 Promo Player Pick','Solaris Surge Pack','Neon Derby Pack','Midnight Architects Pack','Guaranteed Promo Pack','Promo + 2x 84+ Combo Pack','Icon / Hero Foundation Pack','Squad Battles Elite Rewards Pack','Future Stars Pack','Future Stars Guarantee Pack','1 of 3 Future Stars Player Pick','Thunderstruck Pack','Thunderstruck Guarantee Pack','1 of 3 Thunderstruck Player Pick','Storm Surge Mega Pack','Future Stars + Thunderstruck Dual Pack','87+ Triple Upgrade','1 of 4 85+ Promo Pick','Ultimate Icon/Promo Bundle'];
  for(let name of adminPackCatalog){let k='admin:'+name,m=name.match(/^(\d+)x\s*(\d+)\+/i),single=name.match(/^(\d+)\+\s/),pick=name.match(/^1 of (\d+) (\d+)\+/i),count=m?+m[1]:pick?+pick[1]:single?1:/Jumbo Rare/.test(name)?24:/Ultimate Pack/.test(name)?30:/Mega/.test(name)?18:5,floor=m?+m[2]:pick?+pick[2]:single?+single[1]:0;if(!packs[k])packs[k]={name,cost:0,odds:[0,0,1],count,minOverall:floor}}
  const SQUAD_BATTLES_RANKS=[
    {id:'bronze_3',label:'Bronze 3',minPoints:0,crestVariant:'bronze-3',packRewards:[{type:'bronze',count:1}],tokenReward:1},
    {id:'bronze_2',label:'Bronze 2',minPoints:100,crestVariant:'bronze-2',packRewards:[{type:'bronze',count:1}],tokenReward:1},
    {id:'bronze_1',label:'Bronze 1',minPoints:250,crestVariant:'bronze-1',packRewards:[{type:'bronze',count:1}],tokenReward:1},
    {id:'silver_3',label:'Silver 3',minPoints:450,crestVariant:'silver-3',packRewards:[{type:'silver',count:1}],tokenReward:2},
    {id:'silver_2',label:'Silver 2',minPoints:700,crestVariant:'silver-2',packRewards:[{type:'silver',count:1}],tokenReward:2},
    {id:'silver_1',label:'Silver 1',minPoints:1000,crestVariant:'silver-1',packRewards:[{type:'silver',count:1},{type:'players',count:1}],tokenReward:2},
    {id:'gold_3',label:'Gold 3',minPoints:1350,crestVariant:'gold-3',packRewards:[{type:'silver',count:1},{type:'gold',count:1}],tokenReward:3},
    {id:'gold_2',label:'Gold 2',minPoints:1750,crestVariant:'gold-2',packRewards:[{type:'gold',count:1}],tokenReward:3},
    {id:'gold_1',label:'Gold 1',minPoints:2200,crestVariant:'gold-1',packRewards:[{type:'gold',count:1}],tokenReward:3},
    {id:'elite_3',label:'Elite 3',minPoints:2700,crestVariant:'elite-3',packRewards:[{type:'gold',count:1},{type:'silver',count:1}],tokenReward:4},
    {id:'elite_2',label:'Elite 2',minPoints:3300,crestVariant:'elite-2',packRewards:[{type:'gold',count:2}],tokenReward:4},
    {id:'elite_1',label:'Elite 1',minPoints:4000,crestVariant:'elite-1',packRewards:[{type:'elite',count:1}],tokenReward:6}
  ];
  const difficulties=['Beginner','Amateur','Semi-Pro','Professional','World Class','Legendary','Ultimate'];
  const formationData={
    '4-4-2':{roles:['GK','LB','CB','CB','RB','LM','CM','CM','RM','ST','ST'],xy:[[50,91],[18,71],[39,76],[61,76],[82,71],[18,50],[39,54],[61,54],[82,50],[37,25],[63,25]]},
    '4-3-3':{roles:['GK','LB','CB','CB','RB','CM','CDM','CM','LW','ST','RW'],xy:[[50,91],[18,71],[39,76],[61,76],[82,71],[33,51],[50,58],[67,51],[19,28],[50,20],[81,28]]},
    '4-2-3-1':{roles:['GK','LB','CB','CB','RB','CDM','CDM','LM','CAM','RM','ST'],xy:[[50,91],[18,71],[39,76],[61,76],[82,71],[40,58],[60,58],[18,40],[50,39],[82,40],[50,18]]},
    '3-5-2':{roles:['GK','CB','CB','CB','LM','CDM','CM','CM','RM','ST','ST'],xy:[[50,91],[28,75],[50,78],[72,75],[10,51],[35,58],[50,49],[65,58],[90,51],[38,24],[62,24]]},
    '4-1-2-1-2':{roles:['GK','LB','CB','CB','RB','CDM','CM','CM','CAM','ST','ST'],xy:[[50,91],[18,71],[39,76],[61,76],[82,71],[50,62],[34,48],[66,48],[50,36],[37,19],[63,19]]}
  };
  const lanes=n=>n===1?[50]:n===2?[37,63]:n===3?[18,50,82]:n===4?[12,37,63,88]:[9,29,50,71,91];
  function addFormation(name,rows){let xy=[],roles=[];rows.forEach(([y,line])=>{let xs=lanes(line.length);line.forEach((role,i)=>{roles.push(role);xy.push([xs[i],y])})});formationData[name]={roles,xy}}
  const BACK4=['LB','CB','CB','RB'],BACK3=['CB','CB','CB'],BACK5=['LWB','CB','CB','CB','RWB'];
  addFormation('4-4-2 (2)',[[91,['GK']],[73,BACK4],[52,['LM','CDM','CDM','RM']],[22,['ST','ST']]]);
  addFormation('4-3-3 Attack',[[91,['GK']],[73,BACK4],[54,['CM','CM','CAM']],[23,['LW','ST','RW']]]);
  addFormation('4-3-3 Defend',[[91,['GK']],[73,BACK4],[55,['CDM','CM','CDM']],[23,['LW','ST','RW']]]);
  addFormation('4-3-3 (4)',[[91,['GK']],[73,BACK4],[54,['CDM','CAM','CAM']],[23,['LW','ST','RW']]]);
  addFormation('4-2-3-1 Wide',[[91,['GK']],[73,BACK4],[57,['CDM','CDM']],[39,['LM','CAM','RM']],[18,['ST']]]);
  addFormation('4-2-2-2',[[91,['GK']],[73,BACK4],[57,['CDM','CDM']],[39,['CAM','CAM']],[19,['ST','ST']]]);
  addFormation('4-1-2-1-2 Wide',[[91,['GK']],[73,BACK4],[59,['CDM']],[44,['LM','RM']],[34,['CAM']],[18,['ST','ST']]]);
  addFormation('4-5-1',[[91,['GK']],[73,BACK4],[50,['LM','CM','CDM','CM','RM']],[20,['ST']]]);
  addFormation('4-1-4-1',[[91,['GK']],[73,BACK4],[60,['CDM']],[44,['LM','CM','CM','RM']],[19,['ST']]]);
  addFormation('3-5-2',[[91,['GK']],[73,BACK3],[50,['LM','CDM','CM','CDM','RM']],[20,['ST','ST']]]);
  addFormation('3-4-2-1',[[91,['GK']],[73,BACK3],[51,['LM','CM','CM','RM']],[36,['CAM','CAM']],[18,['ST']]]);
  addFormation('3-4-1-2',[[91,['GK']],[73,BACK3],[51,['LM','CM','CM','RM']],[35,['CAM']],[18,['ST','ST']]]);
  addFormation('5-3-2',[[91,['GK']],[73,BACK5],[49,['CM','CDM','CM']],[19,['ST','ST']]]);
  addFormation('5-2-1-2',[[91,['GK']],[73,BACK5],[52,['CDM','CM']],[35,['CAM']],[18,['ST','ST']]]);
  addFormation('5-4-1',[[91,['GK']],[73,BACK5],[47,['LM','CM','CM','RM']],[18,['ST']]]);
  const slots=formationData['4-2-3-1'].roles;
  const benchRoles=['GK','CB','CM','ST','LB','RW','CF'];
  const tokenPacks={bronze:{label:'Bronze Pack',tokens:1,packType:'bronze',detail:'Five Bronze items with a Silver chance'},silver:{label:'Silver Pack',tokens:2,packType:'silver',detail:'Five Silver items with a Gold chance'},players:{label:'Players Pack',tokens:3,packType:'players',detail:'Five mixed-tier player items'},gold:{label:'Gold Pack',tokens:4,packType:'gold',detail:'Five Gold items'},elite:{label:'Elite Upgrade Pack',tokens:6,packType:'elite',detail:'Five Gold items · guaranteed 85+ OVR pool'}};
  const priceRows=[['Thunderstruck Pack',150000,42],['Thunderstruck Guarantee Pack',280000,70],['1 of 3 Thunderstruck Player Pick',360000,85],['Storm Surge Mega Pack',195000,52],['Future Stars + Thunderstruck Dual Pack',310000,76],['87+ Triple Upgrade',240000,60],['1 of 4 85+ Promo Pick',210000,55],['Ultimate Icon/Promo Bundle',420000,100],
    ['Premium Bronze Pack',1250,2,12],['Premium Silver Pack',3750,3,12],['Premium Gold Pack',7500,5,12],['Rare Gold Pack',15000,7,12],['Mega Pack',35000,14,18],['Rare Mega Pack',55000,20,18],['Jumbo Rare Players Pack',100000,32,24],['Ultimate Pack',300000,75,30],
    ['2x 81+ Rare Gold Players',18000,8],['3x 80+',15000,7],['5x 81+',30000,12],['2x 82+',22000,10],['3x 83+',35000,14],['2x 84+',65000,22],['3x 84+',85000,26],['2x 85+',95000,28],['3x 85+',125000,35],['86+ Double Upgrade',150000,40],['87+ Single Guarantee',160000,42],['88+ Guarantee',220000,55],
    ['1 of 3 80+ Player Pick',18000,8],['1 of 3 82+ Player Pick',28000,12],['1 of 4 84+ Player Pick',95000,28],['1 of 3 Promo Player Pick',180000,48],
    ['Solaris Surge Pack',140000,40],['Neon Derby Pack',140000,40],['Midnight Architects Pack',140000,40],['Guaranteed Promo Pack',260000,65],['Promo + 2x 84+ Combo Pack',220000,55],['Icon / Hero Foundation Pack',200000,50],['Squad Battles Elite Rewards Pack',220000,55],
    ['Future Stars Pack',140000,40],['Future Stars Guarantee Pack',260000,65],['1 of 3 Future Stars Player Pick',340000,80]
  ];
  for(let [name,cost,tokens,count] of priceRows){
    let key='admin:'+name,p=packs[key];if(!p)continue;
    p.cost=cost;if(count)p.count=count;
    tokenPacks[key]={label:name,tokens,packType:key,detail:(p.minOverall?p.minOverall+'+ OVR · ':'')+(p.count||5)+' player items'};
  }
  for(let [key,cost,tokens] of [['bronze',750,1],['silver',2500,2],['gold',5000,4]]){packs[key].cost=cost;tokenPacks[key].tokens=tokens}
  for(let [name,cost,tokens] of [['Bronze Pack',750,1],['Silver Pack',2500,2],['Gold Pack',5000,4]]){let key='admin:'+name;packs[key].cost=cost;tokenPacks[key]={label:name,tokens,packType:key,detail:'Five player items'}}
  // Store-wide 10% discount. Token prices use whole tokens.
  for(let p of Object.values(packs))p.cost=Math.max(1,Math.round(p.cost*.9));
  for(let p of Object.values(tokenPacks))p.tokens=Math.max(1,Math.round(p.tokens*.9));
  for(let [name,cost,tokens] of priceRows.slice(0,8)){let key="admin:"+name;packs[key].cost=cost;tokenPacks[key].tokens=tokens}
  for (let [key,p] of Object.entries(E.packs)) {
    packs[key]={name:p.name,cost:p.coins||0,count:(p.count??1)+(p.guarantees?.length||0),pick:p.pick||0};
    tokenPacks[key]={label:p.name,tokens:p.tokens||0,packType:key,detail:packs[key].count+' player items'};
  }
  const managers=[
    {id:'mgr:england',name:'Premier League Manager',league:'premier_league',nation:'England'},
    {id:'mgr:spain',name:'LaLiga Manager',league:'laliga',nation:'Spain'},
    {id:'mgr:germany',name:'Bundesliga Manager',league:'bundesliga',nation:'Germany'},
    {id:'mgr:international',name:'International Manager',league:'international',nation:'International'}
  ];
  const related={CB:['CDM','LB','RB'],LB:['LWB','CB','LM'],RB:['RWB','CB','RM'],CDM:['CM','CB','CAM'],CM:['CDM','CAM','LM','RM'],CAM:['CM','CF','LW','RW'],LM:['LW','CM','LB'],RM:['RW','CM','RB'],ST:['CF','LW','RW'],CF:['ST','CAM'],RW:['RM','CF','ST']};
  function fitsPosition(card,role){let positions=[card?.position,...(card?.player?.alternatePositions||card?.player?.altPositions||[])].filter(Boolean);return positions.some(pos=>pos===role||(related[role]||[]).includes(pos)||(related[pos]||[]).includes(role))}
  let storageKey='fc27-ultimate-team-v1-'+(globalThis.AccountStore?.current().id||'guest');
  const pool=new Map(), byTier={bronze:[],silver:[],gold:[]};
  let state=null,session=null,importStatus='Local roster pool';
  const tier=ovr=>ovr<=64?'bronze':ovr<=74?'silver':'gold';
  const keyFor=(league,teamId,playerId)=>[league,teamId,playerId].join('|');
  for(let [teamIndex,t] of ROSTERS.entries()){
    let league=leagues[t.league];if(!league||t.utVirtual)continue;
    for(let p of t.players){
      if(!p.id||!Number.isFinite(p.overall))continue;
      let key=keyFor(league,t.id,p.id);
      if(!pool.has(key))pool.set(key,Object.freeze({key,league,teamId:t.id,teamIndex,playerId:p.id,player:p,nation:p.nation||p.nationality||(league==='international'?t.name:''),overall:p.overall,position:p.pos,tier:tier(p.overall)}));
    }
  }
  const normalizeName=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
  const baseCards=[...pool.values()];
  const promoTeam={id:'FS',name:'Future Stars',league:'International',utVirtual:true,color:'#7255db',primaryColor:'#7255db',secondaryColor:'#17132b',dark:'#7255db',trim:'#b8ebff',short:'#17132b',formation:'4-2-3-1',shape:ROSTERS[0].shape,players:[]};
  const promoTeamIndex=ROSTERS.length;
  ROSTERS.push(promoTeam);
  const makePromoCards=(dataset,setName,prefix)=>dataset.map((fs,index)=>{
    let n=normalizeName(fs.name),matches=baseCards.filter(c=>normalizeName(c.player.name)===n);
    let metadata=prefix==='future-stars'?globalThis.FC27_PROMO_METADATA?.[index]:null;
    if(metadata?.name!==fs.name)metadata=null;
    if(!matches.length&&metadata)matches=baseCards.filter(c=>Number(c.player.eaId)===metadata.eaId);
    if(!matches.length)matches=baseCards.filter(c=>n.startsWith(normalizeName(c.player.name)+' ')&&normalizeName(c.player.name).includes(' '));
    if(!matches.length&&n.includes(' ')){let aliases=baseCards.filter(c=>normalizeName(c.player.name).endsWith(' '+n));if(new Set(aliases.map(c=>c.playerId)).size===1)matches=aliases}
    let base=matches[0];
    let player=base?.player;
    if(!player){
      let stat=fs.stats||{pac:fs.overall,sho:fs.overall,pas:fs.overall,dri:fs.overall,def:fs.overall,phy:fs.overall};
      player={id:prefix+'-player-'+index,eaId:metadata?.eaId,name:fs.name,shirtName:fs.name.split(' ').at(-1),pos:fs.position,overall:fs.overall,number:0,
        heightCm:metadata?.heightCm||undefined,nation:metadata?.nation||'',club:metadata?.club||'',
        appearance:{source:'unverified placeholder',skinToneHex:'#b98d70',hairColorHex:'#39281e',hairStyle:'short_textured',facialHair:'none'},
        ratings:Object.fromEntries(Object.entries(stat).map(([k,v])=>[k.toUpperCase(),v]))};
      PlayStyles.setStyles(player,fs.playstyles||[],fs.playstylesPlus||[]);
      promoTeam.players.push(player);
    }
    let playerId=base?.playerId||player.id,teamId=base?.teamId||'FS',key=prefix+'|'+index;
    let boosted={...player,pos:fs.position,overall:fs.overall,ratings:fs.stats?{...player.ratings,...Object.fromEntries(Object.entries(fs.stats).map(([k,v])=>[k.toUpperCase(),v]))}:player.ratings};
    PlayStyles.setStyles(boosted,fs.playstyles||[],fs.playstylesPlus||[]);
    let promo={set:setName,index,name:fs.name,overall:fs.overall,position:fs.position,stats:fs.stats,playstyles:fs.playstyles,playstylesPlus:fs.playstylesPlus,playstyleStatus:fs.playstyleStatus,playstyleSource:fs.playstyleSource,isIcon:fs.isIcon===true,statsSource:fs.statsSource||'provided'};
    let card=Object.freeze({key,league:base?.league||'international',teamId,teamIndex:base?.teamIndex??promoTeamIndex,playerId,player:boosted,nation:base?.nation||metadata?.nation||'',overall:fs.overall,position:fs.position,tier:'gold',rarity:prefix,isPromo:true,tracker:fs.tracker,promo});
    pool.set(key,card);return card;
  });
  const promoCards=[...makePromoCards(globalThis.FUTURE_STARS_PLAYERS||[],'Future Stars','future-stars'),...makePromoCards(globalThis.THUNDERSTRUCK_PLAYERS||[],'Thunderstruck','thunderstruck')];
  if(promoTeam.players.length&&typeof LikenessLibrary!=='undefined'){
    LikenessLibrary.bind([promoTeam]);
    for(let c of promoCards)if(c.teamIndex===promoTeamIndex){
      c.player.likeness=promoTeam.players.find(p=>p.id===c.playerId)?.likeness;
      c.player.appearance=c.player.likeness?.appearance;
      c.player.likenessKey=c.player.likeness?.key;
    }
  }
  function rebuildTiers(){for(let t of tiers)byTier[t]=[...pool.values()].filter(c=>!c.promo&&c.tier===t)}
  rebuildTiers();
  // Schema v1 references existing team/player IDs. Optional card OVR and position affect the card only.
  function importCards(doc){
    if(!doc||doc.version!==1||!Array.isArray(doc.cards))throw Error('Expected version 1 and a cards array');
    let changes=[];
    for(let row of doc.cards){
      if(!row||typeof row.teamId!=='string'||typeof row.playerId!=='string')continue;
      let card=[...pool.values()].find(c=>c.teamId===row.teamId&&c.playerId===row.playerId&&(!row.league||c.league===row.league));
      if(!card)continue;
      let overall=row.overall??card.overall,position=row.position??card.position;
      if(!Number.isInteger(overall)||overall<1||overall>99||!slots.concat(['LWB','RWB','LW','LF','RF']).includes(position))continue;
      changes.push([card.key,Object.freeze({...card,overall,position,tier:tier(overall)})]);
    }
    for(let [key,c] of changes)pool.set(key,c);
    rebuildTiers();importStatus=changes.length+' local card overrides loaded';return changes.length;
  }
  const week=()=>{let d=new Date(),day=(d.getUTCDay()+6)%7;return new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-day)).toISOString().slice(0,10)};
  const localDay=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  function nextResetAt(now=new Date()){let d=new Date(now);d.setHours(24,0,0,0);return d}
  function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
  function hash(s){return [...String(s)].reduce((a,c)=>(Math.imul(a,31)+c.charCodeAt(0))>>>0,7)}
  function shuffle(a,random){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
  function lineup(cards,random,count=18,roles=slots.concat(benchRoles)){
    let remaining=shuffle(cards,random),used=new Set(),out=[];
    for(let pos of roles.slice(0,count)){
      let choices=remaining.filter(c=>!used.has(c.playerId));
      let c=choices.find(c=>c.position===pos)||choices.find(c=>(related[pos]||[]).includes(c.position))||choices[0];
      if(!c)break;out.push(c);used.add(c.playerId);
    }
    return out;
  }
  function fresh(){
    let s={version:1,week:week(),cycleKey:localDay(),dailyPoints:0,dailyMatches:0,pendingDailyClaim:null,sp:0,seasonPassClaims:[],premiumPassUnlocked:false,promoTokens:0,redeemedCodes:[],pendingPicks:[],updatedAt:Date.now(),coins:E.startingCoins,points:0,claimed:[],claimedRanks:['bronze_3'],previewedRanks:[],highestRank:'bronze_3',matchesPlayed:0,squadBattleTokens:1,inventory:[],squad:[],formation:'4-2-3-1',managerId:'mgr:england',preferences:{switchMode:'Both'},serial:0,deckRevision:0,played:[],packTokens:{bronze:1,silver:0,gold:0,players:0,elite:0}};
    let candidates=baseCards.filter(c=>c.overall>=65&&c.overall<=78);
    let starters=lineup(candidates,rng(27),11,slots);
    let extras=lineup(candidates.filter(c=>!starters.some(x=>x.playerId===c.playerId)),rng(71),12,benchRoles.concat(['CM','ST','CB','RW','CDM']));
    for(let c of starters.concat(extras)){let id='i'+(++s.serial);s.inventory.push({id,key:c.key});s.squad.push(id)}
    return s;
  }
  function validate(s){
    if(!s||s.version!==1||!Array.isArray(s.inventory)||!Array.isArray(s.squad))throw Error('Invalid save');
    if(s.objectives?.season!==undefined&&s.objectives.season!==O.calendar().season)
      s={...s,sp:0,seasonPassClaims:[],premiumPassUnlocked:false};
    let inventory=[],ids=new Set();
    for(let item of s.inventory.slice(0,5000))if(item&&/^i\d+$/.test(item.id)&&!ids.has(item.id)&&pool.has(item.key)){let migrated=item.promo?.set==='Future Stars'?promoCards.find(c=>normalizeName(c.promo.name)===normalizeName(item.promo.name)):null;ids.add(item.id);inventory.push({id:item.id,key:migrated?.key||item.key})}
    let used=new Set(),squad=[];
    for(let [slot,id] of s.squad.slice(0,23).entries()){let item=inventory.find(i=>i.id===id),c=item&&pool.get(item.key);
      if(c&&!used.has(c.playerId)&&(slot>=18||([0,11].includes(slot)===(c.position==='GK')))){squad.push(id);used.add(c.playerId)}else squad.push(null)}
    while(squad.length<23)squad.push(null);
    const n=x=>Number.isSafeInteger(x)&&x>=0?x:0;
    let currentWeek=s.week===week();
    let rankIds=new Set(SQUAD_BATTLES_RANKS.map(r=>r.id)),points=s.cycleKey===localDay()?n(s.dailyPoints??s.points):0,rankMigration=currentWeek&&!Array.isArray(s.claimedRanks),weekReward=currentWeek?0:1;
    let rankIndex=SQUAD_BATTLES_RANKS.reduce((a,r,i)=>points>=r.minPoints?i:a,0),highest=currentWeek&&rankIds.has(s.highestRank)?s.highestRank:SQUAD_BATTLES_RANKS[rankIndex].id;
    let sameDay=s.cycleKey===localDay(),pendingDailyClaim=s.pendingDailyClaim||(!sameDay&&n(s.dailyMatches)?{cycleKey:s.cycleKey,points:n(s.dailyPoints),matches:n(s.dailyMatches),coins:Math.floor(n(s.dailyPoints)/10),tokens:Math.floor(n(s.dailyPoints)/500),packs:n(s.dailyMatches)?['bronze']:[]}:null);
    return {version:1,week:week(),cycleKey:localDay(),dailyPoints:sameDay?n(s.dailyPoints):0,dailyMatches:sameDay?n(s.dailyMatches):0,pendingDailyClaim,redeemedCodes:Array.isArray(s.redeemedCodes)?s.redeemedCodes.filter(x=>typeof x==='string'):[],pendingPicks:Array.isArray(s.pendingPicks)?s.pendingPicks.filter(p=>Array.isArray(p.keys)&&p.keys.every(k=>pool.has(k))):[],sp:n(s.sp),premiumPassUnlocked:s.premiumPassUnlocked===true,seasonPassClaims:Array.isArray(s.seasonPassClaims)?s.seasonPassClaims.filter(x=>/^([1-9]|[12]\d|30):(free|club)$/.test(String(x))):[],updatedAt:n(s.updatedAt)||Date.now(),coins:n(s.coins),unlimitedCoins:s.unlimitedCoins===true,points,claimed:currentWeek&&Array.isArray(s.claimed)?s.claimed.filter(x=>typeof x==='string'):[],
      inventory,squad,formation:formationData[s.formation]?s.formation:'4-2-3-1',managerId:managers.some(m=>m.id===s.managerId)?s.managerId:'mgr:england',preferences:{switchMode:['Both','Button Only','Right-Stick Only'].includes(s.preferences?.switchMode)?s.preferences.switchMode:'Both'},
      claimedRanks:sameDay&&Array.isArray(s.claimedRanks)?s.claimedRanks.filter(x=>rankIds.has(x)):['bronze_3'],previewedRanks:currentWeek&&Array.isArray(s.previewedRanks)?s.previewedRanks.filter(x=>rankIds.has(x)):[],highestRank:sameDay?highest:'bronze_3',
      matchesPlayed:sameDay?Math.min(12,n(s.matchesPlayed??s.played?.length)):0,squadBattleTokens:n(s.squadBattleTokens)+weekReward+(rankMigration?1:0),
      serial:Math.max(n(s.serial),...inventory.map(i=>+i.id.slice(1)),0),deckRevision:n(s.deckRevision)+(sameDay?0:1),played:sameDay&&Array.isArray(s.played)?s.played.filter(x=>typeof x==='string').slice(-100):[],
      promoTokens:n(s.promoTokens),objectives:O.normalize(s.objectives),
      packTokens:Object.fromEntries([...new Set([...tiers,'players','elite',...Object.keys(s.packTokens||{}).filter(k=>Object.hasOwn(packs,k))])].map(t=>[t,n(s.packTokens?.[t])+(t==='bronze'?weekReward+(rankMigration?1:0):0)]))};
  }
  function save(syncAccount=true){try{state.updatedAt=Date.now();localStorage.setItem(storageKey,JSON.stringify(state));
    let account=globalThis.AccountStore?.current();
    if(syncAccount&&account?.signedIn&&storageKey==='fc27-ultimate-team-v1-'+String(account.id).replace(/[^a-z0-9_-]/gi,'_'))globalThis.AccountStore.autosave();
    return true}catch(e){console.warn('Ultimate Team save unavailable',e);return false}}
  function init(){if(state)return;try{let raw=localStorage.getItem(storageKey);if(!raw&&globalThis.AccountStore?.current().id==='guest')raw=localStorage.getItem('fc27-ultimate-team-v1');state=raw?validate(JSON.parse(raw)):fresh()}catch{state=fresh()}save(false)}
  function get(){init();O.sync(state);return state}
  function exportSave(){return typeof structuredClone==='function'?structuredClone(get()):JSON.parse(JSON.stringify(get()))}
  function importSave(doc){state=validate(doc);save();return state}
  function switchAccount(id){save();storageKey='fc27-ultimate-team-v1-'+String(id||'guest').replace(/[^a-z0-9_-]/gi,'');state=null;return get()}
  function rolloverDaily(){let s=get(),today=localDay();if(s.cycleKey===today)return false;if((s.dailyMatches||0)>0){let r={cycleKey:s.cycleKey,points:s.dailyPoints||0,matches:s.dailyMatches||0,coins:Math.floor((s.dailyPoints||0)/10),tokens:Math.floor((s.dailyPoints||0)/500),packs:['bronze']};if(s.pendingDailyClaim){let p=s.pendingDailyClaim;r={...r,points:r.points+p.points,matches:r.matches+p.matches,coins:r.coins+p.coins,tokens:r.tokens+p.tokens,packs:[...(p.packs||[]),...r.packs]}}s.pendingDailyClaim=r;}s.cycleKey=today;s.dailyPoints=0;s.dailyMatches=0;s.matchesPlayed=0;s.points=0;s.claimedRanks=['bronze_3'];s.highestRank='bronze_3';s.previewedRanks=[];s.played=[];s.deckRevision++;save();return true}
  function claimDaily(){let s=get();rolloverDaily();let r=s.pendingDailyClaim;if(!r)return null;s.coins+=r.coins;s.squadBattleTokens+=r.tokens;for(let t of r.packs||[])s.packTokens[t]=(s.packTokens[t]||0)+1;s.pendingDailyClaim=null;save();return r}
  const promoNames=['Solaris Surge','Neon Derby','Midnight Architects','Velvet Striker','Apex Academy'];
  function promoCatalog(){return promoNames.map((name,i)=>{let c=[...pool.values()].filter(x=>x.tier==='gold')[(hash(name)+i*97)%byTier.gold.length];return {id:'promo-'+i,name,tag:['PROMO','DERBY','TACTICS','FINISHER','RISING STAR'][i],lore:['A blazing new chapter','Built for the big occasion','The minds behind the match','Clinical under pressure','Tomorrow starts now'][i],playerId:c.playerId,teamId:c.teamId,overall:Math.min(99,c.overall+4+i),playstylePlus:(PlayStyles?.list?.(c.player)||[])[0]||'rapid',accent:['#f6ad32','#3adcf2','#9686ff','#ee5586','#63db8d'][i]}})}
  function seasonTrack(){
    function reward(pattern,i){let r={...pattern[i%pattern.length]};if(r.type==='cosmetic')r.name+=' · '+(i+1);return r}
    return Array.from({length:E.levels},(_,i)=>({level:i+1,sp:(i+1)*E.levelXp,
      free:reward(E.freeRewards,i),club:reward(E.premiumRewards,i)}));
  }
  function redeemCode(input){
    let code=String(input||'').normalize('NFKC').trim().toUpperCase().replace(/[\s-]+/g,''),reward=globalThis.FC27_REWARD_CODES?.[code],s=get();
    if(!reward||!Object.hasOwn(globalThis.FC27_REWARD_CODES,code))throw Error('Unknown reward code');
    code=reward.canonical||code;
    s.redeemedCodes??=[];if(!reward.repeatable&&s.redeemedCodes.includes(code))throw Error('Code already redeemed');
    if(reward.pack&&!packs[reward.pack])throw Error('Reward pack unavailable');
    let coins=Number.isSafeInteger(reward.coins)&&reward.coins>0?reward.coins:0;
    if(reward.unlimitedCoins===true)s.unlimitedCoins=true;
    if(Number.isSafeInteger(reward.setCoins)&&reward.setCoins>=0){s.unlimitedCoins=false;s.coins=reward.setCoins}
    let sp=Number.isSafeInteger(reward.sp)&&reward.sp>0?reward.sp:0;s.coins+=coins;s.sp=(s.sp||0)+sp;if(reward.pack)s.packTokens[reward.pack]=(s.packTokens[reward.pack]||0)+1;
    if(!reward.repeatable)s.redeemedCodes.push(code);save();return {coins,sp,unlimitedCoins:reward.unlimitedCoins===true,setCoins:reward.setCoins,pack:reward.pack||null};
  }
  function unlockPremium(){let s=get();if(s.premiumPassUnlocked)return true;if(!s.unlimitedCoins&&s.coins<E.premiumCost)throw Error('Premium Pass costs '+E.premiumCost.toLocaleString()+' Coins');if(!s.unlimitedCoins)s.coins-=E.premiumCost;s.premiumPassUnlocked=true;save();return true}
  function claimSeason(level,club=false,persist=true){let s=get(),row=seasonTrack().find(x=>x.level===level),key=level+(club?':club':':free');if(!row||s.sp<row.sp||s.seasonPassClaims.includes(key)||club&&!s.premiumPassUnlocked)return false;let reward=club?row.club:row.free;s.seasonPassClaims.push(key);if(reward.type==='coins')s.coins+=reward.amount;if(reward.type==='tokens')s.squadBattleTokens+=reward.amount;if(reward.type==='pack')s.packTokens[reward.pack]=(s.packTokens[reward.pack]||0)+1;if(reward.type==='cosmetic'&&!s.objectives.cosmetics.includes(reward.name))s.objectives.cosmetics.push(reward.name);if(persist)save();return reward}
  function claimAvailableSeason(){
    let s=get(),count=0;
    for(let row of seasonTrack())for(let premium of [false,true])if(claimSeason(row.level,premium,false))count++;
    if(count)save();
    return count;
  }
  function recordMatch(score){
    let s=get(),[gf,ga]=score;
    O.progress(s,'match');if(gf>ga)O.progress(s,'win');
    if(ga===0)O.progress(s,'cleanSheet');
    if(gf>ga&&ga===0)O.progress(s,'cleanWin');
    if(gf>ga&&chemistry().total>=E.chemistryWinThreshold)O.progress(s,'chemWin');
    if(gf>=3)O.progress(s,'threeGoals');
  }
  function awardMatch(score,difficulty='Semi-Pro'){let s=get(),gf=score[0],ga=score[1],win=gf>ga,draw=gf===ga,
    m=E.matchCoins,x=E.matchXp,coins=(win?m.win:draw?m.draw:m.loss)+Math.min(m.maxGoals,gf)*m.goal,
    sp=Math.round((win?x.win:draw?x.draw:x.loss)+(ga===0?x.cleanSheet:0)+Math.min(m.maxGoals,gf)*x.goal);
    coins=Math.round(coins*(1+E.difficultyCoinStep*Math.max(0,difficulties.indexOf(difficulty))));s.coins+=coins;s.sp+=sp;recordMatch(score);save();return {coins,sp}}
  function adminGrantCoins(amount){let n=Math.floor(Number(amount));if(n<1||n>100000000)throw Error('Enter a positive coin amount');get().coins+=n;save();return n}
  function adminGrantSP(amount){let n=Math.floor(Number(amount));if(n<1||n>10000000)throw Error('Enter a positive SP amount');get().sp=(get().sp||0)+n;save();return n}
  function adminGrantPack(name,count){if(!adminPackCatalog.includes(name))throw Error('Unknown pack');let key='admin:'+name;if(!packs[key])packs[key]={name,cost:0,odds:[0,0,1]};let s=get();s.packTokens[key]=(s.packTokens[key]||0)+Math.max(1,Math.min(10,count|0));save();return key}
  function item(id){let i=get().inventory.find(x=>x.id===id),c=i&&pool.get(i.key);return c?{...c,promo:c.promo||i.promo||null}:null}
  function rank(){let p=get().points,index=SQUAD_BATTLES_RANKS.reduce((a,r,i)=>p>=r.minPoints?i:a,0),r=SQUAD_BATTLES_RANKS[index],nextRank=SQUAD_BATTLES_RANKS[index+1]||null;return {index,id:r.id,name:r.label,label:r.label,points:p,threshold:r.minPoints,next:nextRank?.minPoints??null,nextRank,progress:nextRank?Math.max(0,Math.min(1,(p-r.minPoints)/(nextRank.minPoints-r.minPoints))):1,definition:r}}
  function previewRank(id){let s=get();if(!SQUAD_BATTLES_RANKS.some(r=>r.id===id))return false;s.previewedRanks=[...new Set([...(s.previewedRanks||[]),id])];save();return true}
  function addCard(c,promo=null){let s=get();if(s.inventory.length>=5000)throw Error('Club storage is full');let id='i'+(++s.serial);s.inventory.push({id,key:c.key,...(promo?{promo}: {})});return id}
  function promoRate(pack){
    return /Thunderstruck|Storm Surge/i.test(pack.name)?0.28:/ultimate|jumbo rare|guarantee|promo|future stars|icon|elite/i.test(pack.name)?0.14:/mega|rare gold|85\+|84\+/i.test(pack.name)?0.085:/premium gold|gold|83\+|82\+/i.test(pack.name)?0.05:/silver|81\+|80\+/i.test(pack.name)?0.025:0.01;
  }
  function guaranteePool(label){
    if(label==='promo')return promoCards;
    if(label==='future-stars'||label==='thunderstruck')return promoCards.filter(c=>c.rarity===label);
    if(label==='thunderstruck-icons')return promoCards.filter(c=>c.rarity==='thunderstruck'&&c.promo?.isIcon);
    let floor=Number(String(label).replace('+',''));
    return Number.isFinite(floor)?baseCards.filter(c=>c.overall>=floor):[];
  }
  function iconDropRate(type){
    let tier=E.packTiers?.[type];
    if(!tier){let name=packs[type]?.name||String(type);tier=/Ultimate Icon|Icon\/Promo Bundle/i.test(name)?'elite':/1 of 3 Thunderstruck|87\+ Triple/i.test(name)?'highPick':/Thunderstruck Guarantee|Thunderstruck \+|Dual Pack/i.test(name)?'promoGuarantee':/Storm Surge|1 of 4 85\+ Promo/i.test(name)?'stormSurge':/Thunderstruck/i.test(name)?'promoChance':/Jumbo/i.test(name)?'jumbo':/Prime|Mega|Ultimate/i.test(name)?'prime':'standard'}
    return E.iconDropRates?.[tier]??E.iconDropRates?.standard??0.01;
  }
  function effectivePackWeights(type,offer){
    let w=[...(offer.weights||[])],sum=w.reduce((a,b)=>a+b,0)||1;
    // Rating-floor upgrades gain a small promo chance without making every
    // upgrade a Future Stars-only roll.
    if(offer.promoChance&&(offer.guarantees||[]).some(x=>/^\d+\+$/.test(x))){
      let chance=Math.min(offer.promoChance*100,w[2]||0);w[2]=Math.max(0,(w[2]||0)-chance);w[3]=(w[3]||0)+chance*.5;w[4]=(w[4]||0)+chance*.5;
    }
    let thunderTotal=(w[4]||0)+(w[5]||0);
    if(thunderTotal>0){
      // Icon rates are per player slot. Reallocate the existing Thunderstruck
      // share first; only increase that share when the configured tier calls
      // for more Icon odds than the original pack had Thunderstruck odds.
      let target=Math.min(sum,iconDropRate(type)*sum),oldIcon=w[5]||0,delta=target-oldIcon;
      if(delta>0){let fromGold=Math.min(delta,w[2]||0);w[2]-=fromGold;delta-=fromGold;if(delta>0){let fromHeroes=Math.min(delta,w[4]||0);w[4]-=fromHeroes;delta-=fromHeroes}if(delta>0){let fromStars=Math.min(delta,w[3]||0);w[3]-=fromStars;delta-=fromStars}}
      else w[4]=(w[4]||0)-delta;
      w[5]=target;
    }
    sum=w.reduce((a,b)=>a+b,0)||1;return w.map(x=>x/sum);
  }
  function choosePromo(label,type,random,eligible=promoCards){
    let options=eligible.filter(c=>label==='promo'||c.rarity===label);
    if(!options.length)return null;
    let icons=options.filter(c=>c.rarity==='thunderstruck'&&c.promo?.isIcon),heroes=options.filter(c=>c.rarity==='thunderstruck'&&!c.promo?.isIcon),stars=options.filter(c=>c.rarity==='future-stars');
    let pick=a=>a[Math.min(a.length-1,Math.floor(random()*a.length))];
    let iconRate=iconDropRate(type);if(E.packs?.[type]){let ew=effectivePackWeights(type,E.packs[type]),denom=(ew[4]||0)+(ew[5]||0);if(denom)iconRate=ew[5]/denom}
    if(label==='thunderstruck')return pick(icons.length&&random()<iconRate?icons:heroes.length?heroes:icons);
    if(label==='promo'){
      let fsWeight=0,tsWeight=0;if(E.packs?.[type]){let ew=effectivePackWeights(type,E.packs[type]);fsWeight=ew[3]||0;tsWeight=(ew[4]||0)+(ew[5]||0)}
      let chooseThunder=(heroes.length||icons.length)&&(!stars.length||random()<(tsWeight/(fsWeight+tsWeight||1)));
      if(!chooseThunder)return pick(stars.length?stars:(heroes.length?heroes:icons));
      return pick(icons.length&&random()<iconRate?icons:heroes.length?heroes:icons);
    }
    return pick(options);
  }
  function packOdds(type){
    if(E.packs[type]){
      let offer=E.packs[type],w=effectivePackWeights(type,offer),floorSlots=(offer.guarantees||[]).filter(x=>/^\d+\+$/.test(x)).length;
      if(floorSlots&&offer.promoChance){
        let promoTotal=(w[3]||0)+(w[4]||0)+(w[5]||0),chance=Math.min(1,offer.promoChance),promo=promoTotal?chance/promoTotal:0;
        w=[0,0,1-chance,(w[3]||0)*promo,(w[4]||0)*promo,(w[5]||0)*promo];
      }
      return Object.fromEntries(['bronze','silver','gold','future-stars','thunderstruck','thunderstruck-icons'].map((k,i)=>[k,w[i]||0]));
    }
    let p=packs[type];if(!p)return null;
    let floor=Math.max(p.minOverall||0,type==='elite'?85:0);
    let base=baseCards.filter(c=>c.overall>=floor);
    let stars=promoCards.filter(c=>c.overall>=floor);
    let thunder=/Thunderstruck Guarantee|Thunderstruck Player Pick/i.test(p.name),fs=/Future Stars Guarantee|Future Stars Player Pick/i.test(p.name);
    let forced=thunder||fs||/Guaranteed Promo|Promo Player Pick|Promo \+|85\+ Promo Pick|Icon\/Promo Bundle/.test(p.name);
    let pick=/Player Pick|Promo Pick/i.test(p.name),out={bronze:0,silver:0,gold:0,promo:0};
    if(pick){
      if(forced){out.promo=1;return out}
      for(let c of base)out[c.tier]+=1/(base.length||1);
      return out;
    }
    let count=/Future Stars Guarantee|Thunderstruck Guarantee/i.test(p.name)?1:/86\+ Double/.test(p.name)?2:/87\+ Triple/.test(p.name)?3:(p.count||5);
    let forcedSlots=p.name.startsWith('Future Stars + Thunderstruck')?Math.min(2,count):forced?1:0;
    let rate=promoRate(p),normal=1-forcedSlots/count;
    out.promo=forcedSlots/count+normal*rate;
    for(let i=0;i<3;i++){
      let tier=tiers[i],weight=p.odds[i]||0;
      if(base.some(c=>c.tier===tier))out[tier]+=normal*(1-rate)*weight;
      else for(let c of base)out[c.tier]+=normal*(1-rate)*weight/(base.length||1);
    }
    return out;
  }
  function openPack(type,random=Math.random,payment='wallet'){
    let s=get(),pack=packs[type];if(!pack)throw Error('Unknown pack');
    if(E.packs[type]){
      if(payment==='wallet'){buyPack(type);return openOwnedPack(type,random)}
      let offer=E.packs[type],count=offer.count??1,guarantees=offer.guarantees||[];
      if(s.inventory.length+count+guarantees.length>5000)throw Error('Club storage is full');
      let fixed=guarantees.map(guaranteePool);
      if(fixed.some(a=>!a.length))throw Error('No players available for this guarantee');
      let weights=effectivePackWeights(type,offer),cards=[],hit=false;
      let choose=a=>a[Math.min(a.length-1,Math.floor(random()*a.length))];
      for(let i=0;i<count;i++){
        let roll=random()*weights.reduce((a,b)=>a+b,0),index=0;
        while(index<weights.length-1&&roll>=weights[index]){roll-=weights[index];index++}
        let candidates=index<3?byTier[tiers[index]]:promoCards.filter(c=>index===3?c.rarity==='future-stars':c.rarity==='thunderstruck'&&(index!==5||c.promo?.isIcon));
        if(!candidates.length)throw Error('Promo pool is currently empty');
        cards.push(choose(candidates));if(index>=2)hit=true;
      }
      for(let i=0;i<fixed.length;i++){
        let label=guarantees[i],floor=Number(String(label).replace('+',''));
        if(Number.isFinite(floor)&&offer.promoChance&&random()<offer.promoChance){
          let eligible=promoCards.filter(c=>c.overall>=floor),promo=choosePromo('promo',type,random,eligible);
          cards.push(promo||choose(fixed[i]));
        }else if(label==='thunderstruck')cards.push(choosePromo('thunderstruck',type,random,fixed[i])||choose(fixed[i]));
        else if(label==='promo')cards.push(choosePromo('promo',type,random,fixed[i])||choose(fixed[i]));
        else cards.push(choose(fixed[i]));
      }
      if(offer.pick){
        let poolPick=fixed[0],choices=[];
        while(choices.length<offer.pick){let remaining=poolPick.filter(x=>!choices.includes(x));if(!remaining.length)break;let label=guarantees[0],c=(label==='thunderstruck'||label==='promo')?choosePromo(label,type,random,remaining):choose(remaining);if(!c)break;choices.push(c)}
        let id='pick-'+Date.now()+'-'+s.serial;s.pendingPicks.push({id,keys:choices.map(c=>c.key)});
        save();return [{pickId:id,choices,card:choices[0]}];
      }
      let pulls=cards.map(c=>{let duplicate=s.inventory.some(x=>pool.get(x.key)?.playerId===c.playerId);
        return {id:addCard(c),card:c,duplicate,promo:c.promo||null}});
      if(count)s.objectives.pity[type]=hit?0:(s.objectives.pity[type]||0)+1;
      save();return pulls;
    }
    let pick=/Player Pick|Promo Pick/i.test(pack.name),count=pick?(+pack.name.match(/1 of (\d+)/i)?.[1]||3):(pack.count||5);
    if(s.inventory.length+(pick?1:count)>5000)throw Error('Club storage is full');
    let thunderOnly=/Thunderstruck Guarantee|Thunderstruck Player Pick/i.test(pack.name),fsOnly=/Future Stars Guarantee|Future Stars Player Pick/i.test(pack.name),thunderPromo=/Thunderstruck/i.test(pack.name)&&!/Future Stars \+ Thunderstruck/i.test(pack.name),fsPromo=/Future Stars/i.test(pack.name)&&!/Thunderstruck/i.test(pack.name),promoOnly=/Guaranteed Promo|Promo Player Pick|Promo \+|85\+ Promo Pick|Icon\/Promo Bundle/.test(pack.name);
    let floor=Math.max(pack.minOverall||0,type==='elite'?85:0);
    if(/86\+ Double/.test(pack.name)){floor=86;count=2}
    if(/Future Stars Guarantee|Thunderstruck Guarantee/i.test(pack.name))count=1;
    let base=baseCards.filter(c=>c.overall>=floor),stars=promoCards.filter(c=>c.overall>=floor);
    if(thunderOnly)stars=stars.filter(c=>c.rarity==='thunderstruck');
    else if(fsOnly||fsPromo)stars=stars.filter(c=>c.rarity==='future-stars');
    if(!base.length||((fsOnly||thunderOnly||promoOnly)&&!stars.length))throw Error('No players meet the pack guarantee');
    if(payment==='wallet'){if(s.packTokens[type]>0)s.packTokens[type]--;else if(s.unlimitedCoins){}else if(s.coins>=pack.cost)s.coins-=pack.cost;else throw Error('Not enough coins')}
    let choose=a=>a[Math.min(a.length-1,Math.floor(random()*a.length))];
    let grade=promoRate(pack);
    
    if(pick){
      let keys=[],options=fsOnly||thunderOnly||promoOnly?stars:base;
      while(keys.length<count&&keys.length<options.length){let remaining=options.filter(x=>!keys.includes(x.key));let c=(thunderOnly||promoOnly)?choosePromo(thunderOnly?'thunderstruck':'promo',type,random,remaining):choose(remaining);if(!c)break;keys.push(c.key)}
      let id='pick-'+Date.now()+'-'+s.serial;s.pendingPicks??=[];s.pendingPicks.push({id,keys});save();return [{pickId:id,choices:keys.map(k=>pool.get(k)),card:pool.get(keys[0])}];
    }
    let pulls=[];
    for(let i=0;i<count;i++){
      let force=(fsOnly&&i===0)||(thunderOnly&&i===0)||(promoOnly&&i===0),c;
      if(pack.name.startsWith('Future Stars + Thunderstruck')&&i<2)c=i?choosePromo('thunderstruck',type,random,stars):choose(stars.filter(x=>x.rarity==='future-stars'));
      else if(force||random()<grade)c=thunderOnly||thunderPromo?choosePromo('thunderstruck',type,random,stars):promoOnly?choosePromo('promo',type,random,stars):choose(stars);
      else{
        let roll=random(),t=roll<pack.odds[0]?'bronze':roll<pack.odds[0]+pack.odds[1]?'silver':'gold';
        let candidates=base.filter(x=>x.tier===t);c=choose(candidates.length?candidates:base);
      }
      let duplicate=s.inventory.some(x=>pool.get(x.key)?.playerId===c.playerId);
      let id=addCard(c);pulls.push({id,card:c,duplicate,promo:c.promo||null});
    }
    save();return pulls;
  }
  function choosePick(id,key){
    let s=get(),p=(s.pendingPicks||[]).find(x=>x.id===id);
    if(!p||!p.keys.includes(key))throw Error('Player pick is unavailable');
    let c=pool.get(key);addCard(c);s.pendingPicks=s.pendingPicks.filter(x=>x.id!==id);save();return c;
  }
  function buyPack(type,currency='coins'){let p=packs[type];if(!p)throw Error('Unknown pack');let s=get(),offer=E.packs[type];
    if(!offer)throw Error('This legacy pack is no longer sold');
    if(offer.promoCost){if(s.promoTokens<offer.promoCost)throw Error('Requires '+offer.promoCost+' Promo Tokens');s.promoTokens-=offer.promoCost}
    if(currency==='coins'){if(!s.unlimitedCoins){if(s.coins<p.cost)throw Error('Not enough Coins');s.coins-=p.cost}}
    else{if(s.squadBattleTokens<offer.tokens)throw Error('Not enough Squad Battle Tokens');s.squadBattleTokens-=offer.tokens}
    if(!offer.promoCost)s.objectives.stock[type]=(s.objectives.stock[type]||0)+1;
    s.packTokens[type]=(s.packTokens[type]||0)+1;O.progress(s,'shopBuy');save();return p}
  function objectiveClaim(id){let r=O.claim(get(),id);if(r)save();return r}
  function grantPromoTokens(amount){get().promoTokens+=amount;save()}
  function objectiveReroll(id){let r=O.reroll(get(),id);save();return r}
  function refreshShop(){let cost=O.refreshStock(get());save();return cost}
  function onObjectiveProgress(event,amount=1){let changed=O.progress(get(),event,amount);if(changed)save();return changed}
  function equipCosmetic(name){let s=get();if(!s.objectives.cosmetics.includes(name))return false;s.objectives.equipped=name;save();return true}
  function toggleFeedback(){let s=get();s.objectives.feedback=!s.objectives.feedback;save();return s.objectives.feedback}
  function preferences(){return {...(get().preferences||{switchMode:'Both'})}}
  function setPreferences(patch){let s=get();s.preferences={...preferences(),...patch};if(!['Both','Button Only','Right-Stick Only'].includes(s.preferences.switchMode))s.preferences.switchMode='Both';save();return preferences()}
  function openOwnedPack(type,random=Math.random){let s=get();if(!s.packTokens[type])throw Error('No unopened pack of this type');s.packTokens[type]--;try{return openPack(type,random,'token')}catch(e){s.packTokens[type]++;save();throw e}}
  function openTokenPack(id,random=Math.random){let pack=tokenPacks[id],s=get();if(!pack)throw Error('Unknown token store item');if(s.squadBattleTokens<pack.tokens)throw Error('Not enough Squad Battle Tokens');if(s.inventory.length>4995)throw Error('Club storage is full');s.squadBattleTokens-=pack.tokens;try{return openPack(pack.packType,random,'token')}catch(e){s.squadBattleTokens+=pack.tokens;save();throw e}}
  function assign(slot,id){
    let s=get(),c=item(id);if(!Number.isInteger(slot)||slot<0||slot>=23||!c)return false;
    const fits=(i,card)=>!card||i>=18||([0,11].includes(i)?card.position==='GK':card.position!=='GK');
    if(!fits(slot,c))throw Error('Goalkeepers must occupy goalkeeper slots');
    let existing=s.squad.findIndex(x=>item(x)?.playerId===c.playerId);
    if(existing>=0&&existing!==slot){
      if(!fits(existing,item(s.squad[slot])))throw Error('These slots cannot be swapped');
      [s.squad[slot],s.squad[existing]]=[s.squad[existing],s.squad[slot]]
    }
    else s.squad[slot]=id;
    save();return true;
  }
  function setFormation(name){if(!formationData[name])return false;get().formation=name;save();return true}
  function setManager(id){if(!managers.some(m=>m.id===id))return false;get().managerId=id;save();return true}
  function chemistry(){
    let cards=get().squad.slice(0,11).map(item).filter(Boolean),manager=managers.find(m=>m.id===get().managerId)||managers[0];
    let breakdown=field=>{let map=new Map();for(let c of cards){let v=field(c);if(v)map.set(v,(map.get(v)||0)+1)}return [...map].sort((a,b)=>b[1]-a[1]).map(([name,count])=>({name,count,chem:count>=8?3:count>=5?2:count>=3?1:0}))};
    let club=breakdown(c=>c.teamId),league=breakdown(c=>c.league),nation=breakdown(c=>c.nation),total=0;
    for(let c of cards){let cn=cards.filter(x=>x.teamId===c.teamId).length,ln=cards.filter(x=>x.league===c.league).length,nn=c.nation?cards.filter(x=>x.nation===c.nation).length:0;
      let v=(cn>=7?3:cn>=4?2:cn>=2?1:0)+(ln>=8?3:ln>=5?2:ln>=3?1:0)+(nn>=8?3:nn>=5?2:nn>=2?1:0);
      if(manager.league===c.league||(manager.nation&&manager.nation===c.nation))v++;total+=Math.min(3,v);
    }
    return {total:Math.min(33,total),club,league,nation,manager};
  }
  function buildSquad(preset='highest',cap='all'){
    let s=get(),ovrCap=typeof cap==='string'&&cap.startsWith('ovr:')?Number(cap.slice(4)):null,seen=new Set(),available=s.inventory.map(i=>({i,c:pool.get(i.key)})).filter(x=>x.c&&(!cap||cap==='all'||(ovrCap?x.c.overall<=ovrCap:x.c.tier===cap))&&!seen.has(x.c.playerId)&&seen.add(x.c.playerId)),chosen=[],used=new Set(),roles=(formationData[s.formation]||formationData['4-2-3-1']).roles;
    for(let role of roles){let options=available.filter(x=>!used.has(x.c.playerId)&&((role==='GK')===(x.c.position==='GK')));
      let value=x=>x.c.overall+(x.c.position===role?24:((related[role]||[]).includes(x.c.position)?8:0))+(preset==='highest'?0:chosen.reduce((n,y)=>n+(x.c.teamId===y.teamId?5:x.c.league===y.league?3:x.c.nation&&x.c.nation===y.nation?2:0),0));
      options.sort((a,b)=>value(b)-value(a));if(!options[0])return false;chosen.push(options[0].c);used.add(options[0].c.playerId);
    }
    let remaining=available.filter(x=>!used.has(x.c.playerId)).sort((a,b)=>b.c.overall-a.c.overall),bench=remaining.filter(x=>x.c.position==='GK').slice(0,1).concat(remaining.filter(x=>x.c.position!=='GK').slice(0,6));
    s.squad=chosen.map(c=>s.inventory.find(i=>i.key===c.key)?.id||null).concat(bench.map(x=>x.i.id));
    s.squad.push(...remaining.filter(x=>!bench.includes(x)).slice(0,5).map(x=>x.i.id));while(s.squad.length<23)s.squad.push(null);save();return true;
  }
  function team(cards,label,displayId){
    let base=ROSTERS[cards[0].teamIndex];
    let players=cards.map(c=>c.overall===c.player.overall&&c.position===c.player.pos?c.player:{...c.player,overall:c.overall,pos:c.position});
    let shape=(formationData[get().formation]||formationData['4-2-3-1']).xy.map(([x,y])=>[50-y,(x-50)*.68]).concat((base.shape||[]).slice(11,18));
    return {...base,name:label,displayId,utVirtual:true,manager:managers.find(m=>m.id===get().managerId),players,shape};
  }
  function deck(){
    let s=get(),seed=hash(s.week+':'+s.deckRevision),tiers=[
      {id:'bad',label:'Bad',min:58,max:66},
      {id:'ok',label:'OK',min:68,max:74},
      {id:'decent',label:'Decent',min:76,max:82},
      {id:'hard',label:'Hard',min:84,max:99,range:'84–91+'}
    ];
    return tiers.map((tier,i)=>{
      let random=rng(seed+i*137),candidates=baseCards.filter(c=>c.overall>=tier.min&&c.overall<=tier.max);
      let roles=slots.concat(benchRoles),used=new Set(),cards=[],keeper=shuffle(candidates.filter(c=>c.position==='GK'),random)[0];
      if(keeper){cards.push(keeper);used.add(keeper.playerId)}
      for(let [leagueIndex,l] of Object.keys(leagueLabels).entries()){
        if(cards.some(c=>c.league===l))continue;
        let choices=shuffle(candidates.filter(c=>c.league===l&&!used.has(c.playerId)),random),role=roles[leagueIndex];
        let c=choices.find(x=>x.position===role)||choices.find(x=>(related[role]||[]).includes(x.position))||choices[0];
        if(c){cards.push(c);used.add(c.playerId)}
      }
      cards=cards.concat(lineup(candidates.filter(c=>!used.has(c.playerId)),random,18-cards.length,roles.slice(cards.length)));
      let id=s.week+':'+s.deckRevision+':'+tier.id,range=tier.range||`${tier.min}–${tier.max}`;
      return {id,league:'mixed',tier:tier.id,tierLabel:tier.label,minOverall:tier.min,maxOverall:tier.max,range,label:tier.label+' · '+range+' OVR',cards,played:s.played.includes(id),overall:Math.round(cards.reduce((a,c)=>a+c.overall,0)/cards.length)};
    });
  }
  function refresh(){let s=get();if(deck().some(d=>!d.played))throw Error('Play all 4 opponents before resetting the deck');s.deckRevision++;s.played=[];save();return deck()}
  function prepareBattle(id,difficulty){
    rolloverDaily();let s=get(),op=deck().find(d=>d.id===id);
    if(!op||op.played||!difficulties.includes(difficulty))throw Error('Select an available opponent and difficulty');
    let cards=s.squad.map(item);if(cards.length!==23||cards.some((c,i)=>!c||(i<18&&([0,11].includes(i)!==(c.position==='GK'))))||new Set(cards.map(c=>c.playerId)).size!==23)throw Error('Fill all 23 squad slots with unique players and goalkeepers in both goalkeeper slots');
    session={id,difficulty,ranked:s.matchesPlayed<12,tier:op.tier};return [team(cards.slice(0,18),'My Club','UT'),team(op.cards,op.label,'SB')];
  }
  function finish(score){
    if(!session)return null;rolloverDaily();let s=get(),{id,difficulty,ranked}=session;session=null;
    if(s.played.includes(id))return null;
    let [forGoals,against]=score,win=forGoals>against,draw=forGoals===against,clean=against===0;
    let multiplier=1+difficulties.indexOf(difficulty)*.12;
    let previous=s.points,goalDifference=Math.max(-3,Math.min(5,forGoals-against)),differenceBonus=goalDifference*8;
    let basePoints=Math.round(Math.max(20,(win?100:draw?60:30)+differenceBonus+Math.min(5,forGoals)*12+(clean?25:0))*multiplier),points=ranked?basePoints:0;
    let b=E.battle,coins=(win?b.winCoins:draw?b.drawCoins:b.lossCoins)+Math.min(b.maxGoals,forGoals)*b.goalCoins;
    let sp=Math.max(b.minXp,Math.round(basePoints*b.xpFactor));
    s.points+=points;s.dailyPoints=(s.dailyPoints||0)+points;s.dailyMatches=(s.dailyMatches||0)+1;s.sp+=sp;s.coins+=coins;s.played.push(id);recordMatch(score);if(ranked)s.matchesPlayed=Math.min(12,(s.matchesPlayed||0)+1);
    let rewards=[],rankRewards=[],tokensEarned=0;
    for(let r of SQUAD_BATTLES_RANKS)if(ranked&&r.minPoints>previous&&r.minPoints<=s.points&&!s.claimedRanks.includes(r.id)){
      s.claimedRanks.push(r.id);tokensEarned+=r.tokenReward;
      for(let pack of r.packRewards){s.packTokens[pack.type]=(s.packTokens[pack.type]||0)+pack.count;rankRewards.push({rank:r.label,type:pack.type,count:pack.count});rewards.push(r.label+' · '+pack.count+' '+pack.type+' pack'+(pack.count>1?'s':''))}
      rewards.push(r.label+' · '+r.tokenReward+' Squad Battle Tokens');
    }
    s.squadBattleTokens+=tokensEarned;
    let newRank=rank();if(newRank.index>SQUAD_BATTLES_RANKS.findIndex(r=>r.id===s.highestRank))s.highestRank=newRank.id;
    if(ranked&&win&&clean){s.packTokens.bronze++;rewards.push('bronze pack · clean sheet')}
    save();return {points,basePoints,coins,sp,rewards,rankRewards,tokensEarned,matchesPlayed:s.matchesPlayed,rank:rank().name,ranked,unranked:!ranked,score:[...score]};
  }
  function abandon(){session=null}
  function restore(doc){state=validate(doc);session=null;save();return state}
  return {pool,tiers,packs,packOdds,packIconChance:iconDropRate,thunderstruckHeroes:promoCards.filter(c=>c.rarity==='thunderstruck'&&!c.promo?.isIcon),thunderstruckIcons:promoCards.filter(c=>c.rarity==='thunderstruck'&&c.promo?.isIcon),adminPackCatalog,ranks:SQUAD_BATTLES_RANKS,SQUAD_BATTLES_RANKS,tokenPacks,difficulties,slots,formationData,benchRoles,managers,tier,leagueLabels,init,get,save,preferences,setPreferences,redeemCode,item,rank,previewRank,openPack,openOwnedPack,choosePick,buyPack,openTokenPack,assign,setFormation,setManager,chemistry,fitsPosition,buildSquad,deck,refresh,prepareBattle,finish,awardMatch,adminGrantCoins,adminGrantSP,adminGrantPack,unlockPremium,abandon,importCards,restore,rolloverDaily,claimDaily,nextResetAt,localDay,exportSave,importSave,switchAccount,seasonTrack,claimSeason,claimAvailableSeason,promoCatalog,objectiveClaim,objectiveReroll,refreshShop,onObjectiveProgress,
    onObjectiveClaim:objectiveClaim,equipCosmetic,toggleFeedback,
    get importStatus(){return importStatus}};
})();
