const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');

class Node {
  constructor(){this.dataset={};this.children=[];this.listeners={};this.attributes={};this.nodes=new Map();this.classList={add(){},remove(){}};this.style={};this.textContent='';this.innerHTML=''}
  append(node){node.parent=this;this.children.push(node)}
  setAttribute(k,v){this.attributes[k]=v}
  addEventListener(k,fn){this.listeners[k]=fn}
  removeEventListener(k){delete this.listeners[k]}
  querySelector(k){if(!this.nodes.has(k))this.nodes.set(k,new Node());return this.nodes.get(k)}
  focus(){}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
}

let callbacks=[],team={id:'QA',name:'QA Club',fullName:'QA Club',league:'Premier League',players:[]};
let player={id:'qa-player',name:'QA Reveal Striker',pos:'ST',overall:88,nation:'England',ratings:{PAC:88,SHO:88,PAS:88,DRI:88,DEF:40,PHY:80}};
let shared={id:'shared-player',name:'Shared Player',pos:'CM',overall:84,nation:'England'},nationalTeam={id:'ENG',name:'England',league:'International',players:[{...shared}]};team.players.push(player,shared);
let document={createElement:()=>new Node(),addEventListener(){},removeEventListener(){}};
let context=vm.createContext({console,document,ROSTERS:[team,nationalTeam],GamepadInput:{read:()=>[]},PlayStyles:{plusList:()=>[]},CardArt:{theme:c=>c?.rarity==='thunderstruck'?'thunderstruck':c?.rarity==='future-stars'?'future-stars':'gold'},UltimateTeam:{get:()=>({objectives:{feedback:false}})},performance:{now:()=>0},requestAnimationFrame:fn=>{callbacks.push(fn);return callbacks.length},cancelAnimationFrame(){}});
vm.runInContext(fs.readFileSync(__dirname+'/../pack-walkout.js','utf8'),context);
const api=context.PackWalkout,allowed=new Set(['GK','CB','LB','RB','LWB','RWB','CDM','CM','CAM','LM','RM','LW','RW','CF','ST']);

let icon=api.resolveWalkoutData({rarity:'thunderstruck',overall:92,position:'USA',league:'Future Stars',player:{id:'icon-qa',name:'Thunderstruck Icon QA',pos:'USA',nation:'BRA',club:'Brazil'},promo:{set:'Thunderstruck',name:'Thunderstruck Icon QA',isIcon:true}});
assert.equal(icon.isIcon,true);assert.equal(icon.isThunderstruckIcon,true);assert.equal(icon.nation,'Brazil');assert.equal(icon.club,'THUNDERSTRUCK ICON');assert.equal(icon.league,'ICON ERA');assert(allowed.has(icon.position));assert.notEqual(icon.position,'USA');assert.notEqual(icon.nation,'Unknown Nation');
assert.equal(api.sanitizeWalkoutMetadata,api.resolveWalkoutData,'legacy resolver name aliases the canonical resolver');
let iconOverrides=api.resolveWalkoutData({rarity:'thunderstruck',position:'ENG',league:'UL',club:'England',player:{id:'icon-override',name:'Icon Override QA',pos:'CAM',nation:'France'},promo:{set:'Thunderstruck Icons',isIcon:true,league:'ICON ERA',club:'Icon XI'}});
assert.equal(iconOverrides.isIcon,true);assert.equal(iconOverrides.isThunderstruckIcon,true);assert.equal(iconOverrides.position,'CAM');assert.equal(iconOverrides.league,'ICON ERA');assert.equal(iconOverrides.club,'Icon XI');
let nationClub=api.resolveWalkoutData({position:'BRA',club:'Spain',nation:'Brazil',player:{name:'Nation Club QA',pos:'CB'}});
assert.notEqual(nationClub.position,'BRA');assert.notEqual(nationClub.club,'Spain');assert.notEqual(nationClub.club,'Brazil');
let sharedIdentity=api.sanitizeWalkoutMetadata({teamId:'QA',overall:84,position:'CM',player:shared});assert.equal(sharedIdentity.team.id,'QA');assert.equal(sharedIdentity.league,'Premier League');
let indexedIdentity=api.sanitizeWalkoutMetadata({teamIndex:0,overall:84,position:'CM',player:shared});assert.equal(indexedIdentity.team.id,'QA');assert.equal(indexedIdentity.league,'Premier League');

let root=new Node(),finished=0,card={rarity:'gold',overall:88,position:'ST',player,teamIndex:0};
api.open(root,card,'<article data-face="QA_REVEAL_FACE">QA_REVEAL_CARD</article>',()=>finished++);
let overlay=root.children[0];assert(overlay);assert.equal(overlay.dataset.stage,'0');assert.equal(overlay.dataset.camera,'push-in');
let video=overlay.querySelector('.pw-reference-video');assert.equal(video.src,undefined,'reference video must stay unloaded before the personalized reveal');
assert(overlay.innerHTML.includes('pw-room-wall-left'));assert(overlay.innerHTML.includes('pw-room-ceiling'));assert(overlay.innerHTML.includes('pw-room-ribs'));assert(overlay.innerHTML.includes('pw-room-floor'));
assert(overlay.innerHTML.includes('pw-pennant-position'));assert(overlay.innerHTML.includes('pw-pennant-nation'));assert(overlay.innerHTML.includes('pw-pennant-league'));assert(overlay.innerHTML.includes('pw-pennant-crest'));assert(overlay.innerHTML.includes('PRESS ENTER / A TO SKIP'));
assert(!overlay.innerHTML.includes('QA Reveal Striker'));assert(!overlay.innerHTML.includes('QA_REVEAL_FACE'));assert(!overlay.innerHTML.includes('QA_REVEAL_CARD'));assert(!overlay.innerHTML.includes('PLAYER IDENTITY'));assert(!overlay.innerHTML.includes('WALKING OUT'));assert.equal(overlay.querySelector('.pw-monolith').innerHTML,'');
callbacks.shift()(2200);assert.equal(overlay.dataset.stage,'1');assert.equal(overlay.dataset.camera,'whip-cut-1');assert.equal(overlay.querySelector('.pw-position-value').textContent,'ST');
callbacks.shift()(3600);assert.equal(overlay.dataset.stage,'2');assert.equal(overlay.querySelector('.pw-nation-iso').textContent,'GB');
callbacks.shift()(4500);assert.equal(overlay.dataset.stage,'3');assert.equal(overlay.querySelector('.pw-league-name').textContent,'PREMIER LEAGUE');
callbacks.shift()(6000);assert.equal(overlay.dataset.stage,'4');assert.equal(overlay.querySelector('.pw-crest-kind').textContent,'CLUB CREST');assert.equal(overlay.querySelector('.pw-crest-name').textContent,'QA CLUB');
callbacks.shift()(8300);
assert.equal(overlay.dataset.stage,'5');assert.equal(overlay.dataset.camera,'push-in');assert(!overlay.innerHTML.includes('QA Reveal Striker'));assert(!overlay.innerHTML.includes('QA_REVEAL_FACE'));assert(!overlay.innerHTML.includes('QA_REVEAL_CARD'));assert.equal(overlay.querySelector('.pw-monolith').innerHTML,'');
callbacks.shift()(12600);
assert.equal(overlay.dataset.stage,'6');assert.equal(overlay.dataset.camera,'final-frame');assert(overlay.querySelector('.pw-assembly-portrait').innerHTML.includes('QA_REVEAL_FACE'));assert(overlay.querySelector('.pw-stage-cue').innerHTML.includes('QA REVEAL STRIKER'));
assert(overlay.querySelector('.pw-monolith').innerHTML.includes('PLAYER IDENTITY'));
assert.equal(video.src,'./assets/fc27-walkout.mp4','reference clip starts at the personalized stage reveal');assert.equal(video.style.opacity,'1');
overlay.querySelector('.pw-skip').listeners.click({stopPropagation(){}});assert.equal(finished,1);assert.equal(root.children.length,0);
console.log('PASS walkout metadata, seven-beat timing, spoiler gate, and skip cleanup');
