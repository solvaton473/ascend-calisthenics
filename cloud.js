/* ASCEND cloud account and private progress sync. Public project identifiers only. */
'use strict';
(()=>{
const config=window.ASCEND_CLOUD||{},configured=!!(config.endpoint&&config.projectId&&config.databaseId&&config.tableId);
const originalSave=save;let account,db,user=null,base=null,dirty=false,busy=false,ready=false,guest=null,queued=false,conflict=false;
const panel=document.createElement('div');panel.id='cloud-account';panel.className='panel';panel.style.cssText='margin:0 0 16px;padding:12px;display:flex;align-items:center;gap:12px;flex-wrap:wrap';document.querySelector('main header').after(panel);
let status='Checking account…';
function paint(){panel.innerHTML='<div style="flex:1;min-width:190px"><b>'+ (user?'Google account · '+esc(user.name||user.email):'ASCEND cloud account')+'</b><div class="muted mini" role="status">'+esc(status)+'</div></div>'+(user?'<button class="secondary" id="cloud-sync" '+(busy||!ready?'disabled':'')+'>Sync now</button><button class="ghost" id="cloud-out" '+(busy?'disabled':'')+'>Sign out</button>':configured?'<button class="primary" id="cloud-in" '+(!account||busy?'disabled':'')+'>Continue with Google</button>':'<a href="https://github.com/solvaton473/ascend-calisthenics/blob/main/APPWRITE-SETUP.md" target="_blank" rel="noopener noreferrer">Cloud setup instructions</a>');}
const key=()=>KEY+'.account.'+config.projectId+'.'+user.$id;
function cache(){try{localStorage.setItem(key(),JSON.stringify({state,base,dirty}));return true;}catch(e){return false;}}
function readCache(){try{const x=JSON.parse(localStorage.getItem(key()));return x&&valid(x.state)?x:null;}catch(e){return null;}}
function params(){return {databaseId:config.databaseId,tableId:config.tableId,rowId:user.$id};}
async function getRemote(){try{return await db.getRow(params());}catch(e){if(e.code===404&&['row_not_found','document_not_found'].includes(e.type))return null;throw e;}}
function decode(row){const s=JSON.parse(row.payload);if(!valid(s))throw Error('Invalid cloud data; no data overwritten.');return s;}
const hasData=s=>s.workouts.length||s.metrics.length||Object.keys(s.goals).length||Object.keys(s.skills).length;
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
   if(!confirm('Cloud records changed on another device. OK: keep your local version and replace cloud records. Cancel: keep both unchanged. Export a backup first if unsure.')){setStatus('Conflict unresolved. Local records retained.');return;}
  }
  const snapshot=JSON.stringify(state);
  const result=remote?await db.updateRow({...params(),data:{payload:snapshot}}):await db.createRow({...params(),data:{payload:snapshot},permissions:[Appwrite.Permission.read(Appwrite.Role.user(user.$id)),Appwrite.Permission.update(Appwrite.Role.user(user.$id)),Appwrite.Permission.delete(Appwrite.Role.user(user.$id))]});
  base=result.$updatedAt;conflict=false;dirty=JSON.stringify(state)!==snapshot;cache();setStatus(dirty?'Local changes pending…':'Cloud saved · '+new Date().toLocaleTimeString());
 }catch(e){setStatus('Cloud sync not completed: '+(e.message||'connection error')+'. Local copy retained.');}
 finally{busy=false;paint();if(queued){queued=false;if(dirty&&!conflict)void sync();}}
}
save=function(){if(!user||!ready)return originalSave();dirty=true;storageOK=cache();if(!storageOK)notice('Local backup unavailable. Export your records before leaving.');void sync();return storageOK;};
async function boot(){
 if(!configured){setStatus('Local mode · Appwrite project not configured yet.');return;}
 if(!window.Appwrite){setStatus('Cloud SDK unavailable. Local mode remains available.');return;}
 const client=new Appwrite.Client().setEndpoint(config.endpoint).setProject(config.projectId);
 account=new Appwrite.Account(client);db=new Appwrite.TablesDB(client);busy=true;paint();
 try{
  user=await account.get();guest=JSON.parse(JSON.stringify(state));
  const remote=await getRemote(),cached=readCache();
  if(remote){
   if(cached?.dirty){state=cached.state;base=cached.base;dirty=true;conflict=base!==remote.$updatedAt;}
   else {state=decode(remote);base=remote.$updatedAt;}
  }else if(cached){state=cached.state;base=cached.base;dirty=true;conflict=!!base;}
  else {state=hasData(guest)&&confirm('Copy your existing local training records into this Google account?')?JSON.parse(JSON.stringify(guest)):fresh();if(state.name==='Athlete')state.name=(user.name||'Athlete').slice(0,60);dirty=true;}
  ready=true;cache();render();setStatus(conflict?'Cloud changes detected. Review before syncing.':dirty?'Local changes pending.':'Signed in · cloud records loaded.');
 }catch(e){if(user){user=null;guest=null;setStatus('Account storage unavailable. Local mode retained: '+(e.message||'error'));}else setStatus(e.code===401?'Local mode · sign in to synchronize.':'Cloud connection unavailable. Local mode retained.');}
 finally{busy=false;paint();if(ready&&dirty&&!conflict)void sync();}
}
panel.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id==='cloud-in'){try{const root=location.origin+location.pathname;account.createOAuth2Session({provider:Appwrite.OAuthProvider.Google,success:root+'?login=success#dashboard',failure:root+'?login=failed#dashboard'});}catch(err){setStatus('Google login failed: '+err.message);}}
 if(b.id==='cloud-sync')await sync(true);
 if(b.id==='cloud-out'){if(dirty&&!confirm('Unsynced account records remain in this browser. Sign out anyway?'))return;try{busy=true;paint();await account.deleteSession({sessionId:'current'});user=null;ready=false;state=guest||fresh();guest=null;base=null;dirty=false;conflict=false;render();setStatus('Signed out. Local guest mode.');}catch(err){setStatus('Sign-out failed: '+err.message);}finally{busy=false;paint();}}
});
window.addEventListener('online',()=>{if(ready&&dirty&&!conflict)void sync();});
window.addEventListener('beforeunload',e=>{if(user&&dirty){e.preventDefault();e.returnValue='';}});
paint();void boot();
})();
