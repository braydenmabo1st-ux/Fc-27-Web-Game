// Local Future Stars card data. Stat order is PAC, SHO, PAS, DRI, DEF, PHY.
globalThis.FUTURE_STARS_PLAYERS=`
90|Victoria López Serrano Felix|RW|90 86 87 91 53 66
90|Rayan Vítor Simplício Rocha|RM|91 87 84 90 45 80
89|Rio Ngumoha|LM|93 85 82 88 51 63
89|Marc Pubill Pagès|RB|83 64 77 76 89 87
89|Kobbie Mainoo|CDM|81 76 85 90 88 85
88|Myles Lewis-Skelly|CDM|80 70 84 86 85 88
88|Mika Godts|LW|88 84 83 89 52 75
88|Paris Brunner|ST|86 88 75 88 39 74
88|Franco Mastantuono|RW|86 85 87 88 65 77
87|Jacobo Ramón Naveros|CB|80 52 65 70 89 85
87|Gilberto Mora|CAM|86 82 87 89 55 62
87|Yoan Bonny|ST|90 85 82 87 42 84
87|Nathaniel Brown|LB|92 64 81 87 83 75
87|Gisele Thompson|RB|90 71 77 86 85 70
86|Tom Bischof|CM|77 84 89 89 79 80
86|Lewis Hall|LB|83 67 84 86 86 79
86|Lily Yohannes|CM|83 83 86 88 78 77
86|Alex Scott|CM|78 81 89 88 82 82
86|Kerim Alajbegović|LW|87 85 84 89 56 77
86|Nicolò Tresoldi|ST|89 85 72 84 31 87
85|Julian Hall|ST|89 83 70 84 44 86
85|Carlos Espí Escrihuela|ST|85 85 73 82 46 88
85|Jon Martín Vicente|CB|78 38 65 75 87 87
85|Laura Blindkilde Brown|CDM|83 72 82 85 86 65
85|Josh King|CAM|84 82 86 89 72 63
85|Robin Risser|GK|85 80 87 87 43 82
85|Xavi Espart Font|RB|86 64 82 84 82 74
85|Cora Zicai|LW|87 83 82 88 50 77
85|Pedro Fernández|CM|85 82 85 88 75 82
85|Johan Manzambi|CM|84 84 82 89 70 79
85|Peio Canales Urtasun|CAM|80 81 84 84 76 85
85|Jorrel Hato|CB|86 48 76 80 83 81
85|Finn Jeltsch|CB|82 48 70 75 86 83
85|Merveille Kanjinga|RW|92 87 73 84 35 84
85|Julio César Enciso|CAM|85 83 84 87 39 66
84|Wieke Kaptein|CM
84|Claire Hutton|CDM
84|Fernando López González|CAM
84|Will Lankshear|ST
84|Othmane Maamma|LW
84|Divine Mukasa|CM
84|Ilhan Fakili|LW
84|Francolino Djú|ST
84|Ousmane Diabate|CDM
84|Arda Okan Kurtulan|RW
84|Brajan Gruda|CAM
84|Flávio Ferreira Gonçalves|CAM
84|William Gomes C. Santos|RW
84|Milton Delgado|CDM
84|Mathias de Amorim|CM
84|Gilberto Dambi Batista|RB
84|Assane Diao|RM
84|Niko Tsakiris|CAM
84|Manu Duah|CB
84|Frankie Westfield|LB
84|Tate Johnson|LM
84|Pietra Tordin|LW
84|Kat Rader|LW
84|Mimi Van Zanten|RM
84|Riley Jackson|CB
`.trim().split('\n').map(line=>{
  let [rating,name,position,values]=line.split('|'),keys=['pac','sho','pas','dri','def','phy'];
  let stats=values?Object.fromEntries(values.split(' ').map((v,i)=>[keys[i],+v])):null;
  let playstyles=['CB','CDM','RB','LB'].includes(position)?['intercept']:['CM','CAM'].includes(position)?['incisive_pass']:['LW','RW','LM','RM'].includes(position)?['rapid']:['ST'].includes(position)?['finesse_shot']:[];
  let presets={GK:[-1,-3,0,0,2,1],CB:[-5,-15,-5,-3,5,4],LB:[3,-12,0,1,1,0],RB:[3,-12,0,1,1,0],CDM:[-3,-10,3,1,4,2],CM:[0,-5,4,3,0,-1],CAM:[2,1,3,4,-13,-2],ST:[2,4,-5,2,-18,3],LW:[5,0,-3,4,-17,-2],RW:[5,0,-3,4,-17,-2],LM:[4,-3,1,3,-8,-1],RM:[4,-3,1,3,-8,-1]};
  let supplied=!!stats;
  if(!stats){let offsets=presets[position]||presets.CM;stats=Object.fromEntries(keys.map((k,i)=>[k,Math.min(99,Math.max(1,+rating+offsets[i]))]))}
  return {name,position,overall:+rating,stats,statsSource:supplied?'provided':'gameplay preset',playstyles};
});
globalThis.futureStarsPlayers=globalThis.FUTURE_STARS_PLAYERS;
// Keep stable card indices for existing saves while applying tracker snapshots.
if(globalThis.FUTBIN_FUTURE_STARS){
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const tracker=new Map(globalThis.FUTBIN_FUTURE_STARS.map(p=>[normalize(p.name),p]));
  for(let p of globalThis.FUTURE_STARS_PLAYERS){
    let row=tracker.get(normalize(p.name));
    if(!row)continue;
    p.overall=row.overall;p.position=row.position;
    p.stats=Object.fromEntries(['pac','sho','pas','dri','def','phy'].map((k,i)=>[k,row.stats[i]]));
    p.statsSource='FUTBIN tracker snapshot';
  }
}
