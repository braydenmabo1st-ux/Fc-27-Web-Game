/* Rarity-aware tunnel, slate, card-assembly and player-stage walkout. */
globalThis.PackWalkout=(()=>{
  let active=null;
  const stages=[0,2,3.2,4.3,5.8,8.2,11.2,12.5],duration=26.5,overallCountDuration=2.6;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const countries={England:'GB',Spain:'ES',Germany:'DE',France:'FR',Portugal:'PT',Brazil:'BR',Argentina:'AR',Netherlands:'NL',Belgium:'BE',Italy:'IT',Norway:'NO',Sweden:'SE',Denmark:'DK',Croatia:'HR',Morocco:'MA',Senegal:'SN',Japan:'JP',USA:'US','United States':'US',Mexico:'MX',Uruguay:'UY',Colombia:'CO',Nigeria:'NG',Ghana:'GH',Canada:'CA',Ireland:'IE',Scotland:'GB',Wales:'GB',Switzerland:'CH',Austria:'AT',Poland:'PL',Turkey:'TR',Türkiye:'TR',Algeria:'DZ',Egypt:'EG',Serbia:'RS',Ukraine:'UA',Korea:'KR','South Korea':'KR','Ivory Coast':'CI','Côte d’Ivoire':'CI','Cape Verde Islands':'CV','Cabo Verde':'CV','DR Congo':'CD','Congo DR':'CD','Guinea Bissau':'GW','Guinea-Bissau':'GW',Guinea:'GN','South Africa':'ZA','Northern Ireland':'GB','Bosnia Herzegovina':'BA','Czech Republic':'CZ',Czechia:'CZ','United Arab Emirates':'AE','Saudi Arabia':'SA','New Zealand':'NZ',Australia:'AU',Chile:'CL',Ecuador:'EC',Peru:'PE',Paraguay:'PY',Jamaica:'JM',Albania:'AL',Kosovo:'XK',Finland:'FI',Israel:'IL',Cameroon:'CM',Mali:'ML',Gambia:'GM',Gabon:'GA',Iraq:'IQ',Uzbekistan:'UZ','North Macedonia':'MK','Netherlands Antilles':'AN','Republic of Ireland':'IE','Sierra Leone':'SL','Cape Verde':'CV'};
  const countryCodes={ENG:'GB',GBR:'GB',SCO:'GB',WAL:'GB',USA:'US',BRA:'BR',ESP:'ES',GER:'DE',DEU:'DE',FRA:'FR',POR:'PT',PRT:'PT',ARG:'AR',NED:'NL',NLD:'NL',BEL:'BE',ITA:'IT',NOR:'NO',SWE:'SE',DEN:'DK',CRO:'HR',MAR:'MA',SEN:'SN',JPN:'JP',MEX:'MX',URU:'UY',COL:'CO',NGA:'NG',GHA:'GH',CAN:'CA',IRL:'IE',SUI:'CH',CHE:'CH',AUT:'AT',POL:'PL',TUR:'TR',TURKEY:'TR',ALG:'DZ',EGY:'EG',SRB:'RS',UKR:'UA',KOR:'KR',CIV:'CI',CPV:'CV',COD:'CD',GNB:'GW',RSA:'ZA',AUS:'AU',NZL:'NZ',CHI:'CL',ECU:'EC',PER:'PE',PAR:'PY',JAM:'JM',ALB:'AL',FIN:'FI',ISR:'IL',CMR:'CM',IRQ:'IQ',UZB:'UZ'};
  const iconNationFallback=Object.fromEntries(Object.entries({'Ronaldo':'Portugal','Mia Hamm':'United States','Garrincha':'Brazil','George Best':'Northern Ireland','Caroline Seger':'Sweden','Oliver Kahn':'Germany','Carlos Alberto Torres':'Brazil','Carlos Alberto':'Brazil','Homare Sawa':'Japan','Roberto Baggio':'Italy','Zlatan Ibrahimović':'Sweden','Harry Kane':'England','Alessandro Nesta':'Italy','Sócrates':'Brazil','Roberto Rivellino':'Brazil','Emilio Butragueño Santos':'Spain','Emilio Butragueño':'Spain','Gabriel Batistuta Batistuta':'Argentina','Gabriel Batistuta':'Argentina','Pavel Nedvěd':'Czech Republic','Giorgio Chiellini':'Italy','Eric Cantona':'France','Laurent Blanc':'France','Philipp Lahm':'Germany','Dunga':'Brazil','Bum Kun Cha':'South Korea'}).map(([name,nation])=>[name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,''),nation]));
  const positionCodes=new Set(['GK','CB','LB','RB','LWB','RWB','CDM','CM','CAM','LM','RM','LW','RW','CF','ST']);
  const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const nameKey=v=>norm(v).replace(/[^a-z0-9]/g,'');
  function countryInfo(value){
    if(typeof value!=='string'||!value.trim())return null;
    let raw=value.trim(),upper=raw.toUpperCase(),code=countryCodes[upper]||countries[raw]||null;
    if(!code&&/^[A-Z]{2}$/.test(upper))code=upper;
    if(!code){let target=norm(raw);for(let [name,c] of Object.entries(countries))if(norm(name)===target){code=c;break}}
    if(!code){try{let display=new Intl.DisplayNames(['en'],{type:'region',fallback:'none'});for(let a=65;a<=90&&!code;a++)for(let b=65;b<=90;b++){let candidate=String.fromCharCode(a,b),label=display.of(candidate);if(label&&label!=='ZZ'&&norm(label)===norm(raw)){code=candidate;break}}}catch{}}
    if(!code)return {name:raw,code:null};
    let name=raw;
    if(countryCodes[upper])name=upper==='ENG'?'England':upper==='SCO'?'Scotland':upper==='WAL'?'Wales':new Intl.DisplayNames(['en'],{type:'region'}).of(code)||raw;
    else if(/^[A-Z]{2}$/.test(upper)){try{name=new Intl.DisplayNames(['en'],{type:'region'}).of(code)||raw}catch{}}
    else if(!countries[raw]){try{name=new Intl.DisplayNames(['en'],{type:'region'}).of(code)||raw}catch{}}
    return {name,code};
  }
  let nationsById=null,nationsByName=null,playersById=null,playersByName=null;
  const qualifies=c=>!!c&&Number(c.overall)>=((['future-stars','thunderstruck'].includes(CardArt.theme(c))||c.isPromo||c.promo)?85:87);
  function flag(name){
    let code=countryInfo(name)?.code;
    return code?String.fromCodePoint(...[...code].map(c=>127397+c.charCodeAt(0))):'◎';
  }
  function resolveWalkoutData(c){
    if(!playersById){playersById=new Map();playersByName=new Map();nationsById=new Map();nationsByName=new Map();
      for(let team of ROSTERS)for(let p of team.players){let id=String(p.eaId||p.id||''),row={player:p,team},key=nameKey(p.name);if(id)playersById.set(id,row);
        if(key){if(!playersByName.has(key))playersByName.set(key,row);else{let old=playersByName.get(key);if(old&&(String(old.player.eaId||old.player.id)!==id||old.team.id!==team.id))playersByName.set(key,null)}}
        if(team.league==='International'&&!team.utVirtual){if(id)nationsById.set(id,team.name);if(key){if(!nationsByName.has(key))nationsByName.set(key,team.name);else if(nationsByName.get(key)!==team.name)nationsByName.set(key,null)}}}}
    c=c||{};let p=c.player||{},id=String(p.eaId||p.id||''),key=nameKey(p.name||p.shirtName);
    let promo=c.promo&&typeof c.promo==='object'?c.promo:{},labels=[c.rarity,promo.set,promo.name,c.cardType,c.promo].filter(Boolean).map(v=>norm(typeof v==='object'?(v.set||v.name||v.type||''):v).replace(/[_-]+/g,' '));
    let promoLabel=labels.join(' '),theme=globalThis.CardArt?.theme?.(c)||'gold',icon=promo.isIcon===true||c.isIcon===true||/thunderstruck\s+icons?|icon/.test(promoLabel);
    let isFutureStars=theme==='future-stars'||/future stars/.test(promoLabel),isThunderstruck=theme==='thunderstruck'||/thunderstruck/.test(promoLabel);
    let matched=playersById.get(id)||playersByName.get(key)||null,metadata=isFutureStars?globalThis.FC27_PROMO_METADATA?.[promo.index]:null;
    if(metadata?.name&&key&&nameKey(metadata.name)!==key)metadata=null;
    let rawTeamId=String(c.teamId||p.teamId||p.clubId||''),cardTeam=ROSTERS.find(t=>!t.utVirtual&&rawTeamId&&String(t.id)===rawTeamId)||null,indexedTeam=Number.isInteger(c.teamIndex)?ROSTERS[c.teamIndex]:null;
    if(indexedTeam&&(indexedTeam.utVirtual||!indexedTeam.players.some(q=>String(q.eaId||q.id||'')===id||nameKey(q.name)===key)))indexedTeam=null;
    let team=cardTeam||indexedTeam||matched?.team||null;
    let data=globalThis.FC27_PLAYER_NATIONS||{},fallback=globalThis.PLAYER_NATIONS_FALLBACK||{};
    let rawNation=iconNationFallback[key]||[matched?.player?.nation,matched?.player?.nationality,data.byId?.[id],data.byName?.[key],fallback.byId?.[id],fallback.byName?.[key],nationsById.get(id),nationsByName.get(key),c.nation,metadata?.nation,p.nation,p.country,p.nationality].find(v=>typeof v==='string'&&v.trim()&&!['international','unknown','unknown nation','unknown league','national','n/a','promo','future stars','fs','thunderstruck','ul'].includes(norm(v)));
    let nationInfo=countryInfo(rawNation),nation=nationInfo?.name||'—';
    let invalidLabels=new Set(['international','unknown','unknown nation','unknown league','promo','future stars','fs','thunderstruck','pro league','ul']);
    let isCountryLabel=v=>typeof v==='string'&&!!countryInfo(v)?.code;
    let validLabel=v=>typeof v==='string'&&v.trim()&&!/^(?:[A-Z]{2,3})$/.test(v.trim())&&!invalidLabels.has(norm(v))&&!isCountryLabel(v);
    let leagueMap=globalThis.UltimateTeam?.leagueLabels||{},validLeague=v=>validLabel(v)&&(!/^[A-Z]{2,3}$/.test(v.trim())||leagueMap[v]||leagueMap[norm(v)]);
    let rawLeague=(icon?[c.leagueLabel,promo.league]:[c.leagueLabel,promo.league,p.league,c.league,metadata?.league,team?.league]).find(validLeague),league=rawLeague||'Unknown League';
    if(rawLeague&&globalThis.UltimateTeam?.leagueLabels){let label=globalThis.UltimateTeam.leagueLabels[rawLeague]||globalThis.UltimateTeam.leagueLabels[norm(rawLeague)];if(label)league=label}
    if(invalidLabels.has(norm(league)))league='Unknown League';
    let explicitClub=[c.clubLabel,c.club,promo.club,p.club,p.clubName,metadata?.club].find(validLabel);
    let rawClub=explicitClub||team?.fullName||team?.name,club=rawClub||'CLUB';
    if(icon){club=explicitClub||'THUNDERSTRUCK ICON';if(!rawLeague||invalidLabels.has(norm(rawLeague)))league='ICON ERA'}
    let positions=[c.position,promo.position,p.pos,p.position].map(v=>String(v||'').trim().toUpperCase()),position=positions.find(v=>positionCodes.has(v))||'CM';
    let overall=Number(c.overall??promo.overall??p.overall);if(!Number.isFinite(overall))overall=null;
    let isThunderstruckIcon=icon&&isThunderstruck;
    return Object.freeze({theme,isFutureStars,isThunderstruck,isIcon:icon,isThunderstruckIcon,icon,nation,nationCode:nationInfo?.code||null,league,club,team,player:matched?.player||p,position,overall,playerName:String(p.name||p.shirtName||'Player')});
  }
  function crest(identity){
    if(identity.icon)return '<span class="pw-icon-crest" aria-label="Thunderstruck Icon crest">✦</span>';
    let team=identity.team,entry=team&&(globalThis.CREST_INDEX?.[team.name]||Object.values(globalThis.CREST_INDEX||{}).find(x=>x.id===team.id));
    return entry?'<img src="'+esc(entry.path)+'" alt="'+esc(team.name)+' crest">':'<span aria-label="Club crest unavailable">'+esc(team?.id||'CLUB')+'</span>';
  }
  function badge(c){
    let id=PlayStyles?.plusList?.(c.player||{})?.[0],name=id?(PlayStyles.catalog?.[id]?.name||id):'';
    return name?PlayStyles.badge(name,true):'<b class="pw-plus-fallback">PLAYSTYLE+</b>';
  }
  function walkoutKitTeam(resolved,card){
    if(resolved.isIcon)return {id:'ICON',name:'Icon XI',fullName:'Icon XI',league:resolved.league,color:'#171923',primaryColor:'#171923',secondaryColor:'#d6b06d',dark:'#171923',trim:'#f5e6c9',short:'#171923',ink:'#fff4d5',kitSource:'ICON:heritage',sponsor:'ICON'};
    if(resolved.team)return resolved.team;
    let player=resolved.player||card?.player||{},candidateValues=[card?.teamId,card?.clubId,player.teamId,player.clubId,player.club,card?.club,resolved.club].filter(v=>typeof v==='string'&&v.trim());
    let candidateKeys=new Set(candidateValues.map(v=>nameKey(v)));
    let matched=ROSTERS.find(team=>!team.utVirtual&&[team.id,team.name,team.fullName,team.short].some(v=>v&&candidateKeys.has(nameKey(v))));
    if(matched)return matched;
    let validHex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v.trim())?v.trim():null;
    let source=player.kitColors||player.clubColors||player.colors||{},primary=validHex(card?.clubColorHex)||validHex(player.clubColorHex)||validHex(player.teamColorHex)||validHex(source.primary)||validHex(source.home)||validHex(source[0]);
    let trim=validHex(card?.clubTrimHex)||validHex(player.clubTrimHex)||validHex(player.trimColorHex)||validHex(source.trim)||validHex(source.secondary)||validHex(source[1]);
    let defaults=resolved.theme==='thunderstruck'?['#163454','#e8b64f','#111925']:resolved.theme==='future-stars'?['#1677a8','#b9efff','#10243b']:['#255b77','#f3dfaa','#10202d'];
    primary=primary||defaults[0];trim=trim||defaults[1];let short=validHex(player.shortsColorHex)||defaults[2],name=resolved.club&&resolved.club!=='CLUB'?resolved.club:'Club Kit';
    let slug=String(name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').toUpperCase(),id='WALKOUT-'+slug;
    return {id,name,fullName:name,league:resolved.league,color:primary,primaryColor:primary,secondaryColor:trim,trim,dark:short,short,ink:'#f8fafc',kitSource:'WALKOUT:'+slug,sponsor:player.clubSponsor||''};
  }
  function stats(c){
    let gk=String(c.position||c.player?.position||c.player?.pos||'').toUpperCase()==='GK',r=c.promo?.stats||c.player?.ratings||c.player?.stats||{},keys=gk?['DIV','HAN','KIC','REF','SPD','POS']:['PAC','SHO','PAS','DRI','DEF','PHY'];
    return '<div class="pw-stats '+(gk?'keeper':'')+'">'+keys.map((k,i)=>{let v=Array.isArray(r)?r[i]:r[k]??r[k.toLowerCase()];return '<span><b>'+k+'</b> '+(Number.isFinite(Number(v))?esc(v):'—')+'</span>'}).join('')+'</div>';
  }
  function leagueMark(league){
    let label=String(league||'League').trim(),parts=label.split(/\s+/).filter(Boolean),abbr=/^unknown league$/i.test(label)?'—':parts.length>1?parts.slice(0,3).map(x=>x[0]).join(''):String(parts[0]||'L').slice(0,3);
    return '<span class="pw-league-mark" title="'+esc(league)+'">'+esc(abbr.toUpperCase())+'</span>';
  }
  function audioFor(overlay){
    let audio=null,master=null,oscillators=[],beds=[],crowdStarted=false,lastEnabled=null,lastOvrTick=-Infinity;
    const enabled=()=>UltimateTeam?.get?.()?.objectives?.feedback!==false;
    function context(){
      if(audio)return audio;
      let Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return null;
      audio=new Audio();lastEnabled=enabled();master=audio.createGain();master.gain.value=lastEnabled ? .62 : 0;master.connect(audio.destination);return audio;
    }
    function sync(){
      let next=enabled();if(master&&audio?.state!=='closed'&&next!==lastEnabled)master.gain.setTargetAtTime(next ? .62 : 0,audio.currentTime,.04);
      lastEnabled=next;
    }
    function tone(frequency,duration,volume,wave='sine',at=audio.currentTime,endFrequency=frequency){
      let osc=audio.createOscillator(),gain=audio.createGain();osc.type=wave;osc.frequency.setValueAtTime(frequency,at);
      if(endFrequency!==frequency)osc.frequency.exponentialRampToValueAtTime(Math.max(35,endFrequency),at+duration);
      gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(volume,at+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,at+duration);osc.connect(gain);gain.connect(master);
      osc.start(at);osc.stop(at+duration+.01);oscillators.push(osc);
    }
    function prepare(){
      try{
        if(!enabled()||!context())return false;
        if(audio.state==='suspended')audio.resume().catch(()=>{});
        sync();return true;
      }catch{return false}
    }
    function startTunnel(){
      if(beds.length||!context())return;
      for(let [freq,volume] of [[48,.018],[72,.008]])try{
        let osc=audio.createOscillator(),gain=audio.createGain();osc.type='sine';osc.frequency.value=freq;gain.gain.value=volume;osc.connect(gain);gain.connect(master);osc.start();beds.push(osc);
      }catch{}
    }
    function startCrowd(){
      if(crowdStarted||!context())return;crowdStarted=true;
      try{
        let length=Math.max(1,Math.floor(audio.sampleRate*1.8)),buffer=audio.createBuffer(1,length,audio.sampleRate),data=buffer.getChannelData(0);
        for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(.6+.4*Math.sin(i/length*Math.PI));
        let source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();source.buffer=buffer;source.loop=true;filter.type='bandpass';filter.frequency.value=520;filter.Q.value=.55;gain.gain.setValueAtTime(.0001,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.018,audio.currentTime+1.4);source.connect(filter);filter.connect(gain);gain.connect(master);source.start();beds.push(source);
      }catch{}
    }
    function pennant(index){
      if(!prepare())return;
      try{let t=audio.currentTime,frequency=300+index*48;
        tone(92,.15,.024,'sine',t,58);tone(frequency,.24,.031,'triangle',t,frequency*.72);
        tone(frequency*2,.11,.012,'sine',t+.018,frequency*2.6);
      }catch{}
    }
    function ovrTick(value){
      if(!prepare()||audio.currentTime-lastOvrTick<.09)return;
      try{lastOvrTick=audio.currentTime;let frequency=360+(Math.max(0,Number(value)||0)%10)*18;
        tone(frequency,.075,.012,'sine',audio.currentTime,frequency*1.14);
      }catch{}
    }
    function arrival(){
      if(!prepare())return;
      try{startCrowd();let t=audio.currentTime;
        tone(146,.46,.032,'sine',t,196);tone(392,.27,.019,'triangle',t+.09,523);
        tone(587,.34,.014,'sine',t+.2,784);
      }catch{}
    }
    function hit(stage){
      if(stage>=1&&stage<=4){pennant(stage);return}
      if(stage===5)return;
      if(stage===7){arrival();return}
      if(!prepare())return;
      try{if(stage===0)startTunnel();let t=audio.currentTime,freq=stage===0?58:280;
        tone(freq,stage===0?.7:.24,stage===0?.022:.032,stage===0?'sine':'triangle',t,Math.max(45,freq*.52));
      }catch{}
    }
    function close(){for(let o of [...oscillators,...beds])try{o.stop()}catch{}oscillators=[];beds=[];if(audio&&audio.state!=='closed')audio.close().catch(()=>{});audio=null;master=null}
    return {hit,pennant,ovrTick,arrival,close,enabled,sync};
  }
  function open(root,c,cardMarkup,done){
    active?.close(true);
    let overlay=document.createElement('div'),stage=0,frame=0,closed=false,playerStage=null,modelAttempted=false,revealBuilt=false,start=performance.now();
    let resolved=resolveWalkoutData(c),theme=resolved.theme,icon=resolved.isIcon;
    overlay.className='pack-walkout pack-walkout--'+(theme==='thunderstruck'?'storm':theme==='future-stars'?'stars':'metal')+(icon?' pack-walkout--storm-icon':'');
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Pack player reveal');
    overlay.dataset.rarity=theme;overlay.dataset.stage='0';overlay.dataset.assembly='0';overlay.dataset.camera='push-in';
    let {nation,league,club,team}=resolved,pos=resolved.position,name=resolved.playerName,overall=resolved.overall??'—',ratingTarget=Number(resolved.overall),badgeHtml=badge(c),flagEmoji=flag(nation);
    if(!Number.isFinite(ratingTarget))ratingTarget=0;
    let stageTeam=walkoutKitTeam(resolved,c);
    let stageCard={...c,player:resolved.player||c.player,position:pos,walkoutTheme:theme,walkoutIcon:icon};
    overlay.innerHTML='<div class="pw-world"><video class="pw-reference-video" muted playsinline preload="none" aria-hidden="true"></video><div class="pw-camera"><div class="pw-room" aria-hidden="true"><div class="pw-room-back"></div><div class="pw-room-wall pw-room-wall-left"></div><div class="pw-room-wall pw-room-wall-right"></div><div class="pw-room-ceiling"></div><div class="pw-room-fascia"></div><div class="pw-room-ribs"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="pw-room-floor"><i></i><i></i><i></i></div><div class="pw-room-haze"></div></div><div class="pw-content">'+
      '<section class="pw-beat pw-tunnel" aria-label="Tunnel approach"><div class="pw-tunnel-frame"><i></i><i></i><i></i><i></i><span class="pw-silhouette"></span></div><small>ULTIMATE TEAM · WALKOUT</small></section>'+
      '<section class="pw-beat pw-position"><div class="pw-pennant-rig"><i class="pw-pennant-cord"></i><i class="pw-pennant-bar"></i><div class="pw-pennant pw-pennant-position"><div class="pw-pennant-face"><small>PLAYER POSITION</small><strong class="pw-position-value"></strong><span>POSITION</span></div></div></div></section>'+
      '<section class="pw-beat pw-nation"><div class="pw-pennant-rig"><i class="pw-pennant-cord"></i><i class="pw-pennant-bar"></i><div class="pw-pennant pw-pennant-nation"><div class="pw-pennant-face"><small>COUNTRY</small><b class="pw-flag"></b><strong class="pw-nation-value"></strong></div></div></div></section>'+
      '<section class="pw-beat pw-league"><div class="pw-pennant-rig"><i class="pw-pennant-cord"></i><i class="pw-pennant-bar"></i><div class="pw-pennant pw-pennant-league"><div class="pw-pennant-face"><small>LEAGUE</small><span class="pw-league-value"></span><strong class="pw-league-name"></strong></div></div></div></section>'+
      '<section class="pw-beat pw-crest"><div class="pw-pennant-rig"><i class="pw-pennant-cord"></i><i class="pw-pennant-bar"></i><div class="pw-pennant pw-pennant-crest"><div class="pw-pennant-face"><small class="pw-crest-kind">CLUB CREST</small><div class="pw-crest-ring"></div><strong class="pw-crest-name"></strong></div></div></div></section>'+
      '<section class="pw-beat pw-assembly"><div class="pw-assembly-head"><small>PLAYER CARD · '+esc(theme.replace('-',' ')).toUpperCase()+'</small></div><div class="pw-assembly-shield" data-rarity="'+esc(theme)+'"'+(icon?' data-icon="true"':'')+'>'+
        '<div class="pw-mini-strip"></div><div class="pw-assembly-rating"></div><div class="pw-assembly-portrait"></div><div class="pw-assembly-name"></div><div class="pw-assembly-stats"></div></div></section>'+
      '<section class="pw-beat pw-stride" aria-label="Stride past rare boards"><div class="pw-low-floor"></div><div class="pw-rare-boards" aria-hidden="true"><span>RARE</span><span>RARE</span><span>RARE</span></div><div class="pw-stride-contact" aria-hidden="true"></div><small>RARE</small></section>'+
      '<section class="pw-beat pw-stage-pan"><div class="pw-final-card"></div><canvas class="pw-player-canvas" aria-label="3D player stage"></canvas><div class="pw-player-fallback" aria-hidden="true"></div></section></div></div>'+
      '</div><div class="pw-actions"><button type="button" class="pw-sound"></button><button type="button" class="pw-skip"><span aria-hidden="true">↵</span> PRESS ENTER / A TO SKIP</button></div>';
    let button=overlay.querySelector('.pw-skip'),soundButton=overlay.querySelector('.pw-sound'),referenceVideo=overlay.querySelector('.pw-reference-video'),audio=audioFor(overlay),videoStarted=false;
    let positionNode=overlay.querySelector('.pw-position-value'),nationFlag=overlay.querySelector('.pw-flag'),nationNode=overlay.querySelector('.pw-nation-value'),leagueMarkNode=overlay.querySelector('.pw-league-value'),leagueNode=overlay.querySelector('.pw-league-name'),crestNode=overlay.querySelector('.pw-crest-ring'),crestKind=overlay.querySelector('.pw-crest-kind'),crestName=overlay.querySelector('.pw-crest-name'),miniStrip=overlay.querySelector('.pw-mini-strip'),ratingNode=overlay.querySelector('.pw-assembly-rating'),ratingCounter=null,portraitNode=overlay.querySelector('.pw-assembly-portrait'),nameNode=overlay.querySelector('.pw-assembly-name'),assemblyStats=overlay.querySelector('.pw-assembly-stats'),finalCard=overlay.querySelector('.pw-final-card'),stride=overlay.querySelector('.pw-stride'),stageCanvas=overlay.querySelector('.pw-player-canvas'),soundState=null;
    let miniCrest='<span class="pw-mini-crest">'+crest(resolved)+'</span>',mark=leagueMark(league);
    function syncSound(){let on=audio.enabled();if(soundState===on)return;soundState=on;soundButton.textContent='SOUND · '+(on?'ON':'OFF');soundButton.setAttribute('aria-pressed',String(on))}
    function playReferenceVideo(){
      if(!referenceVideo)return;
      referenceVideo.style.opacity='.22';referenceVideo.style.filter='brightness(.5)';referenceVideo.style.visibility='visible';
      if(!videoStarted){
        videoStarted=true;referenceVideo.preload='auto';referenceVideo.src='./assets/fc27-walkout.mp4';
        referenceVideo.addEventListener('loadedmetadata',()=>{try{if(referenceVideo.duration>13)referenceVideo.currentTime=12.5}catch{};try{let playing=referenceVideo.play();playing?.catch?.(()=>{})}catch{}},{once:true});
        try{referenceVideo.load()}catch{}
      }
      if(referenceVideo.readyState>=1){try{if(referenceVideo.currentTime<12&&referenceVideo.duration>13)referenceVideo.currentTime=12.5}catch{};if(referenceVideo.paused)try{let playing=referenceVideo.play();playing?.catch?.(()=>{})}catch{}}
    }
    function revealStage(){
      if(revealBuilt)return;revealBuilt=true;
      portraitNode.innerHTML=cardMarkup;nameNode.innerHTML='<b>'+esc(name).toUpperCase()+'</b>';
      finalCard.innerHTML=cardMarkup;
    }
    function showStageInfo(n){
      if(n===1)positionNode.textContent=pos;
      if(n===2){nationFlag.textContent=flagEmoji;nationNode.textContent=nation.toUpperCase()}
      if(n===3){leagueMarkNode.innerHTML=mark;leagueNode.textContent=league.toUpperCase()}
      if(n===4){crestNode.innerHTML=crest(resolved);crestKind.textContent=icon?'ICON CREST':'CLUB CREST';crestName.textContent=club.toUpperCase()}
      if(n===5){miniStrip.innerHTML='<span>'+flagEmoji+'</span>'+mark+miniCrest;ratingNode.innerHTML='<b class="pw-overall-counter">0</b><strong>'+esc(pos)+'</strong>'+badgeHtml;ratingCounter=overlay.querySelector('.pw-overall-counter');assemblyStats.innerHTML=stats(c)}
      if(n===6)stride.dataset.transition='rare-boards';
      if(n===7){overlay.dataset.layout='card-left-player-right';revealStage();playReferenceVideo();if(!modelAttempted&&globalThis.ModelBridge?.status==='ready'){modelAttempted=true;playerStage=globalThis.ModelBridge.createWalkoutStage(stageCanvas,stageCard,stageTeam)||null;if(playerStage)overlay.classList.remove('pw-no-model');else overlay.classList.add('pw-no-model')}else if(globalThis.ModelBridge?.status==='fallback'){modelAttempted=true;overlay.classList.add('pw-no-model')}}
    }
    function setStage(n){
      if(n===stage&&overlay.dataset.stage===String(n))return;
      stage=n;overlay.dataset.stage=String(n);overlay.dataset.camera=n===7?'final-frame':n===0||n===5?'push-in':'whip-cut-'+n;referenceVideo.style.opacity=n===7?'.22':'.001';referenceVideo.style.filter=n===7?'brightness(.5)':'brightness(.001)';audio.hit(n);overlay.dataset.assembly=n===5?'1':'0';showStageInfo(n);
    }
    function finish(){if(closed)return;close()}
    function key(e){if(e.code==='Tab'||(e.target===soundButton&&['Space','Enter'].includes(e.code)))return;if(['Space','Enter','Escape','KeyA'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)finish()}}
    function clickSkip(e){e.stopPropagation();finish()}
    function toggleSound(e){e.stopPropagation();if(globalThis.UltimateTeam?.toggleFeedback)UltimateTeam.toggleFeedback();audio.sync();syncSound();audio.hit(0)}
    function pad(){let p=GamepadInput.read()[0],pressed=!!p?.buttons[0]?.pressed;if(pressed&&padPrevious===false)finish();padPrevious=pressed}
    let padPrevious=!!GamepadInput.read()[0]?.buttons[0]?.pressed;
    function close(){
      if(closed)return;closed=true;cancelAnimationFrame(frame);document.removeEventListener('keydown',key,true);referenceVideo?.pause?.();
      button.removeEventListener('click',clickSkip);soundButton.removeEventListener('click',toggleSound);playerStage?.dispose?.();playerStage=null;audio.close();overlay.remove();active=null;done?.();
    }
    function tick(now){
      if(closed)return;
      audio.sync();syncSound();
      let elapsed=(now-start)/1000,n=0;for(let i=1;i<stages.length;i++)if(elapsed>=stages[i])n=i;setStage(n);
      if(n===5)overlay.dataset.assembly=String(Math.min(4,Math.floor(((elapsed-stages[5])/(stages[6]-stages[5]))*4)+1));
      if(n===5&&ratingCounter){let progress=Math.max(0,Math.min(1,(elapsed-stages[5])/overallCountDuration)),eased=1-Math.pow(1-progress,3),value=Math.round(ratingTarget*eased);
        if(ratingCounter.textContent!==String(value)){ratingCounter.textContent=String(value);audio.ovrTick(value)}}
      if(n===7){let progress=Math.max(0,Math.min(1,(elapsed-stages[7])/(duration-stages[7])));
        playReferenceVideo();
        if(!playerStage&&!modelAttempted&&globalThis.ModelBridge?.status==='ready'){playerStage=globalThis.ModelBridge.createWalkoutStage(stageCanvas,stageCard,stageTeam);modelAttempted=true;if(playerStage)overlay.classList.remove('pw-no-model');else overlay.classList.add('pw-no-model')}
        else if(!playerStage&&!modelAttempted&&globalThis.ModelBridge?.status==='fallback'){modelAttempted=true;overlay.classList.add('pw-no-model')}
        if(playerStage)try{playerStage.update(progress)}catch{playerStage.dispose();playerStage=null;overlay.classList.add('pw-no-model')}
      }
      pad();if(elapsed>=duration){finish();return}frame=requestAnimationFrame(tick);
    }
    button.addEventListener('click',clickSkip);soundButton.addEventListener('click',toggleSound);document.addEventListener('keydown',key,true);
    root.append(overlay);active={close:()=>close(),pad};syncSound();button.focus({preventScroll:true});
    audio.hit(0);frame=requestAnimationFrame(tick);
  }
  return {qualifies,resolveWalkoutData,sanitizeWalkoutMetadata:resolveWalkoutData,resolveWalkoutIdentity:resolveWalkoutData,identity:resolveWalkoutData,open,poll(){if(!active)return false;active.pad();return true}};
})();
