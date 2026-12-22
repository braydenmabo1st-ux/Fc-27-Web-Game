globalThis.UltimateTeamIconRenderer=(()=>{
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 136" role="img" aria-label="Ultimate Team crest"><defs><linearGradient id="ut-metal" x2="1" y2="1"><stop stop-color="#fff3ae"/><stop offset=".23" stop-color="#b57c25"/><stop offset=".46" stop-color="#ffe69a"/><stop offset=".7" stop-color="#94601d"/><stop offset="1" stop-color="#f3cf6c"/></linearGradient><linearGradient id="ut-obsidian" x2=".8" y2="1"><stop stop-color="#39434b"/><stop offset=".5" stop-color="#101921"/><stop offset="1" stop-color="#27333b"/></linearGradient></defs><path d="M60 3 112 20 108 79Q103 107 60 133 17 107 12 79L8 20Z" fill="url(#ut-metal)"/><path d="M60 10 104 25 100 78Q95 102 60 124 25 102 20 78L16 25Z" fill="url(#ut-obsidian)" stroke="#f4d779" stroke-width="1.5"/><path d="M27 34 60 23 93 34M27 81 60 105 93 81" fill="none" stroke="#a57d37" stroke-width="2"/><path d="m60 37 7 15 17 2-12 12 3 17-15-8-15 8 3-17-12-12 17-2Z" fill="url(#ut-metal)" stroke="#fff0a3"/><path d="m42 88 18 12 18-12-18 6Z" fill="#eac367"/></svg>';
  let sprite=null;
  function canvas(){
    if(!sprite)sprite=new Promise((resolve,reject)=>{
      let image=new Image(),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
      image.onload=()=>{let c=document.createElement('canvas');c.width=240;c.height=272;c.getContext('2d').drawImage(image,0,0,240,272);URL.revokeObjectURL(url);resolve(c)};
      image.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Crest unavailable'))};image.src=url;
    });
    return sprite;
  }
  return {svg:()=>svg,canvas};
})();

globalThis.UltimateTeamUI=(()=>{
  const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const hex=(v,f)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:f;
  let page='hub',selectedSlot=0,selectedOpponent='',difficulty='Semi-Pro',pulls=[],reveal=0,query='',tierFilter='all',offset=0,report=null,notice='',previewReturn='hub',duplicateOnly=false,battlesTab='scouting',rewardSelected='',allRewardsOpen=false,revealReturn='store';
  let callbacks={},padPrev=[],padNav=0,walkoutPending=null,dragSlot=null,squadView='details',builderPreset='highest',builderCap='all',compareKey='';
  const ut=()=>UltimateTeam.get();
  const economy=globalThis.FC27_ECONOMY, objectives=globalThis.FC27Objectives;
  function feedback(kind){
    document.dispatchEvent(new CustomEvent('fc27:feedback',{detail:{kind}}));
  }
  let audioContext;
  function playFeedback(){
    if(!ut().objectives.feedback)return;
    try{
      navigator.vibrate?.(25);
      let Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return;
      audioContext??=new Audio();if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
      let t=audioContext.currentTime,osc=audioContext.createOscillator(),gain=audioContext.createGain();
      osc.type='sine';osc.frequency.setValueAtTime(440,t);osc.frequency.exponentialRampToValueAtTime(660,t+.09);
      gain.gain.setValueAtTime(.035,t);gain.gain.exponentialRampToValueAtTime(.001,t+.14);
      osc.connect(gain);gain.connect(audioContext.destination);osc.start(t);osc.stop(t+.15);
    }catch{}
  }
  const btn=(label,cmd,value='',cls='')=>'<button class="'+cls+'" data-ut="'+cmd+'" data-value="'+esc(value)+'">'+label+'</button>';
  function crest(c){
    let team=ROSTERS[c.teamIndex],entry=globalThis.CREST_INDEX?.[team.name]||Object.values(globalThis.CREST_INDEX||{}).find(x=>x.id===team.id);
    return entry?'<img class="ut-crest" src="'+esc(entry.path)+'" alt="">':'<span class="ut-crest ut-crest-fallback">'+esc(team.id)+'</span>';
  }
  function portrait(c){
    let a=globalThis.resolveRenderAppearance?.(c.player)||c.player.appearance||{},skin=hex(a.skinToneHex,'#b38b70'),hair=hex(a.hairColorHex,'#302820'),kit=ROSTERS[c.teamIndex];
    let ref=c.player.likeness?.referencePortrait,eaId=Number(c.player.eaId);
    let url=typeof ref==='string'&&/^https:\/\/cdn\.sofifa\.net\/players\/[\d/]+\/\d+_120\.png$/.test(ref)?ref:
      Number.isSafeInteger(eaId)&&eaId>0?'https://cdn.sofifa.net/players/'+String(eaId).padStart(6,'0').slice(0,-3)+'/'+String(eaId).padStart(6,'0').slice(-3)+'/26_120.png':null;
    let bald=a.hairStyle==='bald',long=/long|braid|locs|bun|ponytail|afro/.test(a.hairStyle||'');
    return (url?'<img class="ut-portrait ut-headshot" alt="" src="'+esc(url)+'" onerror="this.hidden=true">':'')+'<svg class="ut-portrait '+(url?'ut-portrait-fallback':'')+'" viewBox="0 0 120 105" aria-hidden="true"><path d="M8 105 15 91Q22 84 46 79L49 69H71L74 79Q98 84 105 91L112 105Z" fill="'+hex(kit.primaryColor,'#345678')+'"/><path d="m46 79 14 13 14-13-5-5H51Z" fill="'+hex(kit.secondaryColor,'#eeeadd')+'"/><path d="M49 66H71V79Q60 89 49 79Z" fill="'+skin+'"/>'+
      (long?'<path d="M36 36Q34 8 60 7 87 8 85 37L92 76 76 72 43 74 29 77Z" fill="'+hair+'"/>':'')+
      '<path d="M37 34Q32 13 59 10 87 12 83 37L80 55Q77 68 61 75 44 69 40 55Z" fill="'+skin+'"/><path d="M38 40q-8-5-5 7 2 8 8 7m40-14q8-5 5 7-2 8-7 7" fill="'+skin+'"/>'+
      (bald?'':'<path d="M37 37Q31 12 55 8 81 5 85 28L81 37 77 25Q59 19 42 28Z" fill="'+hair+'"/>')+
      '<path d="M43 40q6-4 12 0m10 0q7-4 13 0" stroke="'+hair+'" stroke-width="2.5" fill="none"/><path d="M44 44q5-3 10 0m12 0q5-3 10 0" stroke="#403329" stroke-width="2" fill="none"/><path d="m60 45-3 10 6 1m-10 7q7 3 14-1" stroke="#654838" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';
  }
  function styleRow(player,labeled=false){
    let regular=PlayStyles.normalList(player),plus=PlayStyles.plusList(player).map(id=>PlayStyles.catalog[id]?.name||id),icon=name=>PlayStyles.badge(name,false),plusIcon=name=>PlayStyles.badge(name,true);
    return '<div class="ut-card-styles" aria-label="PlayStyles: regular first, gold badges are PlayStyle Plus">'+
      (regular.length?'<span class="ut-style-group regular" title="Regular PlayStyles"'+(labeled?' aria-label="Regular PlayStyles"':'')+'>'+(labeled?'<small class="ut-style-label">BASE</small>':'')+regular.map(icon).join('')+'</span>':'')+
      (plus.length?'<span class="ut-style-group enhanced" title="PlayStyle+"'+(labeled?' aria-label="PlayStyle Plus"':'')+'>'+(labeled?'<small class="ut-style-label">PLUS</small>':'')+plus.map(plusIcon).join('')+'</span>':'')+'</div>';
  }
  function card(c,actions=''){
    if(!c)return '<div class="ut-empty">Empty slot</div>';
    let artwork=CardArt.image(c);
    if(artwork)return '<article class="ut-card card--screenshot '+CardArt.classes(c)+'"><img class="ut-card-screenshot" src="'+artwork+'" alt="'+esc(c.promo.name+' Thunderstruck')+'" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><div class="ut-art-fallback" hidden><div class="ut-card-top"><b>'+c.overall+'</b><span>'+esc(c.position)+'</span>'+crest(c)+'</div>'+portrait(c)+'</div><strong class="ut-card-name">'+esc(c.player.shirtName||c.player.name)+'</strong><small>'+c.overall+' · '+esc(c.position)+' · Thunderstruck</small>'+styleRow(c.player)+' '+(c.promo?.playstyleStatus==='unverified'?'<small>PlayStyles unavailable</small>':'')+actions+'</article>';
    return '<article class="ut-card '+CardArt.classes(c)+(CardArt.theme(c)==='future-stars'?' future-stars-card'+(c.overall>=88?' fs-high':''):'')+'">'+(CardArt.theme(c)==='future-stars'?'<em class="future-stars-tag">FUTURE STARS</em>':CardArt.theme(c)==='thunderstruck'?'<em class="storm-tag">THUNDERSTRUCK</em>':'')+'<div class="ut-card-top"><b>'+c.overall+'</b><span>'+esc(c.position)+'</span>'+crest(c)+'</div>'+portrait(c)+
      '<strong class="ut-card-name">'+esc(c.player.shirtName||c.player.name)+'</strong><small>'+esc(UltimateTeam.leagueLabels[c.league])+' · '+esc(ROSTERS[c.teamIndex].id)+'</small>'+
      styleRow(c.player)+actions+'</article>';
  }
  function rankBar(){
    let r=UltimateTeam.rank(),pct=r.next?100*(r.points-r.threshold)/(r.next-r.threshold):100;
    return '<div class="ut-rank"><span>'+esc(r.name)+' · '+r.points+' Battle Points</span><div><i style="width:'+pct+'%"></i></div><small>'+(r.next?'Next rank at '+r.next:'Top rank')+' · Daily Squad Battles reset at local midnight</small></div>';
  }
  function nav(){
    return '<header class="ut-header"><div class="ut-brand">'+UltimateTeamIconRenderer.svg()+'<div><small>FC 27</small><b>Ultimate Team</b></div></div>'+
      '<div class="ut-wallet">'+(ut().unlimitedCoins?'∞':ut().coins.toLocaleString())+' <small>COINS</small><span class="ut-token-wallet">◈ '+ut().squadBattleTokens+' <small>SB TOKENS</small></span><span>✦ '+(ut().sp||0)+' <small>XP</small></span><span>'+ (ut().premiumPassUnlocked?'PREMIUM':'FREE PASS')+'</span></div>'+btn('Save','save-game')+btn('Account','account')+btn('Exit','exit')+'</header>'+
      '<nav class="ut-nav" aria-label="Ultimate Team navigation">'+[['hub','Club'],['squad','Squad'],['store','Store'],['packs','Packs ('+Object.values(ut().packTokens).reduce((a,b)=>a+b,0)+')'],['objectives','Objectives'+(claimableCount()?' · '+claimableCount():'')],['pass','Season Pass'],['codes','Code Redemption'],['battles','Squad Battles']].map(([p,n])=>btn(n,'nav',p,page===p?'selected':'')).join('')+'</nav>';
  }
  function claimableCount(){
    let s=ut(),o=s.objectives;
    return objectives.list(s).filter(t=>!o.claimed[t.id]&&(o.progress[t.id]||0)>=t.target).length;
  }
  function timeLeft(end){
    let n=Math.max(0,Math.ceil((end-Date.now())/1000));
    return Math.floor(n/86400)+'d '+String(Math.floor(n%86400/3600)).padStart(2,'0')+'h '+String(Math.floor(n%3600/60)).padStart(2,'0')+'m';
  }
  function objectivesPage(){
    let s=ut(),o=s.objectives,cal=objectives.calendar(),tasks=objectives.list(s);
    return '<section class="fc27-feature"><small>CLUB DIRECTIVES</small><h1>Objectives</h1><p>Play with purpose. Claim XP to advance your Season Pass.</p></section>'+
      ['daily','weekly','milestone'].map(t=>'<section class="fc27-section"><div class="ut-title"><h2>'+t[0].toUpperCase()+t.slice(1)+'</h2><small>'+(t==='daily'?'Resets 00:00 UTC':t==='weekly'?'Resets Monday UTC':'Lifetime')+'</small></div><div class="fc27-grid">'+
      tasks.filter(x=>x.tier===t).map(x=>{
        let n=o.progress[x.id]||0,done=o.claimed[x.id],ready=n>=x.target;
        let limit=economy.dailyRerolls+(s.premiumPassUnlocked?economy.premiumExtraRerolls:0);
        return '<article class="fc27-objective"><small>'+t.toUpperCase()+'</small><h3>'+esc(x.title)+'</h3><p>'+esc(x.detail)+'</p><div class="fc27-meter"><i style="width:'+100*n/x.target+'%"></i></div><b>'+n+' / '+x.target+'</b><p>✦ '+x.xp+' XP · '+x.coins+' Coins'+(s.premiumPassUnlocked?' · +10% XP':'')+'</p>'+
          (done?'<span class="fc27-claimed">✓ Claimed</span>':ready?btn('Claim reward','claim-objective',x.id,'primary'):'<button disabled>In progress</button>')+
          (t==='daily'&&!done?(o.rerolls<limit?btn('Reroll · '+economy.dailyRerollCost+' Coins','reroll-objective',x.id):'<small>Daily rerolls used</small>'):'')+'</article>';
      }).join('')+'</div></section>').join('');
  }
  function codePage(){return '<section class="ut-panel"><small>CLUB REWARDS</small><h1>Code Redemption</h1><p>Enter a game reward code to claim its benefits.</p><form id="ut-code-form"><label>Reward code <input id="ut-code-input" placeholder="Enter code" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label> <button class="primary" type="submit">Redeem</button></form></section>'}
  function seasonPass(){
    let rows=UltimateTeam.seasonTrack(),level=Math.min(economy.levels,Math.floor((ut().sp||0)/economy.levelXp));
    function reward(r,club){
      let item=club?r.club:r.free,key=r.level+(club?':club':':free'),claimed=ut().seasonPassClaims.includes(key),
        available=ut().sp>=r.sp&&(!club||ut().premiumPassUnlocked);
      let label=item.type==='coins'?item.amount.toLocaleString()+' Coins':item.type==='tokens'?item.amount+' SB Tokens':
        item.type==='pack'?(UltimateTeam.packs[item.pack]?.name||'Pack'):item.type==='cosmetic'?item.name:'Reward';
      return '<article class="sp-tile '+(club?'premium':'free')+(r.level===Math.max(1,level)?' featured':'')+(claimed?' claimed':'')+'">'+
        '<small>'+(club?'PREMIUM':'BASIC')+'</small><span class="sp-reward">'+esc(label)+'</span>'+
        (claimed?'<b>✓ Claimed</b>':available?btn('Claim','claimpass'+(club?'club':''),r.level):'<button disabled>Locked</button>')+'</article>';
    }
    return '<section class="ut-panel sp-screen fc27-pass"><small>SEASON PROGRESSION · ENDS IN <span data-season-clock>'+timeLeft(objectives.calendar().seasonEnd)+'</span></small><h1>Season Pass</h1><p>✦ '+(ut().sp||0)+' XP · Level '+level+' / '+economy.levels+'</p>'+
      (!ut().premiumPassUnlocked?btn('Unlock Premium · '+economy.premiumCost.toLocaleString()+' Coins','premium-buy','','primary'):'<p>Premium active · +10% objective XP · extra daily reroll</p>')+btn('Claim all available','claim-all-pass','','primary')+
      '<div class="sp-progress"><i style="width:'+(level>=economy.levels?100:ut().sp%economy.levelXp/economy.levelXp*100)+'%"></i></div><div class="sp-track">'+
      rows.map(r=>'<div class="sp-level"><b class="sp-level-label">LEVEL '+String(r.level).padStart(2,'0')+'</b><div class="sp-tiles">'+reward(r,false)+reward(r,true)+'</div></div>').join('')+'</div></section>';
  }
  function hub(){
    return '<section class="ut-hero"><div><small>YOUR CLUB · '+esc(ut().objectives.equipped||'Club Crest')+'</small><h1>Ultimate Team</h1><p>Build your XI, open packs and earn rewards in Squad Battles.</p><div class="ut-actions">'+btn('Play Squad Battles','nav','battles','primary')+btn('Manage squad','nav','squad')+btn('Objectives','nav','objectives')+'</div></div><div class="ut-hero-mark">'+UltimateTeamIconRenderer.svg()+'</div></section>'+
      '<div class="ut-grid-two"><section class="ut-panel"><h2>Weekly rank</h2>'+rankBar()+'</section><section class="ut-panel"><h2>Club storage</h2><p>'+ut().inventory.length+' items · '+Object.values(ut().packTokens).reduce((a,b)=>a+b,0)+' reward packs</p>'+
      '<div class="ut-actions">'+btn('Browse players','nav','club')+btn('Duplicate storage','duplicates')+btn('Export save','export')+btn('Import save','import')+'<input id="ut-import" type="file" accept=".json,application/json" hidden></div></section></div>'+
      (ut().objectives.cosmetics.length?'<section class="ut-panel"><h2>Club titles</h2><div class="ut-actions">'+ut().objectives.cosmetics.map(n=>btn(esc(n)+(ut().objectives.equipped===n?' ✓':''),'equip-title',n)).join('')+'</div></section>':'')+
      '<section class="ut-panel"><h2>Feedback</h2>'+btn('Sound &amp; haptics · '+(ut().objectives.feedback?'On':'Off'),'toggle-feedback')+'</section>';
  }
  function squad(){
    let s=ut(),chem=UltimateTeam.chemistry(),formation=UltimateTeam.formationData[s.formation]||UltimateTeam.formationData['4-2-3-1'],selected=UltimateTeam.item(s.squad[selectedSlot]),player=selected?.player||{},ratings=player.ratings||[],view=squadView,comp=compareKey?UltimateTeam.pool.get(compareKey):null;
    let comparePanel=comp&&selected?'<div class="ut-compare-panel"><header>PLAYER COMPARISON <button data-ut="clearcompare" aria-label="Clear comparison">×</button></header><div><span>'+esc(player.shirtName||player.name)+'</span><b>'+selected.overall+'</b><em>vs</em><span>'+esc(comp.player.shirtName||comp.player.name)+'</span><b>'+comp.overall+'</b></div><small>'+esc(selected.position)+' ↔ '+esc(comp.position)+' · '+esc(ROSTERS[comp.teamIndex].id)+'</small></div>':'';
    let leagueBars=chem.league.slice(0,8).map(x=>'<div class="ut-link-row"><span>'+esc(UltimateTeam.leagueLabels[x.name]||x.name)+'</span><b>'+x.count+'</b><i>'+('●'.repeat(x.chem)+'○'.repeat(3-x.chem))+'</i></div>').join('');
    let nationBars=chem.nation.slice(0,8).map(x=>'<div class="ut-link-row"><span>'+esc(x.name)+'</span><b>'+x.count+'</b><i>'+('●'.repeat(x.chem)+'○'.repeat(3-x.chem))+'</i></div>').join('');
    let clubBars=chem.club.slice(0,8).map(x=>'<div class="ut-link-row"><span>'+esc(x.name)+'</span><b>'+x.count+'</b><i>'+('●'.repeat(x.chem)+'○'.repeat(3-x.chem))+'</i></div>').join('');
    let pitch=formation.roles.map((role,i)=>{let c=UltimateTeam.item(s.squad[i]),[x,y]=formation.xy[i],chemPips=c?'<span class="ut-chem-pips">'+('●'.repeat(Math.min(3,Math.max(1,Math.round(chem.total/11))))+'○'.repeat(3-Math.min(3,Math.max(1,Math.round(chem.total/11)))))+'</span>':'';
      let fits=c&&UltimateTeam.fitsPosition(c,role);
      return '<button draggable="true" class="ut-pitch-slot '+(selectedSlot===i?'selected ':'')+(c&&!fits?'out-of-position':'')+'" style="--x:'+x+'%;--y:'+y+'%" data-ut="selectslot" data-value="'+i+'" data-slot="'+i+'"><span class="ut-role">'+esc(role)+(fits?'+':'')+'</span><span class="ut-mini-card '+CardArt.classes(c)+'">'+(CardArt.image(c)?'<img class="ut-mini-screenshot" onerror="this.remove()" src="'+CardArt.image(c)+'" alt="'+esc(c.promo.name)+'">':'')+'<b>'+(c?.overall||'—')+'</b><em>'+(c?esc((c.player.shirtName||c.player.name).split(' ').slice(-1)[0]):'Empty')+'</em><small>'+(c?esc(ROSTERS[c.teamIndex].id+' · '+(c.nation||UltimateTeam.leagueLabels[c.league])):'Tap to add')+'</small>'+chemPips+'</span></button>';
    }).join('');
    let strip=(from,to,label)=>'<section class="ut-strip-group"><header><b>'+label+'</b><span>'+Math.max(0,to-from)+' slots</span></header><div class="ut-strip">'+Array.from({length:to-from},(_,j)=>{let i=from+j,c=UltimateTeam.item(s.squad[i]);return '<button draggable="true" class="ut-strip-slot '+CardArt.classes(c)+' '+(selectedSlot===i?'selected':'')+'" data-ut="selectslot" data-value="'+i+'" data-slot="'+i+'"><small>'+label+' '+(j+1)+'</small><b>'+(c?c.overall:'—')+'</b><span>'+(c?esc(c.player.shirtName||c.player.name):'Empty')+'</span><em>'+(c?esc(c.position):'Add player')+'</em></button>'}).join('')+'</div></section>';
    return '<div class="ut-squad-heading"><div><small>MY CLUB · '+esc(s.formation)+'</small><h2>Squad</h2></div><div class="ut-squad-tools"><label>Formation <select id="ut-formation">'+Object.keys(UltimateTeam.formationData).map(f=>'<option '+(f===s.formation?'selected':'')+'>'+f+'</option>').join('')+'</select></label>'+btn('Team Management','manage')+btn('Search Club','nav','club')+btn('Squad Battles →','nav','battles','primary')+'</div></div>'+
      '<div class="ut-squad-layout"><aside class="ut-summary"><div class="ut-club-mark">FC</div><small>CLUB NAME</small><h3>My Club</h3><div class="ut-summary-numbers"><span><b>★★★★★</b><small>RATING</small></span><span><b>'+Math.round(s.squad.slice(0,11).map( UltimateTeam.item).filter(Boolean).reduce((n,c)=>n+c.overall,0)/(s.squad.slice(0,11).filter(Boolean).length||1))+'</b><small>SQUAD OVR</small></span></div><div class="ut-chem-total"><b>'+chem.total+' <small>/ 33</small></b><span>Total Chemistry</span></div><button data-ut="manage">Team Management <b>›</b></button><div class="ut-link-scroll"><h4>League Links</h4>'+ (leagueBars||'<p class="ut-muted">Add players to build links.</p>')+'<h4>Nation Links</h4>'+ (nationBars||'<p class="ut-muted">Nation data appears when available.</p>')+'<h4>Club Links</h4>'+ (clubBars||'<p class="ut-muted">No club links yet.</p>')+'</div></aside>'+
      '<main class="ut-squad-main"><div class="ut-pitch-toolbar"><span>Starting XI · '+esc(s.formation)+'</span>'+btn(view==='chemistry'?'Chemistry View ✓':'Chemistry View','toggleview','chemistry')+btn(view==='roles'?'Role View ✓':'Role View','toggleview','roles')+'</div><div class="ut-pitch ut-view-'+view+'"><div class="ut-pitch-lines"><i></i><b></b><em></em><strong></strong></div>'+pitch+'</div>'+strip(11,18,'SUB')+strip(18,23,'RES')+'<div class="ut-manager-row"><span>MGR</span><b>'+esc(chem.manager.name)+'</b>'+btn('Change manager','manage')+'</div><div class="ut-quickbar">'+btn('Swap','nav','club')+btn('Back','nav','hub')+btn('Actions','manage')+btn('Search','nav','club')+btn('Views','toggleview','roles')+btn('Details / Chemistry View','toggleview',view==='chemistry'?'details':'chemistry')+'</div></main>'+
      '<aside class="ut-inspector">'+(selected?'<div class="ut-inspector-top">'+crest(selected)+'<div><small>PLAYER INSPECTOR</small><h3>'+esc(player.name)+'</h3><span>'+esc(selected.position)+' · '+esc(ROSTERS[selected.teamIndex].name)+'</span></div></div>'+card(selected,'')+'<div class="ut-core-stats">'+[['PAC',0],['SHO',1],['PAS',2],['DRI',3],['DEF',4],['PHY',5]].map(([name,i])=>'<div><b>'+name+'</b><span><i style="width:'+Math.max(0,Math.min(100,ratings[i]||player.overall||0))+'%"></i></span><strong>'+(ratings[i]||player.overall||0)+'</strong></div>').join('')+'</div><div class="ut-player-meta"><b>'+esc(player.positionType||player.pos||'Player')+'</b>'+styleRow(player,true)+'</div>'+comparePanel+btn('Change player','slot',selectedSlot,'primary')+btn('3D Preview','preview',selected.key):'<div class="ut-empty">Select a player</div>')+'</aside></div>'+
      (compareKey&&UltimateTeam.pool.has(compareKey)?'<div class="ut-compare-note">Compare target: '+esc(UltimateTeam.pool.get(compareKey).player.name)+' · '+UltimateTeam.pool.get(compareKey).overall+' OVR '+btn('Clear comparison','clearcompare')+'</div>':'')+
      '<details class="ut-builder"><summary>Squad Builder · Auto-fill / Optimize XI</summary><div class="ut-builder-controls"><label>Preset <select id="ut-builder-preset">'+[['highest','Highest OVR'],['chemistry','Best Chemistry'],['links','League / Nation Link']].map(([v,l])=>'<option value="'+v+'" '+(builderPreset===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label><label>Tier / OVR cap <select id="ut-builder-cap">'+[['all','No cap'],['gold','Gold'],['silver','Silver'],['bronze','Bronze'],['ovr:90','OVR ≤ 90'],['ovr:85','OVR ≤ 85'],['ovr:80','OVR ≤ 80'],['ovr:74','OVR ≤ 74']].map(([v,l])=>'<option value="'+v+'" '+(builderCap===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+btn('Build squad','build','', 'primary')+'</div></details>';
  }
  function management(){return '<div class="ut-title"><div><small>TEAM MANAGEMENT</small><h2>Formation &amp; Manager</h2></div>'+btn('Back to Squad','nav','squad')+'</div><div class="ut-panel ut-management"><label>Formation<select id="ut-formation">'+Object.keys(UltimateTeam.formationData).map(f=>'<option '+(f===ut().formation?'selected':'')+'>'+f+'</option>').join('')+'</select></label><label>Manager<select id="ut-manager">'+UltimateTeam.managers.map(m=>'<option value="'+m.id+'" '+(ut().managerId===m.id?'selected':'')+'>'+esc(m.name)+'</option>').join('')+'</select></label><p>Formation slots are saved with your Squad Battles lineup. Manager league or nation links add one chemistry point where the roster has matching data.</p>'+btn('Apply auto squad','build','','primary')+'</div>'}
  function club(){
    let s=ut(),seenPlayers=new Set(),duplicates=new Set();
    for(let i of s.inventory){let c=UltimateTeam.pool.get(i.key);if(!c)continue;if(seenPlayers.has(c.playerId))duplicates.add(i.id);else seenPlayers.add(c.playerId)}
    let filtered=s.inventory.filter(i=>{
      let c=UltimateTeam.pool.get(i.key);return c&&(!duplicateOnly||duplicates.has(i.id))&&(tierFilter==='all'||c.tier===tierFilter)&&c.player.name.toLowerCase().includes(query.toLowerCase());
    }),limit=24,shown=filtered.slice(offset,offset+limit);
    return '<div class="ut-title"><div><small>CLUB STORAGE</small><h2>'+(duplicateOnly?'Duplicate storage':'Player items')+'</h2></div>'+btn('Back to squad','nav','squad')+'</div>'+
      '<div class="ut-filters"><label>Search <input id="ut-search" value="'+esc(query)+'" placeholder="Player name"></label><label>Tier <select id="ut-tier">'+['all',...UltimateTeam.tiers].map(t=>'<option '+(t===tierFilter?'selected':'')+'>'+t+'</option>').join('')+'</select></label></div>'+
      '<p>Assign to '+(selectedSlot<11?'XI '+(selectedSlot+1):'Bench '+(selectedSlot-10))+' · '+filtered.length+' items</p><div class="ut-cards">'+shown.map(i=>{
        let c=UltimateTeam.pool.get(i.key),dup=duplicates.has(i.id);
        return card(c,'<div class="ut-card-actions">'+(dup?'<small>Duplicate</small>':'')+btn('Assign','assign',i.id,'primary')+btn('Compare','compare',c.key)+btn('3D preview','preview',c.key)+'</div>');
      }).join('')+(shown.length?'':'<p>No matching items.</p>')+'</div><div class="ut-actions">'+btn('Previous','prev')+btn('Next','next')+'</div>';
  }
  function oddsDetails(type){
    let odds=UltimateTeam.packOdds(type);if(!odds)return '';
    let p=economy.packs[type],packName=UltimateTeam.packs[type]?.name||'',fixed=(p?.guarantees||[]).map(g=>g==='future-stars'?'Future Stars':g==='thunderstruck'?'Thunderstruck':g==='thunderstruck-icons'?'Thunderstruck Icon':g==='promo'?'Promo':g+' OVR'),hasThunder=(odds.thunderstruck||0)>0||(p?.guarantees||[]).includes('thunderstruck')||(p?.guarantees||[]).includes('promo')||/Thunderstruck/i.test(packName);
    return '<details class="ut-odds"><summary>Details · Pack odds</summary>'+(fixed.length?'<p>Guaranteed: '+esc(fixed.join(' · '))+'</p>':'')+'<p>Average chance per player slot</p><dl>'+
      Object.entries(odds).map(([tier,prob])=>'<div><dt>'+ (tier==='thunderstruck-icons'?'Thunderstruck Icon':tier[0].toUpperCase()+tier.slice(1))+'</dt><dd>'+(prob*100).toFixed(2)+'%</dd></div>').join('')+(hasThunder&&!Object.hasOwn(odds,'thunderstruck-icons')?'<div><dt>Thunderstruck Icon</dt><dd>'+(UltimateTeam.packIconChance(type)*100).toFixed(2)+'%</dd></div>':'')+'</dl>'+(hasThunder?'<p class="ut-icon-odds">Tiered Thunderstruck Icon chance: '+(UltimateTeam.packIconChance(type)*100).toFixed(0)+'% per player slot. Future Stars-only packs stay Future Stars-only.</p>':'')+'</details>';
  }
  function store(){
    let s=ut(),o=s.objectives;
    let groups=[['Promo Packs',Object.entries(economy.packs).filter(([,p])=>p.guarantees?.some(g=>['future-stars','thunderstruck','promo'].includes(g))||p.promoPool).map(([k])=>k)],
      ['Player Picks',Object.entries(economy.packs).filter(([,p])=>p.pick).map(([k])=>k)],
      ['Rating Upgrades',Object.entries(economy.packs).filter(([,p])=>p.guarantees?.some(g=>/^\d+\+$/.test(g))).map(([k])=>k)],
      ['Packs',Object.entries(economy.packs).filter(([,p])=>!p.guarantees&&!p.promoPool&&!p.pick).map(([k])=>k)]];
    return '<section class="fc27-feature"><small>FULL PACK CATALOG</small><h1>Pack Store</h1><p>Every available pack is listed below. Promo and rating odds are shown before purchase.</p></section>'+
      groups.map(([label,keys])=>'<section class="fc27-section"><h2>'+label+'</h2><div class="fc27-grid">'+keys.map(t=>{
        let p=economy.packs[t];if(!p)return '';
        let miss=o.pity[t]||0;
        let fixed=p.guarantees||[],count=(p.count??1)+fixed.length;
        let cost=p.promoCost?((s.promoTokens||0)>=p.promoCost?p.promoCost+' Promo Tokens':'Need '+p.promoCost+' Promo Tokens'):p.coins.toLocaleString()+' Coins';
        return '<section class="ut-pack fc27-offer '+t+'"><div class="fc27-pack-mark" aria-hidden="true">◆</div><small>AVAILABLE NOW</small><h3>'+esc(p.name)+'</h3><p>'+(p.positions?'Midfield-focused player pool':'All positions')+'</p>'+
          '<p>'+count+' player items'+(fixed.length?' · '+fixed.length+' guaranteed slots':'')+'</p>'+
          oddsDetails(t)+'<p>Gold weight bonus after '+economy.pityStep+' packs without Gold or Promo · '+miss+' current misses</p>'+
          (p.promoCost?btn(cost,'buy',t,s.promoTokens>=p.promoCost?'primary':''):btn(cost,'buy',t,'primary')+btn(p.tokens+' SB Tokens','buy-token',t))+'</section>';
      }).join('')+'</div></section>').join('');
  }
  function packsPage(){let pending=(ut().pendingPicks||[]).map(p=>'<section class="ut-pack"><h3>Unclaimed Player Pick</h3>'+btn('Choose player','resume-pick',p.id)+'</section>').join('');let entries=Object.entries(ut().packTokens).filter(([,n])=>n>0);return '<div class="ut-title"><div><small>UNOPENED ITEMS</small><h2>Packs</h2></div><b>'+entries.reduce((n,[,c])=>n+c,0)+' unopened</b></div><div class="ut-pack-grid">'+pending+entries.map(([k,n])=>'<section class="ut-pack"><h3>'+esc(UltimateTeam.packs[k]?.name||k)+'</h3><p>Owned · '+n+'</p>'+oddsDetails(k)+btn('Open Pack','open-owned',k,'primary')+'</section>').join('')+'</div>'+(entries.length?'':'<p>No unopened packs. Visit Store or Squad Battles rewards to get packs.</p>')}
  function rankCrest(r,large=false){
    let tier=r.id.split('_')[0],col=tier==='elite'?'#e8d08c':tier==='gold'?'#e8bd54':tier==='silver'?'#cbd8dc':'#bd855c',size=large?148:38;
    return '<svg class="ut-rank-crest '+(large?'large':'')+'" viewBox="0 0 100 116" width="'+size+'" height="'+Math.round(size*1.16)+'" aria-label="'+esc(r.label)+' crest"><path d="M50 4 91 18 87 68Q83 92 50 111 17 92 13 68L9 18Z" fill="#101a20" stroke="'+col+'" stroke-width="6"/><path d="M50 17 78 27 75 66Q72 81 50 96 28 81 25 66L22 27Z" fill="'+col+'22" stroke="'+col+'" stroke-width="2"/><path d="m50 30 6 12 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2Z" fill="'+col+'"/><text x="50" y="89" text-anchor="middle" fill="'+col+'" font-size="11" font-weight="900">'+r.id.split('_')[1].toUpperCase()+'</text></svg>';
  }
  const localZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'Local time';
    function resetCountdown(){let ms=Math.max(0,UltimateTeam.nextResetAt()-Date.now());return [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')}
  function battleTelemetry(){UltimateTeam.rolloverDaily();let r=UltimateTeam.rank(),matches=Math.min(12,ut().matchesPlayed||0),deck=UltimateTeam.deck(),canReset=deck.length===4&&deck.every(d=>d.played),pending=ut().pendingDailyClaim;return '<div class="ut-battle-telemetry"><div><small>DAILY MATCHES</small><b>'+matches+'<i>/12</i></b>'+(matches>=12?'<em class="ut-cap-badge">UNRANKED · CAP REACHED</em>':'')+'</div><div><small>DAILY POINTS</small><b>'+Number(ut().dailyPoints||0).toLocaleString()+'</b></div><div><small>12:00 AM · '+esc(localZone())+'</small><b id="ut-reset-countdown">'+resetCountdown()+'</b></div><div class="ut-current-rank">'+rankCrest(r)+'<span><small>CURRENT RANK</small><b>'+esc(r.name)+'</b></span></div>'+(pending?'<button data-ut="claim-daily">Claim previous day</button>':'')+'<button data-ut="refresh" '+(canReset?'':'disabled title="Play all four opponents first"')+'>Reset Opponents ↻</button></div>'}
  function opponentChemistry(cards){let xi=cards.slice(0,11),total=0;for(let c of xi){let club=xi.filter(x=>x.teamId===c.teamId).length,league=xi.filter(x=>x.league===c.league).length,nation=c.nation?xi.filter(x=>x.nation===c.nation).length:0;total+=Math.min(3,(club>=7?3:club>=4?2:club>=2?1:0)+(league>=8?3:league>=5?2:league>=3?1:0)+(nation>=8?3:nation>=5?2:nation>=2?1:0))}return Math.min(33,total)}
  function scouting(){
    let deck=UltimateTeam.deck(),selected=deck.find(d=>d.id===selectedOpponent)||deck.find(d=>!d.played)||deck[0];
    selectedOpponent=selected?.id||'';let team=selected&&ROSTERS[selected.cards[0].teamIndex],top=selected?.cards.slice(0,3)||[],region='Premier League · LaLiga · Bundesliga · International';
    let linked=selected?opponentChemistry(selected.cards):0;
    return battleTelemetry()+'<div class="ut-battle-subnav">'+btn('Opponent Scouting','btab','scouting',battlesTab==='scouting'?'selected':'')+btn('Ranks & Rewards','btab','rewards',battlesTab==='rewards'?'selected':'')+'<label>Difficulty <select id="ut-difficulty">'+UltimateTeam.difficulties.map(d=>'<option '+(d===difficulty?'selected':'')+'>'+d+'</option>').join('')+'</select></label></div>'+
      '<div class="ut-scout-layout"><aside class="ut-opponent-list"><div class="ut-section-label">OPPONENT TIERS · '+deck.length+'</div>'+deck.map(d=>'<button class="ut-opponent-choice '+(selected?.id===d.id?'active':'')+' '+(d.tier||'')+'" data-ut="opponent" data-value="'+esc(d.id)+'" '+(d.played?'disabled':'')+'><span class="ut-opponent-check">'+(d.played?'✓':'○')+'</span><b>'+esc(d.tierLabel)+' TIER</b><small>'+esc(d.range)+' OVR · '+d.overall+' avg · '+(d.played?'Complete':'Ready')+'</small></button>').join('')+'</aside>'+
      '<section class="ut-scout-center"><div class="ut-scout-club-head"><div class="ut-club-mark">SB</div><div><small>CROSS-LEAGUE SCOUTING REPORT</small><h2>'+esc(selected?.tierLabel||'Opponent')+' · '+esc(selected?.range)+' OVR</h2><span>Mixed club and international squad · Est. 2026</span></div><b class="ut-scout-stars">'+('★'.repeat(Math.max(1,Math.min(5,Math.round((selected?.overall||60)/20)))))+'</b></div>'+
      '<div class="ut-scout-metrics"><div><small>SQUAD OVR</small><b>'+selected?.overall+'</b></div><div><small>CHEMISTRY</small><b>'+linked+'<i>/ 33</i></b><span><i style="width:'+linked/33*100+'%"></i></span></div><div><small>REGION</small><b>'+esc(region)+'</b></div></div>'+
      '<div class="ut-stadium-card"><div class="ut-stadium-lights"></div><div class="ut-stadium-pitch"></div><span>STADIUM PREVIEW · SQUAD BATTLES ARENA</span></div>'+
      '<div class="ut-kit-row"><div><small>HOME KIT</small><span style="--kit:'+esc(team?.primaryColor||'#386f48')+';--trim:'+esc(team?.secondaryColor||'#f2eee0')+'"></span><b>'+esc(team?.id||'FC')+'</b></div><div><small>AWAY KIT</small><span style="--kit:'+esc(team?.secondaryColor||'#e8e4d8')+';--trim:'+esc(team?.primaryColor||'#386f48')+'"></span><b>ALT</b></div></div></section>'+
      '<aside class="ut-scout-rail"><section><small>TACTIC</small><h3>Balanced Setup</h3><div class="ut-tactic-row"><span>Formation</span><b>'+esc(team?.formation||'4-3-3')+'</b></div><div class="ut-tactic-row"><span>Build-Up</span><b>Balanced</b></div><div class="ut-tactic-row"><span>Defensive Approach</span><b>Balanced</b></div><div class="ut-top-player-row"><small>TOP PLAYERS</small>'+top.map(c=>'<div>'+card(c,'')+'</div>').join('')+'</div></section><section><small>SCOUT NOTES</small><h3>Strengths</h3><ul><li>Average rating '+selected?.overall+' OVR</li><li>Cross-league player pool</li></ul><h3>Weaknesses</h3><ul><li>Compare your chemistry links before kickoff</li></ul></section><label class="ut-difficulty">Difficulty <select id="ut-difficulty-rail">'+UltimateTeam.difficulties.map(d=>'<option '+(d===difficulty?'selected':'')+'>'+d+'</option>').join('')+'</select></label><small class="ut-points-preview">Points: match result + goals + goal difference + clean sheet · '+esc(difficulty)+' × '+(1+UltimateTeam.difficulties.indexOf(difficulty)*.12).toFixed(2)+'</small>'+(selected?.played?'<button disabled>Opponent complete · Reset deck to replay</button>':btn(ut().matchesPlayed>=12?'Replay Match · UNRANKED':'Play Match ▶','battle',selected?.id||'','primary'))+'</aside></div>';
  }
  function rewards(){
    let ranks=UltimateTeam.SQUAD_BATTLES_RANKS,current=UltimateTeam.rank(),active=ranks.find(r=>r.id===rewardSelected)||current.definition,index=ranks.findIndex(r=>r.id===active.id),next=ranks[index+1],previous=ranks[index-1],progress=next?Math.min(100,Math.max(0,(ut().points-active.minPoints)/(next.minPoints-active.minPoints)*100)):100;
    return battleTelemetry()+'<div class="ut-battle-subnav">'+btn('Opponent Scouting','btab','scouting')+btn('Ranks & Rewards','btab','rewards','selected')+'</div><div class="ut-rewards-layout"><aside class="ut-rank-rail"><small>RANK LADDER</small>'+ranks.map(r=>'<button class="ut-rank-node '+(r.id===active.id?'active':'')+' '+(r.minPoints<=ut().points?'unlocked':'locked')+'" data-ut="rank" data-value="'+r.id+'">'+rankCrest(r)+'<span>'+esc(r.label)+'</span>'+(r.minPoints<=ut().points?'<i>✓</i>':'')+'</button>').join('')+'</aside>'+
      '<section class="ut-rank-showcase">'+rankCrest(active,true)+'<small>SQUAD BATTLES RANK</small><h2>'+esc(active.label)+'</h2><p>Reach <b>'+active.minPoints.toLocaleString()+' Battle Points</b> to unlock this rank.</p><div class="ut-rank-progress"><div><b>'+ut().points.toLocaleString()+'</b><span> / '+(next?next.minPoints.toLocaleString():'MAX')+' points</span></div><span><i style="width:'+progress+'%"></i></span><small>'+Math.round(progress)+'% toward '+(next?esc(next.label):'maximum rank')+'</small></div><div class="ut-rank-share">Rank tier <b>'+Math.round((index+1)/ranks.length*100)+'%</b><span>'+esc(previous?.label||'Starting Rank')+' → '+esc(next?.label||'Top Rank')+'</span></div>'+btn('See All Rewards','allrewards','','primary')+'</section>'+
      '<aside class="ut-reward-panel"><div class="ut-section-label">RANK REWARDS</div><div class="ut-reward-art">'+UltimateTeamIconRenderer.svg()+'<b>'+esc(active.label.toUpperCase())+'</b></div><h3>'+esc(active.label)+' Rewards</h3><ul>'+active.packRewards.map(p=>'<li><span class="ut-reward-pack '+esc(p.type)+'">'+esc(p.type.toUpperCase())+'</span><b>'+p.count+' × '+esc(p.type)+' pack</b></li>').join('')+'<li><span class="ut-token-glyph">◈</span><b>'+active.tokenReward+' Squad Battle Tokens</b></li></ul><small>Rewards are added to your club when the rank threshold is reached.</small></aside></div>'+
      (allRewardsOpen?'<div class="ut-modal-backdrop" data-ut="closeall"><div class="ut-all-rewards" role="dialog" aria-modal="true"><button data-ut="closeall" class="ut-modal-close">×</button><small>FULL WEEKLY REWARD LADDER</small><h2>Ranks &amp; Rewards</h2><div>'+ranks.map(r=>'<article>'+rankCrest(r)+'<div><b>'+esc(r.label)+' · '+r.minPoints.toLocaleString()+' pts</b><span>'+r.packRewards.map(p=>p.count+' '+p.type+' pack').join(' · ')+' · ◈ '+r.tokenReward+' SB Tokens</span></div>'+(r.minPoints<=ut().points?'<i>UNLOCKED</i>':'')+'</article>').join('')+'</div></div></div>':'');
  }
  function battles(){return '<div class="ut-title"><div><small>WEEKLY COMPETITION</small><h2>Squad Battles</h2></div></div>'+(battlesTab==='rewards'?rewards():scouting())}
  function tokenStore(){
    return '<div class="ut-title"><div><small>SQUAD BATTLES REWARDS</small><h2>Token Store</h2></div><div class="ut-token-balance">◈ '+ut().squadBattleTokens+' <small>SQUAD BATTLE TOKENS</small></div></div><p>Token purchases are added to Packs inventory.</p><div class="ut-token-store-grid">'+Object.entries(UltimateTeam.tokenPacks).map(([id,p])=>'<section class="ut-token-offer '+esc(id)+'"><div class="ut-pack-art">'+UltimateTeamIconRenderer.svg()+'</div><small>SB TOKEN EXCLUSIVE</small><h3>'+esc(p.label)+'</h3><p>'+esc(p.detail)+'</p><div class="ut-token-cost">◈ '+p.tokens+' <small>tokens</small></div>'+oddsDetails(p.packType)+btn('Buy Pack','buy-token',id,'primary')+'</section>').join('')+'</div><div class="ut-token-hint">Earn tokens by reaching new Squad Battles ranks.</div>';
  }
  function revealPage(){
    let pick=pulls.find(p=>p.pickId);if(pick)return '<div class="ut-title"><h2>Choose one player</h2></div><div class="ut-cards">'+pick.choices.map(c=>card(c,btn('Select player','choose-pick',pick.pickId+'~'+c.key,'primary'))).join('')+'</div>';
    let all=reveal>=pulls.length;
    return '<div class="ut-title"><div><small>PACK OPENING</small><h2>'+(all?'Pack contents':'Player reveal')+'</h2></div></div>'+
      '<div class="ut-cards ut-reveals">'+pulls.map((p,i)=>i<reveal?'<div class="ut-flip '+CardArt.theme(p.card)+'">'+card(p.card,(p.duplicate?'<small>Duplicate stored</small>':'')+btn('3D preview','preview',p.card.key))+'</div>':
        '<div class="ut-card-back">'+UltimateTeamIconRenderer.svg()+'</div>').join('')+'</div><div class="ut-actions">'+
      (all?btn('Back to Store','nav',revealReturn,'primary'):btn('Reveal next','reveal','','primary')+btn('Reveal all','revealall'))+'</div>';
  }
  function results(){
    return '<section class="ut-panel ut-results"><small>SQUAD BATTLES · FULL TIME'+(report.unranked?' · UNRANKED / CAP REACHED':'')+'</small><h2>'+report.score.join(' : ')+'</h2><p>'+(report.unranked?'0 Rank Pts · Base result '+report.basePoints+' pts (cap reached)':'+'+report.points+' Battle Points')+' · +'+report.coins+' coins · +'+(report.sp||0)+' XP'+(report.tokensEarned?' · ◈ '+report.tokensEarned+' Squad Battle Tokens':'')+'</p>'+
      (report.rewards.length?'<p>Rank rewards · '+esc(report.rewards.join(', '))+'</p>':'')+rankBar()+btn('Continue','nav','battles','primary')+'</section>';
  }
  function render(focus=true){
    let root=$('ut-shell');root.hidden=false;
    let content=page==='hub'?hub():page==='squad'?squad():page==='management'?management():page==='club'?club():page==='store'||page==='tokens'?store():page==='packs'?packsPage():page==='objectives'?objectivesPage():page==='codes'?codePage():page==='pass'?seasonPass():page==='battles'?battles():page==='reveal'?revealPage():page==='results'?results():'';
    root.innerHTML='<div class="ut-wrap">'+nav()+(notice?'<div role="status" class="ut-notice">'+esc(notice)+'</div>':'')+content+'</div>';
    let codeForm=$('ut-code-form');if(codeForm)codeForm.addEventListener('submit',e=>{e.preventDefault();try{let r=UltimateTeam.redeemCode($('ut-code-input').value);notice=r.unlimitedCoins?'Unlimited Coins enabled':r.setCoins!==undefined?'Balance set to '+r.setCoins.toLocaleString()+' Coins':'Reward claimed'+(r.coins?' · '+r.coins+' Coins':'')+(r.sp?' · '+r.sp+' SP':'')+(r.pack?' · Pack added':'')}catch(err){notice=err.message}render(false)});
    if(focus&&!codeForm)root.focus({preventScroll:true});
    if(walkoutPending){
      let c=walkoutPending;walkoutPending=null;
      PackWalkout.open(root,c,card(c),()=>{});
    }
  }
  function navigate(p){page=p;notice='';offset=0;render()}
  function open(){UltimateTeam.init();navigate('hub')}
  function close(){ $('ut-shell').hidden=true }
  function restore(){render()}
  function finish(r){if(!r)return;report=r;navigate('results')}
  function click(cmd,value,target){
    try{
      if(cmd==='nav'){if(value==='club'){duplicateOnly=false;query='';tierFilter='all'}if(value==='battles'){battlesTab='scouting';selectedOpponent=''}navigate(value);return}
      if(cmd==='duplicates'){duplicateOnly=true;query='';tierFilter='all';navigate('club');return}
      if(cmd==='save-game'){notice=UltimateTeam.save()?'Game saved.':'Save unavailable in this browser.';render();return}
      if(cmd==='exit'){close();callbacks.exit?.();return}
      if(cmd==='account'){AccountUI.open();return}
      if(cmd==='manage'){navigate('management');return}
      if(cmd==='selectslot'){selectedSlot=+value;page='squad';render();return}
      if(cmd==='btab'){battlesTab=value;page='battles';allRewardsOpen=false;render();return}
      if(cmd==='opponent'){selectedOpponent=value;page='battles';battlesTab='scouting';render();return}
      if(cmd==='rank'){rewardSelected=value;UltimateTeam.previewRank(value);page='battles';battlesTab='rewards';allRewardsOpen=false;render();return}
      if(cmd==='allrewards'){allRewardsOpen=true;render();return}
      if(cmd==='closeall'){if(target.closest('.ut-all-rewards')&&!target.closest('.ut-modal-close'))return;allRewardsOpen=false;render();return}
      if(cmd==='slot'){selectedSlot=+value;duplicateOnly=false;query='';tierFilter='all';navigate('club');return}
      if(cmd==='compare'){compareKey=value;page='squad';notice='Comparison set against selected slot';render();return}
      if(cmd==='clearcompare'){compareKey='';page='squad'}
      if(cmd==='assign'){if(!UltimateTeam.assign(selectedSlot,value))throw Error('Could not assign player');navigate('squad');return}
      if(cmd==='preview'){let c=UltimateTeam.pool.get(value);if(c){previewReturn=page;close();callbacks.preview?.(c)}return}
      if(cmd==='pack'){revealReturn=page;pulls=UltimateTeam.openPack(value);reveal=0;navigate('reveal');return}
      if(cmd==='buy'){UltimateTeam.buyPack(value,'coins');notice='Added to Packs!';page='packs'}
      if(cmd==='buy-token'){let p=UltimateTeam.tokenPacks[value];if(!p)throw Error('Unknown token pack');UltimateTeam.buyPack(p.packType,'tokens');notice='Added to Packs!';page='packs'}
      if(cmd==='refresh-shop'){let cost=UltimateTeam.refreshShop();notice='Stock refreshed · '+cost.toLocaleString()+' Coins';page='store'}
      if(cmd==='equip-title'){if(UltimateTeam.equipCosmetic(value))notice='Club title equipped'}
      if(cmd==='toggle-feedback'){UltimateTeam.toggleFeedback();notice='Feedback preference saved'}
      if(cmd==='claim-objective'){let r=UltimateTeam.onObjectiveClaim(value);if(!r)throw Error('Objective is not ready or already claimed');notice='Claimed · +'+r.xp+' XP · +'+r.coins+' Coins';page='objectives';feedback('objective-claim')}
      if(cmd==='reroll-objective'){let r=UltimateTeam.objectiveReroll(value);notice='New daily objective · '+r.title;page='objectives'}
      if(cmd==='resume-pick'){let p=(ut().pendingPicks||[]).find(x=>x.id===value);if(!p)throw Error('Pick unavailable');pulls=[{pickId:p.id,choices:p.keys.map(k=>UltimateTeam.pool.get(k)),card:UltimateTeam.pool.get(p.keys[0])}];reveal=0;revealReturn='packs';navigate('reveal');return}
        if(cmd==='choose-pick'){let [id,key]=value.split('~'),c=UltimateTeam.choosePick(id,key);pulls=[{card:c}];reveal=1;walkoutPending=PackWalkout.qualifies(c)?c:null;navigate('reveal');return}
        if(cmd==='open-owned'){revealReturn='packs';pulls=UltimateTeam.openOwnedPack(value);reveal=0;feedback('pack-open');navigate('reveal');return}
      if(cmd==='tokenpack'){revealReturn='tokens';pulls=UltimateTeam.openTokenPack(value);reveal=0;navigate('reveal');return}
      if(cmd==='reveal'||cmd==='revealall'){
        let before=reveal;reveal=cmd==='reveal'?Math.min(pulls.length,reveal+1):pulls.length;
        feedback('pack-reveal');
        walkoutPending=pulls.slice(before,reveal).find(p=>PackWalkout.qualifies(p.card))?.card||null;
      }
      if(cmd==='refresh'){UltimateTeam.refresh();selectedOpponent='';notice='Opponent deck refreshed'}
      if(cmd==='claim-daily'){let reward=UltimateTeam.claimDaily();notice=reward?'Previous day rewards claimed · '+reward.coins+' coins · '+reward.tokens+' Squad Battle Tokens':'No previous day rewards to claim'}
      if(cmd==='claim-all-pass'){let n=UltimateTeam.claimAvailableSeason();notice=n?n+' rewards claimed and saved.':'No rewards available to claim.';page='pass';if(n)feedback('pass-claim')}
      if(cmd==='claimpass'||cmd==='claimpassclub'){if(!UltimateTeam.claimSeason(+value,cmd==='claimpassclub'))throw Error('Reach this Season Pass level before claiming');notice='Reward claimed and saved.';page='pass'}
      if(cmd==='premium-buy'){UltimateTeam.unlockPremium();notice='Premium Pass unlocked';page='pass';feedback('premium-unlock')}
      if(cmd==='battle'){let teams=UltimateTeam.prepareBattle(value,difficulty);close();callbacks.battle(teams,difficulty);return}
      if(cmd==='toggleview'){squadView=value;page='squad'}
      if(cmd==='build'){if(!UltimateTeam.buildSquad(builderPreset,builderCap))throw Error('Not enough eligible unique players to build this XI');selectedSlot=0;page='squad';notice='Squad built and saved'}
      if(cmd==='prev')offset=Math.max(0,offset-24);
      if(cmd==='next'&&offset+24<ut().inventory.length)offset+=24;
      if(cmd==='export'){
        let url=URL.createObjectURL(new Blob([JSON.stringify(ut(),null,2)],{type:'application/json'})),a=document.createElement('a');
        a.href=url;a.download='fc27-ultimate-team-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
      }
      if(cmd==='import'){$('ut-import').click();return}
    }catch(e){notice=e.message||'Unable to complete action'}
    render();
  }
  function init(cb){
    callbacks=cb;
    document.addEventListener?.('fc27:feedback',playFeedback);
    let initial=objectives.calendar(),lastCalendar=[initial.daily,initial.weekly,initial.season].join('|'),autosaveLeft=180;if(typeof setInterval==='function')setInterval(()=>{let changed=UltimateTeam.rolloverDaily(),clock=$('ut-reset-countdown'),cal=objectives.calendar(),key=[cal.daily,cal.weekly,cal.season].join('|');
      if(clock)clock.textContent=resetCountdown();
      document.querySelectorAll('[data-season-clock]').forEach(el=>el.textContent=timeLeft(cal.seasonEnd));
      if(key!==lastCalendar){lastCalendar=key;UltimateTeam.get();UltimateTeam.save();changed=true}
      if(changed&&!$('ut-shell').hidden)render();if(AccountStore.isSignedIn()){autosaveLeft--;if(autosaveLeft<=0){AccountStore.autosave();autosaveLeft=180}let badge=$('autosave-status');if(badge)badge.textContent='Autosaved · '+autosaveLeft+'s'}},1000);
    UltimateTeamIconRenderer.canvas().catch(()=>{});
    let root=$('ut-shell');
    root.addEventListener('click',e=>{let b=e.target.closest('[data-ut]');if(b)click(b.dataset.ut,b.dataset.value,e.target)});
    root.addEventListener('dragstart',e=>{let b=e.target.closest('[data-slot]');if(!b)return;dragSlot=+b.dataset.slot;e.dataTransfer?.setData('text/plain',String(dragSlot));if(e.dataTransfer)e.dataTransfer.effectAllowed='move'});
    root.addEventListener('dragover',e=>{if(e.target.closest('[data-slot]'))e.preventDefault()});
    root.addEventListener('drop',e=>{let b=e.target.closest('[data-slot]');if(!b)return;e.preventDefault();let from=dragSlot??+e.dataTransfer?.getData('text/plain'),to=+b.dataset.slot;if(Number.isInteger(from)&&from!==to){try{let id=ut().squad[from];if(id)UltimateTeam.assign(to,id);selectedSlot=to}catch(err){notice=err.message}}dragSlot=null;page='squad';render()});
    root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();if(page==='hub'){close();callbacks.exit?.()}else navigate('hub')}});
    root.addEventListener('input',e=>{if(e.target.id==='ut-search'){
      query=e.target.value;offset=0;let pos=e.target.selectionStart;render(false);let input=$('ut-search');input.focus();input.setSelectionRange(pos,pos);
    }});
    root.addEventListener('change',async e=>{
      if(e.target.id==='ut-tier'){tierFilter=e.target.value;offset=0;render()}
      if(e.target.id==='ut-difficulty'||e.target.id==='ut-difficulty-rail')difficulty=e.target.value;
      if(e.target.id==='ut-formation'){UltimateTeam.setFormation(e.target.value);if(page!=='management')page='squad';render()}
      if(e.target.id==='ut-manager'){UltimateTeam.setManager(e.target.value);if(page!=='management')page='squad';render()}
      if(e.target.id==='ut-builder-preset'){builderPreset=e.target.value}
      if(e.target.id==='ut-builder-cap'){builderCap=e.target.value}
      if(e.target.id==='ut-import'&&e.target.files?.[0]){
        try{UltimateTeam.restore(JSON.parse(await e.target.files[0].text()));notice='Save imported'}catch{notice='Invalid save file'}
        render();
      }
    });
  }
  function pollPad(dt){
    let root=$('ut-shell');if(root.hidden){padPrev=[];return false}if(PackWalkout.poll()){padPrev=GamepadInput.read()[0]?.buttons.map(b=>b.pressed)||[];return true}
    if(GamepadInput.editing(document.activeElement)){padPrev=[];return true}
    let p=GamepadInput.read()[0];if(!p){padPrev=[];return true}
    let now=p.buttons.map(b=>b.pressed),edge=i=>now[i]&&!padPrev[i];
    let dir=now[12]||now[14]||(p.axes[0]||0)<-.6||(p.axes[1]||0)<-.6?-1:now[13]||now[15]||(p.axes[0]||0)>.6||(p.axes[1]||0)>.6?1:0;
    padNav-=dt;
    let buttons=[...root.querySelectorAll('button:not([disabled]),select')];
    if(dir&&padNav<=0&&buttons.length){let i=buttons.indexOf(document.activeElement);buttons[(i+dir+buttons.length)%buttons.length].focus();padNav=.2}
    if(edge(0)){if(buttons.includes(document.activeElement))document.activeElement.click();else buttons[0]?.focus()}
    if(edge(1)){if(page==='hub'){close();callbacks.exit?.()}else navigate('hub')}
    padPrev=now;return true;
  }
  return {init,open,close,restore,finish,pollPad,get visible(){return !$('ut-shell').hidden}};
})();
