globalThis.CardArt=(()=>{
  function theme(card){
    if(!card)return 'empty';
    let labels=[card.rarity,card.promo,card.cardType,card.isPromo,card.tier].filter(Boolean);
    if(labels.some(v=>/thunderstruck/i.test(typeof v==='object'?(v.set||v.name||v.type||''):String(v))))return 'thunderstruck';
    if(labels.some(v=>v===true||/future[ _-]?stars|promo/i.test(typeof v==='object'?(v.set||v.name||v.type||'promo'):String(v))))return 'future-stars';
    return ['gold','silver','bronze'].find(t=>labels.some(v=>String(v).toLowerCase()===t))||'gold';
  }
  function classes(card){
    let t=theme(card);
    return 'card--'+t+(t==='thunderstruck'&&card?.promo?.isIcon?' card--thunderstruck-icon':'');
  }
  function image(card){
    let index=card?.promo?.index;
    return theme(card)==='thunderstruck'&&Number.isInteger(index)&&index>=0&&index<91
      ? './assets/cards/thunder-players/'+String(index).padStart(2,'0')+'.png?v=styles8':null;
  }
  return {theme,classes,image};
})();
