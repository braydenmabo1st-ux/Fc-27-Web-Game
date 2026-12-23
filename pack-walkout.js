/* Rarity-aware tunnel, slate, card-assembly and player-stage walkout. */
globalThis.PackWalkout=(()=>{
  let active=null;
  const stages=[0,2,3.2,4.3,5.8,8.8,11.2,15.2],duration=26.3;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const countries={England:'GB',Spain:'ES',Germany:'DE',France:'FR',Portugal:'PT',Brazil:'BR',Argentina:'AR',Netherlands:'NL',Belgium:'BE',Italy:'IT',Norway:'NO',Sweden:'SE',Denmark:'DK',Croatia:'HR',Morocco:'MA',Senegal:'SN',Japan:'JP',USA:'US','United States':'US',Mexico:'MX',Uruguay:'UY',Colombia:'CO',Nigeria:'NG',Ghana:'GH',Canada:'CA',Ireland:'IE',Scotland:'GB',Wales:'GB',Switzerland:'CH',Austria:'AT',Poland:'PL',Turkey:'TR',Algeria:'DZ',Egypt:'EG',Serbia:'RS',Ukraine:'UA',Korea:'KR','South Korea':'KR'};
  const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  let nationsById=null,nationsByName=null,playersById=null,playersByName=null;
  const qualifies=c=>!!c&&Number(c.overall)>=((['future-stars','thunderstruck'].includes(CardArt.theme(c))||c.isPromo||c.promo)?85:87);
  function flag(name){
    let code=countries[name]||(/^[A-Z]{2}$/.test(name)?name:null);
    try{if(!code){let names=new Intl.DisplayNames(['en'],{type:'region',fallback:'none'});for(let a=65;a<=90&&!code;a++)for(let b=65;b<=90;b++){let k=String.fromCharCode(a,b);if(names.of(k)?.toLowerCase()===String(name).toLowerCase()){code=k;break}}}}catch{}
    return code?String.fromCodePoint(...[...code].map(c=>127397+c.charCodeAt(0))):'◎';
  }
  function resolveWalkoutIdentity(c){
    if(!playersById){playersById=new Map();playersByName=new Map();nationsById=new Map();nationsByName=new Map();
      for(let team of ROSTERS)for(let p of team.players){let id=String(p.eaId||p.id||''),row={player:p,team};if(id)playersById.set(id,row);if(p.name)playersByName.set(norm(p.name),row);
        if(team.league==='International'&&!team.utVirtual){if(id)nationsById.set(id,team.name);nationsByName.set(norm(p.name),team.name)}}}
    let p=c.player||{},id=String(p.eaId||p.id||''),nameKey=norm(p.name).replace(/[^a-z0-9]/g,''),promoName=norm(c.promo?.set||c.rarity||c.cardType);
    let icon=!!(c.promo?.isIcon||/thunderstruck[_ -]?icons/.test(norm(c.rarity||c.cardType||c.promo?.name)));
    let matched=playersById.get(id)||playersByName.get(norm(p.name)),team=ROSTERS[c.teamIndex];if(!team||team.utVirtual)team=matched?.team||null;
    let positions=[c.position,p.pos,p.position].map(v=>String(v||'').toUpperCase()),allowed=new Set(['GK','RB','RWB','CB','LB','LWB','CDM','CM','CAM','RM','LM','RW','LW','RF','CF','LF','ST']);
    let position=positions.find(v=>allowed.has(v))||'POS';
    let validNation=v=>typeof v==='string'&&v.trim()&&!/^(?:[A-Z]{2,3})$/.test(v.trim())&&!['international','unknown','national','n/a','promo','future stars','thunderstruck'].includes(norm(v));
    let metadata=promoName.includes('future stars')?globalThis.FC27_PROMO_METADATA?.[c.promo?.index]:null,data=globalThis.FC27_PLAYER_NATIONS||{},fallback=globalThis.PLAYER_NATIONS_FALLBACK||{};
    let nation=[matched?.player?.nation,matched?.player?.nationality,data.byId?.[p.eaId],data.byName?.[nameKey],fallback.byId?.[p.eaId],fallback.byName?.[nameKey],nationsById.get(id),nationsByName.get(norm(p.name)),c.nation,metadata?.nation,(!promoName.includes('thunderstruck')?p.nation:null),p.country,p.nationality].find(validNation)||'Unknown Nation';
    let league=icon?'ICON ERA':team?.league||globalThis.UltimateTeam?.leagueLabels?.[c.league]||p.league||'Unknown League';
    if(['international','unknown','promo','future stars'].includes(norm(league)))league=icon?'ICON ERA':'Unknown League';
    let club=icon?'THUNDERSTRUCK ICON':team?.name||metadata?.club||'Unknown Club';
    return {nation,league,club,team,icon,position};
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
  function stats(c){
    let gk=String(c.position||c.player?.position||c.player?.pos||'').toUpperCase()==='GK',r=c.promo?.stats||c.player?.ratings||c.player?.stats||{},keys=gk?['DIV','HAN','KIC','REF','SPD','POS']:['PAC','SHO','PAS','DRI','DEF','PHY'];
    return '<div class="pw-stats '+(gk?'keeper':'')+'">'+keys.map((k,i)=>{let v=Array.isArray(r)?r[i]:r[k]??r[k.toLowerCase()];return '<span><b>'+k+'</b> '+(Number.isFinite(Number(v))?esc(v):'—')+'</span>'}).join('')+'</div>';
  }
  function leagueMark(league){
    let parts=String(league||'League').split(/\s+/).filter(Boolean),abbr=parts.length>1?parts.slice(0,3).map(x=>x[0]).join(''):String(parts[0]||'L').slice(0,3);
    return '<span class="pw-league-mark" title="'+esc(league)+'">'+esc(abbr.toUpperCase())+'</span>';
  }
  function audioFor(overlay){
    let audio=null,master=null,oscillators=[],beds=[],crowdStarted=false;
    const enabled=()=>UltimateTeam?.get?.()?.objectives?.feedback!==false;
    function context(){
      if(audio)return audio;
      let Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return null;
      audio=new Audio();master=audio.createGain();master.gain.value=enabled() ? .62 : 0;master.connect(audio.destination);return audio;
    }
    function sync(){if(master&&audio?.state!=='closed')master.gain.setTargetAtTime(enabled() ? .62 : 0,audio.currentTime,.04)}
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
    function hit(stage){
      if(!enabled())return;
      try{
        if(!context())return;if(audio.state==='suspended')audio.resume().catch(()=>{});sync();
        if(stage===0)startTunnel();if(stage===7)startCrowd();
        let t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain(),freq=stage===0?58:stage===7?190:stage===6?490:stage===5?82:stage===4?125:stage===3?310:stage===2?370:280;
        osc.type=stage===0?'sine':'triangle';osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(Math.max(45,freq*.52),t+(stage===0?.7:.24));
        gain.gain.setValueAtTime(stage===0?.022:.045,t);gain.gain.exponentialRampToValueAtTime(.001,t+(stage===0?.75:.28));
        osc.connect(gain);gain.connect(master);osc.start(t);osc.stop(t+(stage===0?.76:.3));oscillators.push(osc);
      }catch{}
    }
    function close(){for(let o of [...oscillators,...beds])try{o.stop()}catch{}oscillators=[];beds=[];if(audio&&audio.state!=='closed')audio.close().catch(()=>{});audio=null;master=null}
    return {hit,close,enabled,sync};
  }
  function open(root,c,cardMarkup,done){
    active?.close(true);
    let overlay=document.createElement('div'),stage=0,frame=0,closed=false,playerStage=null,modelAttempted=false,start=performance.now();
    let theme=CardArt.theme(c),resolved=resolveWalkoutIdentity(c),icon=resolved.icon;
    overlay.className='pack-walkout pack-walkout--'+(theme==='thunderstruck'?'storm':theme==='future-stars'?'stars':'metal')+(icon?' pack-walkout--storm-icon':'');
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Pack player reveal');
    overlay.dataset.rarity=theme;overlay.dataset.stage='0';overlay.dataset.assembly='0';
    let {nation,league,club,team}=resolved,pos=resolved.position,name=c.player?.name||c.player?.shirtName||'Player',overall=c.overall||c.player?.overall||'—',badgeHtml=badge(c),flagEmoji=flag(String(nation));
    let stageTeam=resolved.icon?{...(team||ROSTERS[0]),id:'ICON',name:'Icon XI',color:'#171923',primaryColor:'#171923',secondaryColor:'#d6b06d',dark:'#171923',trim:'#f5e6c9',short:'#171923',ink:'#fff4d5',kitSource:'ICON:heritage',sponsor:'ICON'}:(team||ROSTERS[0]);
    overlay.innerHTML='<div class="pw-world"><div class="pw-haze"></div><div class="pw-floor"></div><div class="pw-ribs" aria-hidden="true"></div><div class="pw-content">'+
      '<section class="pw-beat pw-tunnel" aria-label="Tunnel approach"><div class="pw-tunnel-frame"><i></i><i></i><i></i><i></i><span class="pw-silhouette"></span></div><small>ULTIMATE TEAM · WALKOUT</small></section>'+
      '<section class="pw-beat pw-position"><div class="pw-chevron"><small>PLAYER POSITION</small><strong>'+esc(pos).toUpperCase()+'</strong><span>POSITION</span></div></section>'+
      '<section class="pw-beat pw-nation"><div class="pw-slate-card"><small>COUNTRY</small><b class="pw-flag">'+flagEmoji+'</b><strong>'+esc(nation).toUpperCase()+'</strong></div></section>'+
      '<section class="pw-beat pw-league"><div class="pw-slate-card pw-league-card"><small>LEAGUE</small>'+leagueMark(league)+'<strong>'+esc(league).toUpperCase()+'</strong></div></section>'+
      '<section class="pw-beat pw-stride" aria-label="Tunnel stride"><div class="pw-low-floor"></div><span class="pw-stride-shadow" aria-hidden="true"></span><small>PLAYER WALKOUT</small></section>'+
      '<section class="pw-beat pw-crest"><div class="pw-crest-ring">'+crest(resolved)+'</div><small>'+esc(icon?'ICON':'CLUB')+'</small><strong>'+esc(club).toUpperCase()+'</strong></section>'+
      '<section class="pw-beat pw-assembly"><div class="pw-assembly-head"><small>PLAYER REVEAL · '+esc(theme.replace('-',' ')).toUpperCase()+'</small></div><div class="pw-assembly-shield">'+
        '<div class="pw-mini-strip"><span>'+flagEmoji+'</span>'+leagueMark(league)+'<span class="pw-mini-crest">'+crest(resolved)+'</span></div>'+
        '<div class="pw-assembly-rating"><b>'+esc(overall)+'</b><strong>'+esc(pos).toUpperCase()+'</strong>'+badgeHtml+'</div>'+
        '<div class="pw-assembly-portrait">'+cardMarkup+'</div>'+
        '<div class="pw-assembly-name"><b>'+esc(name).toUpperCase()+'</b>'+stats(c)+'</div></div></section>'+
      '<section class="pw-beat pw-stage-pan"><div class="pw-final-card">'+cardMarkup+'</div><div class="pw-stage-cue"><small>'+esc(theme.replace('-',' ').toUpperCase())+' WALKOUT</small><strong>'+esc(name).toUpperCase()+'</strong><span>'+esc(pos).toUpperCase()+' · '+esc(overall)+' OVR</span></div><canvas class="pw-player-canvas" aria-label="3D player walkout"></canvas><div class="pw-player-fallback" aria-hidden="true"><span></span></div><div class="pw-monolith"><small>PLAYER IDENTITY</small><div>'+flagEmoji+'<span>'+esc(nation)+'</span></div><div>'+leagueMark(league)+'<span>'+esc(league)+'</span></div><div class="pw-monolith-crest">'+crest(resolved)+'<span>'+esc(club)+'</span></div></div><div class="pw-rear-chevron"><b>'+esc(overall)+'</b><span>'+esc(pos).toUpperCase()+'</span></div></section></div></div>'+
      '<div class="pw-actions"><button type="button" class="pw-sound"></button><button type="button" class="pw-skip">Skip · A / Enter</button></div>';
    let button=overlay.querySelector('.pw-skip'),soundButton=overlay.querySelector('.pw-sound'),content=overlay.querySelector('.pw-content'),audio=audioFor(overlay);
    function syncSound(){soundButton.textContent='SOUND · '+(audio.enabled()?'ON':'OFF');soundButton.setAttribute('aria-pressed',String(audio.enabled()))}
    function setStage(n){
      if(n===stage&&overlay.dataset.stage===String(n))return;
      stage=n;overlay.dataset.stage=String(n);audio.hit(n);
      overlay.dataset.assembly=n===6?'0':'4';
      if(n===7&&!modelAttempted&&globalThis.ModelBridge?.status==='ready'){modelAttempted=true;let cv=overlay.querySelector('.pw-player-canvas');playerStage=globalThis.ModelBridge.createWalkoutStage(cv,c,stageTeam)||null;if(playerStage)overlay.classList.remove('pw-no-model');else overlay.classList.add('pw-no-model')}
      else if(n===7&&!modelAttempted&&globalThis.ModelBridge?.status==='fallback'){modelAttempted=true;overlay.classList.add('pw-no-model')}
    }
    function finish(){if(closed)return;close()}
    function key(e){if(e.code==='Tab'||(e.target===soundButton&&['Space','Enter'].includes(e.code)))return;if(['Space','Enter','Escape','KeyA'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)finish()}}
    function clickSkip(e){e.stopPropagation();finish()}
    function toggleSound(e){e.stopPropagation();if(globalThis.UltimateTeam?.toggleFeedback)UltimateTeam.toggleFeedback();audio.sync();syncSound();audio.hit(0)}
    function pad(){let p=GamepadInput.read()[0],pressed=!!p?.buttons[0]?.pressed;if(pressed&&padPrevious===false)finish();padPrevious=pressed}
    let padPrevious=!!GamepadInput.read()[0]?.buttons[0]?.pressed;
    function close(){
      if(closed)return;closed=true;cancelAnimationFrame(frame);document.removeEventListener('keydown',key,true);
      button.removeEventListener('click',clickSkip);soundButton.removeEventListener('click',toggleSound);playerStage?.dispose?.();playerStage=null;audio.close();overlay.remove();active=null;done?.();
    }
    function tick(now){
      if(closed)return;
      let elapsed=(now-start)/1000,n=0;for(let i=1;i<stages.length;i++)if(elapsed>=stages[i])n=i;setStage(n);
      if(n===6)overlay.dataset.assembly=String(Math.min(4,Math.floor((elapsed-stages[6])/1.0)+1));
      if(n===7){let progress=Math.max(0,Math.min(1,(elapsed-stages[7])/(duration-stages[7])));
        if(!playerStage&&!modelAttempted&&globalThis.ModelBridge?.status==='ready'){let cv=overlay.querySelector('.pw-player-canvas');playerStage=globalThis.ModelBridge.createWalkoutStage(cv,c,stageTeam);modelAttempted=true;if(playerStage)overlay.classList.remove('pw-no-model');else overlay.classList.add('pw-no-model')}
        else if(!playerStage&&!modelAttempted&&globalThis.ModelBridge?.status==='fallback'){modelAttempted=true;overlay.classList.add('pw-no-model')}
        if(playerStage)try{playerStage.update(progress)}catch{playerStage.dispose();playerStage=null;overlay.classList.add('pw-no-model')}
      }
      pad();if(elapsed>=duration){finish();return}frame=requestAnimationFrame(tick);
    }
    button.addEventListener('click',clickSkip);soundButton.addEventListener('click',toggleSound);document.addEventListener('keydown',key,true);
    root.append(overlay);active={close:()=>close(),pad};syncSound();button.focus({preventScroll:true});
    audio.hit(0);frame=requestAnimationFrame(tick);
  }
  return {qualifies,resolveWalkoutIdentity,identity:resolveWalkoutIdentity,open,poll(){if(!active)return false;active.pad();return true}};
})();
