// Original vector symbols. Each key has its own action drawing.
globalThis.PlayStyleIconRenderer=(()=>{
  const art={
    finesse_shot:'M3 20Q4 4 20 4M14 3l6 1-2 6M17 15h4v5h-4z',
    chip_shot:'M3 19Q12 -1 21 16M17 13l4 3 1-5M3 21h18',
    power_shot:'M3 12h7m-5-7 7 5 2-7 2 7 5-2-3 5 3 5-6-2-4 5-1-6z',
    dead_ball:'M3 20Q9 7 17 7M15 3a5 5 0 1 1 0 10 5 5 0 1 1 0-10zM15 6v4m-2-2h4',
    precision_header:'M5 18l3-5 4-2 4 2 3 5M8 7l4-4 4 4M12 3v6',
    acrobatic:'M4 19Q7 5 20 5M8 10l5 4 5-5m-5 5-4 7M17 3l4 2-2 4',
    low_driven_shot:'M2 19h20M3 15h13m-4-4 6 4-6 3M3 12h6',
    gamechanger:'M12 2l2 7 7 3-7 2-2 8-3-8-7-2 7-3zM18 3l2 2m-2 15 3-3',
    incisive_pass:'M2 12h18m-6-6 6 6-6 6M6 5l3 3m-3 11 3-3',
    pinged_pass:'M2 9h12l-3 5h10m-5-5 5 5-5 5M2 16h5',
    long_ball_pass:'M2 19Q9 1 21 11m-5-1 5 1-1-5M3 21h5',
    tiki_taka:'M12 3l9 16H3zM10 7l2-4 3 4m3 7 3 5-5-1M8 18H3l3-4',
    whipped_pass:'M2 20Q19 19 18 4m-5 4 5-4 4 5M4 15l5-2',
    inventive:'M4 16Q4 3 13 7t6 11M9 19l4-4 4 5M17 3l1 3 4 1-4 2',
    technical:'M6 8Q12 0 19 8T17 19M7 14a4 4 0 1 0 8 0 4 4 0 1 0-8 0M3 17l4 3',
    rapid:'M2 6l5 6-5 6m6-12 5 6-5 6m6-12 6 6-6 6',
    first_touch:'M4 4l6 6 5-1 5 4-4 5H6M7 14q5 6 11 0M12 3v4',
    trickster:'M12 2l2 6 6-1-4 5 4 5-6-1-2 6-2-6-6 1 4-5-4-5 6 1z',
    press_proven:'M12 3l8 3v7q-2 5-8 8-6-3-8-8V6zM8 12q4-6 8 0-4 6-8 0',
    jockey:'M3 5v14m18-14v14M6 12h12m-9-4-4 4 4 4m6-8 4 4-4 4',
    block:'M5 4h14v16H5zM5 9h14M5 15h14M10 4v5m4 0v6m-4 0v5',
    intercept:'M3 19L19 3m-5 0h5v5M3 7l6 5m5 4 7 5',
    anticipate:'M3 12q9-10 18 0-9 10-18 0zM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 2v3',
    slide_tackle:'M2 19h20M4 14l8-3 5 4h4M3 9h7m-5-4h9',
    aerial_fortress:'M4 8l8-5 8 5v6q-2 4-8 7-6-3-8-7zM8 12l4-5 4 5',
    quick_step:'M2 14h7L7 8l8 5 7-3-6 9H5M2 8h3M11 4l3 4',
    relentless:'M5 8q3-6 8-4l6 4m0-4v4h-5M19 16q-3 6-8 4l-6-4m0 4v-4h5',
    long_throw:'M3 17Q10 2 21 6m-5-4 5 4-3 4M3 19h8',
    bruiser:'M3 15l6-8 4 2-3 4 7 2 4-3M15 3v4m5-2-3 4',
    enforcer:'M4 5h16v4H4zm2 6h12v4H6zm2 6h8v4H8z',
    far_throw:'M3 19l5-8 3 3 4-5M10 7Q15 1 21 5m-4-4 4 4-4 2',
    footwork:'M5 4l5 1 2 9 7 2 2 4H4l2-7zM3 8h3m9-4 4 4-4 4',
    cross_claimer:'M3 9Q12 0 21 9M6 19l3-7 3 3 3-3 3 7zM12 5v5',
    rush_out:'M3 19l9-9 4 2 5-8m-5 0h5v5M2 12l5-5',
    far_reach:'M2 12h20M6 7l-4 5 4 5m12-10 4 5-4 5M10 8h4v8h-4z',
    deflector:'M3 19l8-8 9 5m-5 0h5v-5M11 3v8m-3-5 3-3 3 3',
    one_v_one_close_down:'M3 20V5h18v15M7 17l5-8 5 8M12 5v4'
  };
  const screenshotIcons=new Set(['acrobatic','chip_shot','dead_ball','finesse_shot','gamechanger','low_driven_shot','power_shot','precision_header','incisive_pass','inventive','long_ball_pass','pinged_pass','tiki_taka','whipped_pass','first_touch','press_proven','rapid','technical','trickster','aerial_fortress','anticipate','block','intercept','jockey','slide_tackle','bruiser','enforcer','long_throw','quick_step','relentless','one_v_one_close_down','cross_claimer','deflector','far_reach','far_throw','footwork']);
  const cache=new Map();
  function svg(id){
    if(!art[id])return '';
    if(!cache.has(id))cache.set(id,'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+art[id]+'"/></svg>');
    return cache.get(id);
  }
  let sprite=null;
  function ensureSprite(){
    if(sprite)return true;
    if(typeof document==='undefined'||!document.createElementNS||!document.body)return false;
    const ns='http://www.w3.org/2000/svg';
    sprite=document.createElementNS(ns,'svg');sprite.setAttribute('aria-hidden','true');
    sprite.setAttribute('width','0');sprite.setAttribute('height','0');
    sprite.style.position='absolute';sprite.style.pointerEvents='none';
    let defs=document.createElementNS(ns,'defs');
    for(let [id,path] of Object.entries(art)){
      let symbol=document.createElementNS(ns,'symbol'),shape=document.createElementNS(ns,'path');
      symbol.setAttribute('id','fc27-icon-'+id);symbol.setAttribute('viewBox','0 0 24 24');
      shape.setAttribute('d',path);symbol.appendChild(shape);defs.appendChild(symbol);
    }
    sprite.appendChild(defs);document.body.appendChild(sprite);return true;
  }
  function badge(id,plus=false,label=id){
    let contents=screenshotIcons.has(id)?'<img class="style-icon-art" src="./assets/playstyles/'+id+(plus?'-plus':'')+'.png" alt="" draggable="false">':(ensureSprite()?'<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#fc27-icon-'+id+'"/></svg>':svg(id));
    return '<span class="style-badge '+(plus?'gold':'silver')+'" role="img" aria-label="'+label+(plus?' PlayStyle+':' PlayStyle')+'">'+contents+'</span>';
  }
  return {svg,badge,keys:[...new Set([...Object.keys(art),...screenshotIcons])],screenshotIcons:[...screenshotIcons]};
})();
