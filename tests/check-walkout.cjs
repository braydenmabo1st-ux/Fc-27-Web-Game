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

let callbacks=[],walkoutCalls=[],audioTones=[],audioGains=[],fakeAudioNow=0,feedback=true,team={id:'QA',name:'QA Club',fullName:'QA Club',league:'Premier League',color:'#112233',trim:'#f4c542',short:'#202020',players:[]};
let player={id:'qa-player',name:'QA Reveal Striker',pos:'ST',overall:88,nation:'England',ratings:{PAC:88,SHO:88,PAS:88,DRI:88,DEF:40,PHY:80}};
let shared={id:'shared-player',name:'Shared Player',pos:'CM',overall:84,nation:'England'},nationalTeam={id:'ENG',name:'England',league:'International',players:[{...shared}]};team.players.push(player,shared);
let document={createElement:()=>new Node(),addEventListener(){},removeEventListener(){}};
class FakeAudioContext{
  constructor(){this.state='running';this.sampleRate=100;this.destination={}}
  get currentTime(){return fakeAudioNow}
  createGain(){return {gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(v){audioGains.push(v)}},connect(){}}}
  createOscillator(){return {type:'sine',frequency:{value:0,setValueAtTime(v){audioTones.push(v)},exponentialRampToValueAtTime(){}},connect(){},start(){},stop(){}}}
  createBuffer(_,length){return {getChannelData:()=>new Float32Array(length)}}
  createBufferSource(){return {connect(){},start(){},stop(){}}}
  createBiquadFilter(){return {frequency:{value:0},Q:{value:0},connect(){}}}
  close(){this.state='closed';return Promise.resolve()}
  resume(){return Promise.resolve()}
}
let context=vm.createContext({console,document,ROSTERS:[team,nationalTeam],GamepadInput:{read:()=>[]},PlayStyles:{plusList:()=>[]},CardArt:{theme:c=>c?.rarity==='thunderstruck'?'thunderstruck':c?.rarity==='future-stars'?'future-stars':'gold'},UltimateTeam:{get:()=>({objectives:{feedback}}),toggleFeedback(){feedback=!feedback}},AudioContext:FakeAudioContext,ModelBridge:{status:'ready',createWalkoutStage(canvas,card,kit){walkoutCalls.push({card,kit});return {update(){},dispose(){}}}},performance:{now:()=>0},requestAnimationFrame:fn=>{callbacks.push(now=>{fakeAudioNow=now/1000;fn(now)});return callbacks.length},cancelAnimationFrame(){}});
vm.runInContext(fs.readFileSync(__dirname+'/../pack-walkout.js','utf8'),context);
const api=context.PackWalkout,allowed=new Set(['GK','CB','LB','RB','LWB','RWB','CDM','CM','CAM','LM','RM','LW','RW','CF','ST']);
const assertNoLeakedCodes=overlay=>{
  let labels=['.pw-position-value','.pw-nation-value','.pw-league-value','.pw-league-name','.pw-mini-strip','.pw-crest-name']
    .map(selector=>{let node=overlay.querySelector(selector);return node.textContent+' '+node.innerHTML}).join(' ');
  assert(!/\b(?:GB|FS|UL)\b/i.test(labels),'walkout labels must not expose internal nation, promo, or league codes');
};
let walkoutCss=fs.readFileSync(__dirname+'/../ut.css','utf8');
assert(walkoutCss.includes('.pw-pennant{position:absolute;top:4.7%;width:85%;height:91%;transform-origin:50% 0;transform-style:preserve-3d;clip-path:polygon(0 0,100% 0,100% 84%,50% 100%,0 84%)'),'pennants must hang vertically from a 3D hinge');
assert(walkoutCss.includes('.pack-walkout[data-stage="1"] .pw-pennant{animation:pw-pennant-sway'),'position beat must sway from its hinge');
assert(walkoutCss.includes('filter:drop-shadow(0 0 23px color-mix(in srgb,var(--glow) 68%,transparent))'),'pennants must retain their rim lighting');
assert(walkoutCss.includes('.pw-pennant-rig{min-height:min(370px,69vh)}'),'pennant height must adapt to short viewports');
assert(walkoutCss.includes('.pw-actions{max-width:min(390px,calc(100vw - 36px - env(safe-area-inset-left) - env(safe-area-inset-right)));flex-wrap:wrap;justify-content:flex-end}'),'skip controls must wrap inside the bottom-right safe area');
assert(walkoutCss.includes('@media(max-width:760px){.pw-actions{right:max(10px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom))}}'),'mobile skip controls must respect device safe areas');
assert(walkoutCss.includes('.pw-assembly-shield[data-rarity="gold"]'),'gold cards need their gold shield treatment');
assert(walkoutCss.includes('.pw-assembly-shield[data-rarity="future-stars"]'),'Future Stars cards need their promo shield treatment');
assert(walkoutCss.includes('.pw-assembly-shield[data-rarity="thunderstruck"]'),'Thunderstruck cards need their storm shield treatment');
assert(walkoutCss.includes('.pack-walkout--storm-icon .pw-assembly-shield'),'Icons need their distinct ivory shield treatment');
assert(walkoutCss.includes('.pw-assembly-shield{isolation:isolate;overflow:visible;'),'the rarity shield must allow its contents to overflow');
assert(walkoutCss.includes('.pw-assembly-stats .pw-stats{grid-template-columns:repeat(3,minmax(0,1fr));overflow:visible}'),'the shield face must show six unclipped stats');
assert(walkoutCss.includes('.pw-assembly-rating .ps-badge,.pw-assembly-rating .style-badge,.pw-assembly-rating .pw-plus-fallback,.pw-assembly-rating img{position:relative;z-index:5;max-width:38px;max-height:38px;overflow:visible}'),'PlayStyle+ badges must not be clipped');
assert(walkoutCss.includes('animation:pw-board-pass 1.3s cubic-bezier(.2,.75,.18,1) both'),'RARE boards must animate through the stride cut');
assert(walkoutCss.includes('.pw-stride-contact{position:relative;'),'the stride cut must use a grounded contact shadow');
assert(!walkoutCss.includes('.pw-stride-shadow:before'),'the stride cut must not extrude a black shadow creature');
assert(walkoutCss.includes('.pw-final-card{left:clamp(20px,12vw,190px);top:50%;transform:translateY(-50%)'),'final card must settle left of center');
assert(walkoutCss.includes('.pw-player-canvas{right:0;bottom:0;width:54vw;height:100%;z-index:4}'),'the player canvas must own a clear right-side stage');
assert(walkoutCss.includes('.pack-walkout[data-stage="7"] .pw-final-card{left:clamp(16px,9vw,160px);top:50%;width:min(31vw,390px);transform:translateY(-50%)}'),'the final broadcast card must anchor left of center');
assert(walkoutCss.includes('.pack-walkout[data-stage="7"] .pw-player-canvas{left:auto;right:0;bottom:0;width:52vw;height:100%;z-index:4}'),'the final player must have a separate right-side stage');
assert(walkoutCss.includes('.pack-walkout[data-stage="7"] .pw-final-card .ut-card-screenshot{width:100%;height:auto;max-height:68vh;object-fit:contain;overflow:visible}'),'the final card art and badges must retain their full bounds');
assert(walkoutCss.includes('.pack-walkout[data-stage="7"] .pw-player-canvas{right:0;width:58vw;height:84vh}'),'mobile player stage must keep a clear split from the card');
assert(walkoutCss.includes('.pack-walkout[data-stage="7"] .pw-final-card{left:3vw;top:50%;width:36vw}'),'mobile card lane must end before the player lane begins');

let icon=api.resolveWalkoutData({rarity:'thunderstruck',overall:92,position:'USA',league:'Future Stars',player:{id:'icon-qa',name:'Thunderstruck Icon QA',pos:'USA',nation:'BRA',club:'Brazil'},promo:{set:'Thunderstruck',name:'Thunderstruck Icon QA',isIcon:true}});
assert.equal(icon.isIcon,true);assert.equal(icon.isThunderstruckIcon,true);assert.equal(icon.nation,'Brazil');assert.equal(icon.club,'THUNDERSTRUCK ICON');assert.equal(icon.league,'ICON ERA');assert(allowed.has(icon.position));assert.notEqual(icon.position,'USA');assert.notEqual(icon.nation,'Unknown Nation');
assert.equal(api.sanitizeWalkoutMetadata,api.resolveWalkoutData,'legacy resolver name aliases the canonical resolver');
let iconOverrides=api.resolveWalkoutData({rarity:'thunderstruck',position:'ENG',league:'UL',club:'England',player:{id:'icon-override',name:'Icon Override QA',pos:'CAM',nation:'France'},promo:{set:'Thunderstruck Icons',isIcon:true,league:'ICON ERA',club:'Icon XI'}});
assert.equal(iconOverrides.isIcon,true);assert.equal(iconOverrides.isThunderstruckIcon,true);assert.equal(iconOverrides.position,'CAM');assert.equal(iconOverrides.league,'ICON ERA');assert.equal(iconOverrides.club,'Icon XI');
let nationClub=api.resolveWalkoutData({position:'BRA',club:'Spain',nation:'Brazil',player:{name:'Nation Club QA',pos:'CB'}});
assert.notEqual(nationClub.position,'BRA');assert.notEqual(nationClub.club,'Spain');assert.notEqual(nationClub.club,'Brazil');
let sharedIdentity=api.sanitizeWalkoutMetadata({teamId:'QA',overall:84,position:'CM',player:shared});assert.equal(sharedIdentity.team.id,'QA');assert.equal(sharedIdentity.league,'Premier League');
let indexedIdentity=api.sanitizeWalkoutMetadata({teamIndex:0,overall:84,position:'CM',player:shared});assert.equal(indexedIdentity.team.id,'QA');assert.equal(indexedIdentity.league,'Premier League');
let resolvedRoster=api.resolveWalkoutData({teamId:'QA',position:'ST',player:{id:'qa-player',name:'Stale player name',pos:'ST'}});
assert.equal(resolvedRoster.player,player,'walkout rigs must use the matched roster record rather than a stale card copy');
assert.equal(resolvedRoster.team,team,'the matched roster team must be available for kit binding');

let root=new Node(),finished=0,card={rarity:'gold',overall:88,position:'ST',player,teamIndex:0};
api.open(root,card,'<article data-face="QA_REVEAL_FACE">QA_REVEAL_CARD</article>',()=>finished++);
let overlay=root.children[0];assert(overlay);assert.equal(overlay.dataset.stage,'0');assert.equal(overlay.dataset.camera,'push-in');
let video=overlay.querySelector('.pw-reference-video');assert.equal(video.src,undefined,'reference video must stay unloaded before the personalized reveal');
assert(overlay.innerHTML.includes('pw-room-wall-left'));assert(overlay.innerHTML.includes('pw-room-ceiling'));assert(overlay.innerHTML.includes('pw-room-ribs'));assert(overlay.innerHTML.includes('pw-room-floor'));
assert(overlay.innerHTML.includes('pw-pennant-position'));assert(overlay.innerHTML.includes('pw-pennant-nation'));assert(overlay.innerHTML.includes('pw-pennant-league'));assert(overlay.innerHTML.includes('pw-pennant-crest'));assert(overlay.innerHTML.includes('PRESS ENTER / A TO SKIP'));
assert(overlay.innerHTML.includes('data-rarity="gold"'));assert(overlay.innerHTML.includes('pw-rare-boards'));assert(overlay.innerHTML.includes('>RARE</span>'));assert(!overlay.innerHTML.includes('pw-monolith'));assert(!overlay.innerHTML.includes('pw-video-player-cover'));
assert(!overlay.innerHTML.includes('QA Reveal Striker'));assert(!overlay.innerHTML.includes('QA_REVEAL_FACE'));assert(!overlay.innerHTML.includes('QA_REVEAL_CARD'));assert(!overlay.innerHTML.includes('PLAYER IDENTITY'));assert(!overlay.innerHTML.includes('WALKING OUT'));
let soundButton=overlay.querySelector('.pw-sound'),initialToneCount=audioTones.length;
assert.equal(soundButton.attributes['aria-pressed'],'true');
soundButton.listeners.click({stopPropagation(){}});
assert.equal(feedback,false);assert.equal(soundButton.attributes['aria-pressed'],'false');assert.equal(audioTones.length,initialToneCount,'muting must suppress immediate stingers');
callbacks.shift()(1999);assert.equal(overlay.dataset.stage,'0');assert.equal(overlay.querySelector('.pw-position-value').textContent,'');
callbacks.shift()(2000);assert.equal(overlay.dataset.stage,'1');assert.equal(overlay.dataset.camera,'whip-cut-1');assert.equal(overlay.querySelector('.pw-position-value').textContent,'ST');assert.equal(audioTones.length,initialToneCount,'muted pennant stingers must stay silent');
soundButton.listeners.click({stopPropagation(){}});
assert.equal(feedback,true);assert.equal(soundButton.attributes['aria-pressed'],'true');assert(audioGains.includes(0));assert(audioGains.includes(.62));
callbacks.shift()(3199);assert.equal(overlay.dataset.stage,'1');
callbacks.shift()(3200);assert.equal(overlay.dataset.stage,'2');assert.equal(overlay.querySelector('.pw-nation-value').textContent,'ENGLAND');
assert(!overlay.innerHTML.includes('pw-nation-iso'));assertNoLeakedCodes(overlay);
callbacks.shift()(4299);assert.equal(overlay.dataset.stage,'2');
callbacks.shift()(4300);assert.equal(overlay.dataset.stage,'3');assert.equal(overlay.querySelector('.pw-league-name').textContent,'PREMIER LEAGUE');assertNoLeakedCodes(overlay);
callbacks.shift()(5799);assert.equal(overlay.dataset.stage,'3');
callbacks.shift()(5800);assert.equal(overlay.dataset.stage,'4');assert.equal(overlay.querySelector('.pw-crest-kind').textContent,'CLUB CREST');assert.equal(overlay.querySelector('.pw-crest-name').textContent,'QA CLUB');
callbacks.shift()(8199);assert.equal(overlay.dataset.stage,'4');
callbacks.shift()(8200);
assert.equal(overlay.dataset.stage,'5');assert.equal(overlay.dataset.camera,'push-in');assert.equal(overlay.querySelector('.pw-overall-counter').textContent,'0');assert(overlay.querySelector('.pw-assembly-rating').innerHTML.includes('PLAYSTYLE+'));assert(overlay.querySelector('.pw-mini-strip').innerHTML.includes('Premier League'));assert(overlay.querySelector('.pw-assembly-stats').innerHTML.includes('PAC'));assert(overlay.querySelector('.pw-assembly-stats').innerHTML.includes('PHY'));assert.equal((overlay.querySelector('.pw-assembly-stats').innerHTML.match(/<span><b>/g)||[]).length,6);assert(!overlay.innerHTML.includes('QA Reveal Striker'));assert(!overlay.innerHTML.includes('QA_REVEAL_FACE'));assert(!overlay.innerHTML.includes('QA_REVEAL_CARD'));
assertNoLeakedCodes(overlay);
callbacks.shift()(9500);assert(Number(overlay.querySelector('.pw-overall-counter').textContent)>0);assert(Number(overlay.querySelector('.pw-overall-counter').textContent)<88);
callbacks.shift()(10800);assert.equal(overlay.querySelector('.pw-overall-counter').textContent,'88','OVR tick must finish at the pulled card rating');
callbacks.shift()(11199);assert.equal(overlay.dataset.stage,'5');assert.equal(overlay.querySelector('.pw-overall-counter').textContent,'88');assert(!overlay.innerHTML.includes('QA Reveal Striker'));
callbacks.shift()(11200);assert.equal(overlay.dataset.stage,'6');assert.equal(overlay.dataset.camera,'whip-cut-6');assert.equal(overlay.querySelector('.pw-stride').dataset.transition,'rare-boards');
callbacks.shift()(12499);assert.equal(overlay.dataset.stage,'6');
callbacks.shift()(12500);
assert.equal(overlay.dataset.stage,'7');assert.equal(overlay.dataset.camera,'final-frame');assert.equal(overlay.dataset.layout,'card-left-player-right');assert(overlay.querySelector('.pw-assembly-portrait').innerHTML.includes('QA_REVEAL_FACE'));assert(!overlay.innerHTML.includes('pw-stage-cue'));
for(let frequency of [396,444,492,486,504,146,392,587])assert(audioTones.includes(frequency),'walkout audio must include expected pennant, OVR, and arrival frequencies: '+frequency);
assert(!overlay.innerHTML.includes('pw-stride-shadow'),'the walkout must not render an extruded silhouette shadow');
assert.equal(walkoutCalls[0].card.player,player,'the cloned rig must receive the resolved roster player');
assert.equal(walkoutCalls[0].kit,team,'club kit data must be bound before stage entry');
assert.equal(video.src,'./assets/fc27-walkout.mp4','reference clip starts at the personalized stage reveal');assert.equal(video.style.opacity,'.22');
overlay.querySelector('.pw-skip').listeners.click({stopPropagation(){}});assert.equal(finished,1);assert.equal(root.children.length,0);
callbacks=[];
let iconCard={rarity:'thunderstruck',overall:92,position:'CM',player:{id:'icon-qa',name:'Icon Reveal QA',pos:'CAM',nation:'BRA'},promo:{set:'Thunderstruck',isIcon:true}};
api.open(root,iconCard,'<article data-face="ICON_REVEAL_FACE">ICON_REVEAL_CARD</article>',()=>finished++);
let iconOverlay=root.children[0];
assert(iconOverlay.innerHTML.includes('data-rarity="thunderstruck" data-icon="true"'));
callbacks.shift()(2000);callbacks.shift()(3200);assertNoLeakedCodes(iconOverlay);
callbacks.shift()(4300);assertNoLeakedCodes(iconOverlay);callbacks.shift()(5800);
assert.equal(iconOverlay.dataset.stage,'4');assert.equal(iconOverlay.querySelector('.pw-crest-kind').textContent,'ICON CREST');assert.equal(iconOverlay.querySelector('.pw-crest-name').textContent,'THUNDERSTRUCK ICON');
assert(!iconOverlay.innerHTML.includes('Icon Reveal QA'));assert(!iconOverlay.innerHTML.includes('ICON_REVEAL_CARD'));
callbacks.shift()(8200);assert.equal(iconOverlay.dataset.stage,'5');assert.equal((iconOverlay.querySelector('.pw-assembly-stats').innerHTML.match(/<span><b>/g)||[]).length,6);
callbacks.shift()(11200);callbacks.shift()(12500);assert.equal(walkoutCalls.at(-1).kit.id,'ICON');assert.equal(walkoutCalls.at(-1).kit.kitSource,'ICON:heritage','Icon walkouts must use the dedicated heritage kit');
iconOverlay.querySelector('.pw-skip').listeners.click({stopPropagation(){}});assert.equal(finished,2);assert.equal(root.children.length,0);
for(const rarity of ['future-stars','thunderstruck']){
  callbacks=[];let variant={rarity,overall:89,position:'CM',league:'UL',promo:{set:rarity==='future-stars'?'Future Stars':'Thunderstruck',league:'FS'},player:{id:'variant-'+rarity,name:'Variant QA',pos:'CM',nation:'England',league:'UL',ratings:{PAC:89,SHO:88,PAS:87,DRI:90,DEF:55,PHY:82}}};
  api.open(root,variant,'<article>VARIANT_CARD</article>',()=>finished++);let variantOverlay=root.children[0];
  assert(variantOverlay.innerHTML.includes('data-rarity="'+rarity+'"'));
  callbacks.shift()(2000);callbacks.shift()(3200);assertNoLeakedCodes(variantOverlay);
  callbacks.shift()(4300);assertNoLeakedCodes(variantOverlay);callbacks.shift()(8200);assertNoLeakedCodes(variantOverlay);
  assert.equal(variantOverlay.dataset.stage,'5');assert(variantOverlay.querySelector('.pw-assembly-stats').innerHTML.includes('PAC'));assert(variantOverlay.querySelector('.pw-assembly-stats').innerHTML.includes('PHY'));assert.equal((variantOverlay.querySelector('.pw-assembly-stats').innerHTML.match(/<span><b>/g)||[]).length,6);
  variantOverlay.querySelector('.pw-skip').listeners.click({stopPropagation(){}});assert.equal(root.children.length,0);
}
callbacks=[];let knownClub={rarity:'thunderstruck',overall:88,position:'RW',club:'QA Club',player:{id:'unmatched-known-club',name:'Known Club QA',pos:'RW',club:'QA Club'}};
api.open(root,knownClub,'<article>KNOWN_CLUB_KIT_CARD</article>',()=>finished++);callbacks.shift()(12500);
assert.equal(walkoutCalls.at(-1).kit.id,'QA','walkout kit must resolve a verified club label to its roster kit');
root.children.at(-1).querySelector('.pw-skip').listeners.click({stopPropagation(){}});
callbacks=[];let unmatchedClub={rarity:'thunderstruck',overall:88,position:'RW',club:'QA Unlisted Club',player:{id:'unmatched-kit-player',name:'Unmatched Kit QA',pos:'RW',club:'QA Unlisted Club',clubColorHex:'#1677a8',clubTrimHex:'#b9efff'}};
api.open(root,unmatchedClub,'<article>UNMATCHED_KIT_CARD</article>',()=>finished++);callbacks.shift()(12500);
assert.equal(walkoutCalls.at(-1).kit.name,'QA Unlisted Club');assert.equal(walkoutCalls.at(-1).kit.color,'#1677a8');assert.equal(walkoutCalls.at(-1).kit.trim,'#b9efff');assert.equal(walkoutCalls.at(-1).kit.kitSource,'WALKOUT:QA-UNLISTED-CLUB');
root.children.at(-1).querySelector('.pw-skip').listeners.click({stopPropagation(){}});
let female={rarity:'gold',overall:90,position:'ST',player:{id:'female-qa',name:'Mia Hamm',pos:'ST',nation:'United States'}};
callbacks=[];api.open(root,female,'<article>FEMALE_CARD</article>',()=>finished++);let femaleOverlay=root.children[0];
callbacks.shift()(2000);callbacks.shift()(3200);assert.equal(femaleOverlay.querySelector('.pw-nation-value').textContent,'UNITED STATES');assertNoLeakedCodes(femaleOverlay);
callbacks.shift()(4300);assertNoLeakedCodes(femaleOverlay);callbacks.shift()(8200);
femaleOverlay.querySelector('.pw-skip').listeners.click({stopPropagation(){}});assert.equal(root.children.length,0);
for(let i=0;i<2;i++){
  callbacks=[];api.open(root,card,'<article>REPEATED_CARD</article>',()=>finished++);
  assert(root.children[0]);root.children[0].querySelector('.pw-skip').listeners.click({stopPropagation(){}});
  assert.equal(root.children.length,0,'repeated pack openings must cleanly dismiss the previous overlay');
}
assert.equal(finished,9);
console.log('PASS walkout Gold/Future Stars/Thunderstruck/Icon/female metadata, code-leak checks, repeated skips, and roster binding');
