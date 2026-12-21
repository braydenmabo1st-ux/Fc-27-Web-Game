const PlayerHud=(()=>{
  const options={showPlayerCard:false};
  let last=null,lastBadge='';
  const $=id=>document.getElementById(id);
  function boot(fill,flip){
    return '<svg viewBox="0 0 24 16" aria-hidden="true" style="transform:scaleX('+flip+')"><path d="M2 3 L8 3 L11 8 L19 9 Q23 10 22 13 L2 13 Z" fill="'+(fill?'#48e59a':'none')+'"/><path d="M5 13v2 M12 13v2 M19 13v2" fill="none"/></svg>';
  }
  function render(p,charge,visible,time=0){
    $('player-hud').hidden=!visible;
    if(!visible||!p){last=null;lastBadge='';return}
    let r=p.roster;
    $('player-hud').dataset.playerId=p.playerId||'';
    if(last!==r){
      last=r;
      $('active-number').textContent=String(r.number);
      $('active-name').textContent=(r.shirtName||r.name.split(' ').at(-1)).toLocaleUpperCase();
      let skill=Math.max(1,Math.min(5,r.skillMoves||3)),weak=Math.max(1,Math.min(5,r.weakFoot||3));
      $('skill-stars').innerHTML='<span>★</span>'.repeat(skill)+'<span class="dim">★</span>'.repeat(5-skill);
      $('skill-stars').setAttribute?.('aria-label',skill+' of 5 skill moves');
      $('weak-boots').innerHTML=boot(r.preferredFoot==='Left'||weak>=3,1)+boot(r.preferredFoot!=='Left'||weak>=3,-1);
      $('weak-rating').textContent=weak+'/5';
      let style=r.playStylePlus||r.playStyles?.[0];
      $('playstyle-badge').hidden=!style;
    }
    let pulse=p.stylePulseUntil>time&&!!p.stylePulse,style=pulse?p.stylePulse:r.playStylePlus||r.playStyles?.[0];
    let plus=PlayStyles.isPlus(r,style),key=(style||'')+'/'+plus;
    $('playstyle-badge').classList.toggle('pulse',pulse&&plus);
    if(key!==lastBadge){lastBadge=key;$('playstyle-badge').innerHTML=style?PlayStyles.badge(style,plus):''}
    $('player-card-slot').hidden=!options.showPlayerCard;
    $('stamina-fill').style.width=Math.max(0,Math.min(100,p.stamina??100))+'%';
    $('charge-fill').style.width=Math.max(0,Math.min(1,charge||0))*100+'%';
  }
  return {options,render};
})();
