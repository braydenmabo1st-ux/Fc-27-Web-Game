// Shared player card content and substitution rules.
const PlayerDetails=(()=>{
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function render(p,live=false,allowPreview=!live){
    if(!p)return '';
    let r=p.roster||p,h=r.heightCm||180,w=r.weightKg||75,ins=Math.round(h/2.54),feet=Math.floor(ins/12),inches=ins%12;
    let stats=r.pos==='GK'&&r.ratings.GK?Object.entries(r.ratings.GK):Object.entries(r.ratings).filter(([,v])=>typeof v==='number');
    let styles=PlayStyles.list(r);
    return '<div class="details-head"><div class="eyebrow">PLAYER DETAILS</div><button data-details-close>Close · Esc / B</button></div>'+
      '<h2>'+esc(r.number)+' · '+esc(r.name)+'</h2>'+
      (r.playStylePlus?'<div class="featured-style">'+PlayStyles.badge(r.playStylePlus,true)+'<b>'+esc(r.playStylePlus)+' +</b></div>':'')+
      '<p>'+esc(r.pos)+(r.altPositions?.length?' | '+esc(r.altPositions.join(', ')):'')+' · '+esc(r.overall)+' OVR</p>'+
      '<div class="bio-grid">'+[['Height',h+' cm / '+feet+"'"+inches+'"'],['Weight',w+' kg / '+Math.round(w*2.20462)+' lbs'],
        ['Foot',r.preferredFoot||'Right'],['Jersey','#'+r.number],...(r.age?[['Age',r.age]]:[]),...(r.nationality?[['Nationality',r.nationality]]:[]),
        ...(live?[['Stamina',Math.round(p.stamina??100)+'%']]:[])].map(([k,v])=>'<div><small>'+esc(k)+'</small><b'+(k==='Stamina'?' id="details-stamina"':'')+'>'+esc(v)+'</b></div>').join('')+'</div>'+
      '<div class="stat-chips">'+stats.map(([k,v])=>'<span><b>'+esc(v)+'</b> '+esc(k.toUpperCase())+'</span>').join('')+'</div>'+
      '<h3>Skill Moves · '+esc(r.skillMoves||3)+'/5 &nbsp; Weak Foot · '+esc(r.weakFoot||3)+'/5</h3>'+
      '<h3>PlayStyles</h3><div class="details-styles">'+styles.map(s=>'<div>'+PlayStyles.badge(s,PlayStyles.isPlus(r,s))+
        '<span><b>'+esc(s)+(PlayStyles.isPlus(r,s)?' +':'')+'</b><small>'+esc(PlayStyles.catalog[s].description)+'</small></span></div>').join('')+'</div>'+
      (allowPreview?editor(r):'')+
      (allowPreview?'<button data-open-showcase class="preview-button">View 3D likeness</button>':'');
  }
  function editor(r){
    return '<details class="style-editor"><summary>Edit PlayStyles</summary><small>Up to three enhanced styles</small>'+
      Object.values(FC27_PLAYSTYLES).map(d=>'<label>'+PlayStyles.badge(d.id,PlayStyles.isPlus(r,d.id))+esc(d.name)+
        '<select data-style-edit="'+d.id+'"><option value="off">Off</option><option value="base">Base</option><option value="plus">+</option></select></label>').join('')+'</details>';
  }
  function bindEditor(container,r){
    for(let select of container.querySelectorAll('[data-style-edit]')){
      let id=select.dataset.styleEdit;select.value=PlayStyles.isPlus(r,id)?'plus':PlayStyles.list(r).some(s=>PlayStyles.resolve(s)===id)?'base':'off';
      select.onchange=()=>{
        let all=[...container.querySelectorAll('[data-style-edit]')];
        if(all.filter(x=>x.value==='plus').length>3){select.value='base';return}
        PlayStyles.setStyles(r,all.filter(x=>x.value==='base').map(x=>x.dataset.styleEdit),all.filter(x=>x.value==='plus').map(x=>x.dataset.styleEdit));
      };
    }
  }
  return {render,esc,bindEditor};
})();
const MatchSubstitutions=(()=>{
  const limit=5;
  function available(snapshot,used,index){return index>=0&&index<snapshot.bench.length&&!used.has(snapshot.bench[index].playerId)}
  function swap(snapshot,used,count,slot,index,entity){
    if(count>=limit||slot<0||slot>=11||!available(snapshot,used,index)||!entity||entity.sentOff)return null;
    let incoming=snapshot.bench[index],outgoing=snapshot.xi[slot];
    if((entity.slot===0)!==(incoming.position==='GK'))return null;
    let xi=[...snapshot.xi],bench=[...snapshot.bench];
    xi[slot]=Object.freeze({...incoming,slot});bench[index]=Object.freeze({...outgoing,slot:11+index});
    used.add(outgoing.playerId);used.add(incoming.playerId);
    return Object.freeze({...snapshot,xi:Object.freeze(xi),bench:Object.freeze(bench)});
  }
  return {limit,available,swap};
})();
