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
  const thunderArtNames=["Ronaldo","Mia Hamm","Garrincha","Lamine Yamal Nasraoui Ebana","George Best","Caroline Seger","Vitinha","Oliver Kahn","Carlos Alberto Torres","Homare Sawa","Roberto Baggio","Zlatan Ibrahimović","Harry Kane","Alessandro Nesta","Sócrates","Caroline Graham Hansen","Claudia Pina Medina","Roberto Rivellino","Emilio Butragueño Santos","Gabriel Magalhães","Frenkie de Jong","Vinícius Júnior","Bruno Fernandes","Mariona Caldentey","Gabriel Batistuta","Kenan Yıldız","Pavel Nedvěd","Giorgio Chiellini","Eric Cantona","Estêvão Willian Almeida","Virgil van Dijk","Laurent Blanc","Mohamed Salah","Philipp Lahm","Nico Schlotterbeck","Warren Zaïre-Emery","Dunga","Abdukodir Khusanov","Julián Alvarez","Álvaro Fernández Carreras","Selma Bacha","Enzo Fernández","Bum Kun Cha","Roger Ibañez da Silva","Elena Julve Pérez","Caroline Weir","Malik Tillman","Kessya Bussy","Jhon Durán","Julián Quiñones","Clara Mateo","Lena Oberdorf","Reece James","Rayan Cherki","Christian Pulisic","Micky van de Ven","Fiamma Benítez Ianuzzi","Curtis Jones","Kevin Schade","Janou Levels","Moussa Diaby","Alphonso Davies","João Félix Sequeira","Isco","Khéphren Thuram","Domenico Berardi","Leroy Sané","Adam Wharton","Alexis Claude-Maurice","Jordan Teze","Maximiliano Araújo","Nico Williams","David Alaba","Thomas Lemar","Kerolin Nicoli Israel Ferraz","Manuel Neuer","Gabriel Silva Vieira","Ronald Araújo","Jean-Mattéo Bahoya","Mario Götze","Jonathan Ikoné","Thierry Rendall Correia","Julien Duranville","Orbelín Pineda","Ruben Kluivert","Nestory Irankunda","Noa Lang","Georginio Rutter","Isaak Touré","Alberto Moleiro González","Asier Villalibre Molina"];
  function image(card){
    let name=card?.promo?.name;
    let index=thunderArtNames.findIndex(n=>n===name);
    return theme(card)==='thunderstruck'&&Number.isInteger(index)&&index>=0&&index<91
      ? './assets/cards/thunder-players/'+String(index).padStart(2,'0')+'.png?v=portraits10':null;
  }
  return {theme,classes,image};
})();
