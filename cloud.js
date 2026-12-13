/* ASCEND cloud account and private progress sync. Public project identifiers only. */
'use strict';
(()=>{
const config=window.ASCEND_CLOUD||{},configured=!!(config.endpoint&&config.projectId&&config.databaseId&&config.tableId);
const originalSave=save;let account,db,user=null,base=null,dirty=false,busy=false,ready=false,guest=null,queued=false,conflict=false;
const panel=document.createElement('div');panel.id='cloud-account';panel.className='panel';panel.style.cssText='margin:0 0 16px;padding:12px;display:flex;align-items:center;gap:12px;flex-wrap:wrap';document.querySelector('main header').after(panel);
let status='Checking account…';
function paint(){
 const pic=user&&ready?athleteProfile().photo||window.ASCEND_GOOGLE_PHOTO||'':window.ASCEND_GOOGLE_PHOTO||'';
 const display=user?(ready?state.name:user.name||user.email):'ASCEND cloud account';
 panel.innerHTML=(user?profileAvatar(display,pic,56):'')+'<div style="flex:1;min-width:170px"><b>'+esc(display)+'</b>'+(user?'<div class="muted mini">'+esc(user.email||'Google account')+'</div>':'')+'<div class="muted mini" role="status">'+esc(status)+'</div></div>'+(user?'<button class="secondary" id="cloud-profile" '+(!ready?'disabled':'')+'>My profile</button><button class="secondary" id="cloud-sync" '+(busy?'disabled':'')+'>'+(ready?'Sync now':'Retry storage')+'</button><button class="ghost" id="cloud-out" '+(busy?'disabled':'')+'>Log out</button>':configured?'<button class="primary" id="cloud-in" '+(!account||busy?'disabled':'')+'>Continue with Google</button>':'<a href="https://github.com/solvaton473/ascend-calisthenics/blob/main/APPWRITE-SETUP.md" target="_blank" rel="noopener noreferrer">Cloud setup instructions</a>');
}
function lockView(lock){document.getElementById('view').inert=lock;document.getElementById('quick-log').disabled=lock;}
async function googlePhoto(id){
 try{
  const session=await account.getSession({sessionId:'current'});
  if(session.provider!=='google'||!session.providerAccessToken)return;
  const response=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+session.providerAccessToken},cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
  if(!response.ok)return;
  const profile=await response.json();
  if(user?.$id!==id||typeof profile.picture!=='string')return;
  const url=new URL(profile.picture);
  if(url.protocol!=='https:'||!url.hostname.endsWith('.googleusercontent.com')||url.username||url.password)return;
  window.ASCEND_GOOGLE_PHOTO=url.href;paint();
  if(location.hash==='#profile'&&!athleteProfile().photo){const preview=document.getElementById('profile-preview');if(preview&&!preview.querySelector('img'))preview.innerHTML=profileAvatar(state.name,url.href,90);}
 }catch(e){/* A provider photo is optional; use the user's custom photo or initials. */}
}
const key=()=>KEY+'.account.'+config.projectId+'.'+user.$id;
function cache(){try{localStorage.setItem(key(),JSON.stringify({state,base,dirty}));return true;}catch(e){return false;}}
function readCache(){try{const x=JSON.parse(localStorage.getItem(key()));return x&&valid(x.state)?x:null;}catch(e){return null;}}
function params(){return {databaseId:config.databaseId,tableId:config.tableId,rowId:user.$id};}
async function getRemote(){try{return await db.getRow(params());}catch(e){if(e.code===404&&['row_not_found','document_not_found'].includes(e.type))return null;throw e;}}
function decode(row){const s=JSON.parse(row.payload);if(!valid(s))throw Error('Invalid cloud data; no data overwritten.');return s;}
const hasData=s=>s.workouts.length||s.metrics.length||Object.keys(s.goals).length||Object.keys(s.skills).length||!!s.profile||!!s.evolution||s.name!=='Athlete'||s.weeklyTarget!==3;
function loadRow(row){state=decode(row);base=row.$updatedAt;dirty=false;conflict=false;cache();render();}
function setStatus(s){status=s;paint();}
async function sync(manual=false){
 if(!ready||!user)return;
 if(busy){queued=true;return;}
 if(conflict&&!manual){setStatus('Conflict: sync paused. Select Sync now to review.');return;}
 busy=true;paint();
 try{
  const remote=await getRemote();
  if(!dirty){if(remote)loadRow(remote);else if(base){conflict=true;throw Error('Cloud row was removed. Local copy retained.');}setStatus('Cloud records up to date.');return;}
  if((remote?.$updatedAt||null)!==base){
   conflict=true;
   if(!manual){setStatus('Newer cloud records detected. Sync paused; choose Sync now to review.');return;}
   if(!confirm('Cloud records changed on another device. Download both versions for safekeeping before reviewing the conflict?')){setStatus('Conflict unresolved. Local records retained.');return;}
   download('ascend-local-conflict-'+dateKey()+'.json',JSON.stringify(state,null,2),'application/json');
   if(remote)download('ascend-cloud-conflict-'+dateKey()+'.json',JSON.stringify(decode(remote),null,2),'application/json');
   if(!confirm('Replace the cloud copy with this device’s records? Cancel keeps both versions unchanged.')){setStatus('Conflict unresolved. Local records retained.');return;}
  }
  if(!valid(state))throw Error('Local records failed validation; export a backup before retrying.');
  const snapshot=JSON.stringify(state);
  const result=remote?await db.updateRow({...params(),data:{payload:snapshot}}):await db.createRow({...params(),data:{payload:snapshot},permissions:[Appwrite.Permission.read(Appwrite.Role.user(user.$id)),Appwrite.Permission.update(Appwrite.Role.user(user.$id)),Appwrite.Permission.delete(Appwrite.Role.user(user.$id))]});
  base=result.$updatedAt;conflict=false;dirty=JSON.stringify(state)!==snapshot;cache();setStatus(dirty?'Local changes pending…':'Cloud saved · '+new Date().toLocaleTimeString());
 }catch(e){setStatus('Cloud sync not completed: '+(e.message||'connection error')+'. Local copy retained.');}
 finally{busy=false;paint();if(queued){queued=false;if(dirty&&!conflict)void sync();}}
}
save=function(){if(user&&!ready){notice('Account storage is not ready. Retry storage or sign out before changing records.');return false;}if(!user)return originalSave();dirty=true;storageOK=cache();if(!storageOK)notice('Local backup unavailable. Export your records before leaving.');void sync();return storageOK;};
async function loadAccount(){
 busy=true;lockView(true);paint();
 try{
  if(!guest)guest=JSON.parse(JSON.stringify(state));
  const remote=await getRemote(),cached=readCache();
  dirty=false;conflict=false;base=null;
  if(remote){
   if(cached?.dirty){state=cached.state;base=cached.base;dirty=true;conflict=base!==remote.$updatedAt;}
   else {state=decode(remote);base=remote.$updatedAt;}
  }else if(cached){state=cached.state;base=cached.base;dirty=true;conflict=!!base;}
  else {state=hasData(guest)&&confirm('Copy your existing local training records and profile into this Google account?')?JSON.parse(JSON.stringify(guest)):fresh();if(state.name==='Athlete')state.name=(user.name||'Athlete').slice(0,60);dirty=true;}
  ready=true;cache();render();lockView(false);setStatus(conflict?'Cloud changes detected. Review before syncing.':dirty?'Local changes pending.':'Signed in · cloud records loaded.');
 }catch(e){
  ready=false;state=fresh();state.name=(user.name||'Athlete').slice(0,60);render();lockView(true);
  setStatus('Signed in · storage unavailable. Retry storage or log out. '+(e.message||''));
 }finally{busy=false;paint();if(ready&&dirty&&!conflict)void sync();}
}
async function boot(){
 if(!configured){setStatus('Local mode · Appwrite project not configured yet.');return;}
 if(!window.Appwrite){setStatus('Cloud SDK unavailable. Guest mode only; signed-in records are not loaded. Reconnect and reload before signing in.');return;}
 const client=new Appwrite.Client().setEndpoint(config.endpoint).setProject(config.projectId);
 account=new Appwrite.Account(client);db=new Appwrite.TablesDB(client);busy=true;lockView(true);paint();
 try{
  user=await account.get();guest=JSON.parse(JSON.stringify(state));window.ASCEND_GOOGLE_PHOTO='';
  void googlePhoto(user.$id);
  await loadAccount();
 }catch(e){user=null;guest=null;busy=false;lockView(false);setStatus(e.code===401?'Local mode · sign in to synchronize.':'Cloud connection unavailable. Guest mode only; signed-in records are not loaded. Reconnect and reload.');}
}
panel.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id==='cloud-in'){if(busy)return;try{const root=location.origin+location.pathname;account.createOAuth2Session({provider:Appwrite.OAuthProvider.Google,success:root+'?login=success#dashboard',failure:root+'?login=failed#dashboard'});}catch(err){setStatus('Google login failed: '+err.message);}}
 if(b.id==='cloud-profile'&&ready)go('profile');
 if(b.id==='cloud-sync'){if(ready)await sync(true);else if(user)await loadAccount();}
 if(b.id==='cloud-out'){if(busy)return;if(dirty&&!confirm('Unsynced account records remain in this browser. Sign out anyway?'))return;try{busy=true;paint();await account.deleteSession({sessionId:'current'});user=null;ready=false;window.ASCEND_GOOGLE_PHOTO='';state=guest||fresh();guest=null;base=null;dirty=false;conflict=false;queued=false;render();lockView(false);setStatus('Signed out. Local guest mode.');}catch(err){setStatus('Sign-out failed: '+err.message);}finally{busy=false;paint();}}
});
window.addEventListener('online',()=>{if(ready&&dirty&&!conflict)void sync();});
window.addEventListener('beforeunload',e=>{if(user&&dirty){e.preventDefault();e.returnValue='';}});
paint();void boot();
})();
