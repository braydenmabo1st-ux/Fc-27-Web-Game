/* Pack walkouts. The overlay owns its timers and input until dismissed. */
globalThis.PackWalkout=(()=>{
  let active=null;
  const qualifies=c=>!!c&&Number(c.overall)>=((globalThis.CardArt?.theme(c)==='future-stars'||c.isPromo||c.promo)?85:87);
  const countries={England:'GB',Spain:'ES',Germany:'DE',France:'FR',Portugal:'PT',Brazil:'BR',Argentina:'AR',Netherlands:'NL',Belgium:'BE',Italy:'IT',Norway:'NO',Sweden:'SE',Denmark:'DK',Croatia:'HR',Morocco:'MA',Senegal:'SN',Japan:'JP',USA:'US','United States':'US',Mexico:'MX',Uruguay:'UY',Colombia:'CO',Nigeria:'NG',Ghana:'GH',Canada:'CA',Ireland:'IE',Scotland:'GB',Wales:'GB',Switzerland:'CH',Austria:'AT',Poland:'PL',Turkey:'TR',Algeria:'DZ',Egypt:'EG',Serbia:'RS',Ukraine:'UA',Korea:'KR','South Korea':'KR'};
  function flag(name){let code=countries[name]||(/^[A-Z]{2}$/.test(name)?name:null);if(!code){let names=new Intl.DisplayNames(['en'],{type:'region',fallback:'none'});for(let a=65;a<=90&&!code;a++)for(let b=65;b<=90;b++){let k=String.fromCharCode(a,b);if(names.of(k)?.toLowerCase()===name.toLowerCase()){code=k;break}}}return code?String.fromCodePoint(...[...code].map(c=>127397+c.charCodeAt(0))):'◎'}
  let nationsById=null,nationsByName=null,clubsById=null;
  const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  function identity(c){
    if(!nationsById){
      nationsById=new Map();nationsByName=new Map();clubsById=new Map();
      for(let team of ROSTERS)for(let p of team.players){
        let id=p.eaId||p.id;
        if(team.league==='International'&&!team.utVirtual){
          if(id)nationsById.set(String(id),team.name);
          nationsByName.set(norm(p.name),team.name);
        }else if(id&&!team.utVirtual&&!clubsById.has(String(id)))clubsById.set(String(id),team.league);
      }
    }
    let p=c.player||{},id=String(p.eaId||p.id||''),valid=v=>v&&!['international','unknown','national','n/a','future stars','future_stars','promo'].includes(norm(v));
    let data=globalThis.FC27_PLAYER_NATIONS||{},nameKey=norm(p.name).replace(/[^a-z0-9]/g,'');
    let nation=[data.byId?.[p.eaId],data.byName?.[nameKey],p.nation,p.country,p.nationality,c.nation,nationsById.get(id),nationsByName.get(norm(p.name)),globalThis.PLAYER_NATIONS_FALLBACK?.byId?.[p.eaId],globalThis.PLAYER_NATIONS_FALLBACK?.byName?.[nameKey]].find(valid)||'International';
    let league=[p.league,globalThis.UltimateTeam?.leagueLabels?.[c.league],c.league].find(v=>valid(v))||clubsById.get(id)||'Pro League';
    return {nation,league};
  }
  function open(root,c,cardMarkup,done){
    if(active)active.close();
    let overlay=document.createElement('div'),timers=[],stage=0,previousPad=true;
    overlay.className='pack-walkout '+(CardArt.theme(c)==='thunderstruck'?'pack-walkout--storm':CardArt.theme(c)==='future-stars'?'pack-walkout--stars':'pack-walkout--metal');
    if(CardArt.theme(c)==='thunderstruck' && c.promo?.isIcon) overlay.classList.add('pack-walkout--storm-icon');
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Pack walkout');
    overlay.innerHTML='<div class="pw-lights"></div><div class="pw-floor"></div><div class="pw-content" aria-live="polite"></div><div class="pw-actions"><button type="button" class="pw-skip">Skip</button></div>';
    let content=overlay.querySelector('.pw-content'),button=overlay.querySelector('button');
    let {nation,league}=identity(c),pos=c.position||c.player?.position||c.player?.pos||'POS';
    function banner(label,symbol,value){
      content.replaceChildren();let box=document.createElement('div');box.className='pw-banner';
      let small=document.createElement('small'),icon=document.createElement('b'),title=document.createElement('strong');
      small.textContent=label;icon.textContent=symbol;title.textContent=String(value).toUpperCase();box.append(small,icon,title);content.append(box);
    }
    function show(n){
      stage=n;overlay.dataset.stage=String(n);
      if(n===0)banner('COUNTRY',flag(String(nation)),nation);
      if(n===1)banner('LEAGUE','◇',league);
      if(n===2)banner('POSITION','',pos||'POS');
      if(n===3){let r=c.player?.ratings||{},stats=['PAC','SHO','PAS','DRI','DEF','PHY'].map((k,i)=>{let v=Array.isArray(r)?r[i]:r[k]??r[k.toLowerCase()];return '<span><b>'+k+'</b> '+(Number.isFinite(v)?v:'—')+'</span>'}).join('');content.innerHTML='<div class="pw-card">'+cardMarkup+'<div class="pw-stats">'+stats+'</div></div>';button.textContent='Continue';button.focus({preventScroll:true})}
    }
    function skip(){if(stage<3){timers.forEach(clearTimeout);show(3)}else close()}
    function key(e){if(e.code==='Tab')return;e.stopImmediatePropagation();if(['Space','Enter','Escape'].includes(e.code)){e.preventDefault();if(!e.repeat)skip()}}
    function close(){timers.forEach(clearTimeout);document.removeEventListener('keydown',key,true);overlay.remove();active=null;done?.()}
    function pad(){let p=GamepadInput.read()[0],pressed=!!p?.buttons[0]?.pressed;if(pressed&&!previousPad)skip();previousPad=pressed}
    button.addEventListener('click',skip);root.append(overlay);document.addEventListener('keydown',key,true);
    active={close,pad};show(0);button.focus({preventScroll:true});
    timers.push(setTimeout(()=>show(1),1400),setTimeout(()=>show(2),2800),setTimeout(()=>show(3),4200));
  }
  return {qualifies,identity,open,poll(){if(!active)return false;active.pad();return true}};
})();
