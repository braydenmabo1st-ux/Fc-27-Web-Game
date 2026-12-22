globalThis.AccountStore=(()=>{
  const activeKey='fc27-active-profile-v1',profilesKey='fc27-local-accounts-v1';let active;
  try{active=JSON.parse(localStorage.getItem(activeKey)||'null')}catch{}
  if(!active||typeof active.id!=='string')active={id:'guest',name:'Guest',signedIn:false};
  const profiles=()=>{try{return JSON.parse(localStorage.getItem(profilesKey)||'{}')}catch{return {}}};
  const persistProfiles=p=>localStorage.setItem(profilesKey,JSON.stringify(p));
  function setActive(p){active={id:p.id,name:p.username,signedIn:true};localStorage.setItem(activeKey,JSON.stringify(active));return active}
  async function hash(password,salt){let bytes=new TextEncoder().encode(salt+'|'+password);if(globalThis.crypto?.subtle){let digest=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')}let h=2166136261;for(let b of bytes)h=Math.imul(h^b,16777619);return 'local-'+(h>>>0).toString(16)}
  async function create(username,password){username=username.trim();if(username.length<2||password.length<6)throw Error('Use a username (2+ characters) and password (6+ characters)');let p=profiles(),key=username.toLowerCase();if(p[key])throw Error('That username already exists on this device');let salt=key+'-'+Date.now(),id='account-'+key.replace(/[^a-z0-9_-]/g,'_');p[key]={username,id,salt,passwordHash:await hash(password,salt)};persistProfiles(p);return setActive(p[key])}
  async function signIn(username,password){let all=profiles(),key=username.trim().toLowerCase(),entry=all[key];if(!entry||entry.passwordHash!==await hash(password,entry.salt))throw Error('Username or password is incorrect');return setActive(entry)}
  function autosave(){if(!active.signedIn)return false;let snapshot=UltimateTeam.exportSave();snapshot.updatedAt=Date.now();localStorage.setItem('fc27-account-save-'+active.id,JSON.stringify(snapshot));return true}
  function load(){if(!active.signedIn)return;let raw=localStorage.getItem('fc27-account-save-'+active.id);if(raw)UltimateTeam.importSave(JSON.parse(raw))}
  function transition(id){active={...active,id,name:active.name||'Guest'};localStorage.setItem(activeKey,JSON.stringify(active));UltimateTeam.switchAccount(id);if(active.signedIn)load();autosave()}
  function enableAdminMode(){if(!active.signedIn||active.name!=='Tc_Brayden')return false;localStorage.setItem('fc27-local-admin-'+active.id,'1');return true}
  if(new URLSearchParams(location.search).get('devAdmin')==='1')enableAdminMode();
  globalThis.enableAdminMode=enableAdminMode;
  return {current:()=>active,create,signIn,transition,autosave,load,isSignedIn:()=>!!active.signedIn,isAdmin:()=>!!active.signedIn&&active.name==='Tc_Brayden'&&localStorage.getItem('fc27-local-admin-'+active.id)==='1'};
})();
