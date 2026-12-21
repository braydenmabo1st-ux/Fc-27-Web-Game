// Static-site-safe local profiles. No credentials are transmitted or stored.
globalThis.AccountStore=(()=>{
  const key='fc27-active-profile-v1';let profile;
  try{profile=JSON.parse(localStorage.getItem(key)||'null')}catch{}
  if(!profile||typeof profile.id!=='string')profile={id:'guest',name:'Guest',email:'',guest:true};
  function save(){localStorage.setItem(key,JSON.stringify(profile))}
  function activate(name,email,guest=false){let identity=guest?'guest':String(email||name).trim().toLowerCase();if(!identity)throw Error('Enter a username or email');let id=guest?'guest':'local-'+[...identity].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7).toString(16);profile={id,name:String(name||'Guest').trim()||'Guest',email:String(email||'').trim(),guest};save();return profile}
  async function sync(){let adapter=globalThis.AccountCloudAdapter;if(!adapter)return {ok:false,offline:true,message:'Local save is active; no cloud adapter configured'};let local=UltimateTeam.exportSave(),remote=await adapter.load(profile.id);if(remote&&remote.updatedAt>local.updatedAt)UltimateTeam.importSave(remote);else if(local)await adapter.save(profile.id,local);return {ok:true}}
  return {current:()=>profile,activate,signOut(){profile={id:'guest',name:'Guest',email:'',guest:true};save();return profile},sync,cloudConfigured:()=>!!globalThis.AccountCloudAdapter};
})();
