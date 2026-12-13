/* ASCEND cloud account and private progress sync. Public project identifiers only. */
'use strict';
(()=>{
const config=window.ASCEND_CLOUD||{},configured=!!(config.endpoint&&config.projectId&&config.databaseId&&config.tableId);
const originalSave=save;let account,db,user=null,base=null,dirty=false,busy=false,ready=false,guest=null,queued=false,conflict=false;
const panel=document.createElement('div');panel.id='cloud-account';panel.className='ascend-account';
const header=document.querySelector('main header'),actions=document.createElement('div');actions.className='ascend-header-actions';const quick=document.getElementById('quick-log');quick.before(actions);actions.append(quick,panel);
const statusLine=document.createElement('p');statusLine.className='ascend-account-status muted mini';statusLine.setAttribute('role','status');header.after(statusLine);
const dlg=document.createElement('dialog');dlg.id='ascend-account-dialog';dlg.setAttribute('aria-label','My account');document.body.append(dlg);
const css=document.createElement('style');css.textContent='.ascend-header-actions{display:flex;align-items:center;justify-content:flex-end;gap:10px;flex-wrap:wrap}.ascend-account{display:flex;align-items:center}.ascend-user-chip{display:flex;align-items:center;gap:8px;padding:4px 12px 4px 4px;max-width:235px;border:1px solid #48745f;border-radius:40px;background:#0E3B2E;color:#f4f6f4;text-align:left;min-height:44px}.ascend-user-chip .athlete-avatar{width:40px!important;height:40px!important;font-size:14px;background:#A8E063;color:#0E3B2E}.ascend-user-name{display:block;max-width:142px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:750;font-size:14px}.ascend-user-role{display:block;font-size:10px;color:#A8E063}.ascend-account-status{margin:-5px 0 12px;overflow-wrap:anywhere}.ascend-account-status[hidden]{display:none}.ascend-profile-row{display:flex;align-items:center;gap:12px;margin:16px 0}.ascend-profile-row>div{min-width:0;overflow-wrap:anywhere}.ascend-account-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}#ascend-account-dialog{width:min(440px,94vw)}@media(max-width:640px){.ascend-header-actions{gap:5px}.ascend-user-chip{max-width:150px;padding:3px 7px 3px 3px;gap:5px}.ascend-user-chip .athlete-avatar{width:34px!important;height:34px!important}.ascend-user-name{font-size:12px;max-width:78px}.ascend-account .primary{font-size:12px;padding:8px}.ascend-header-actions #quick-log{font-size:11px}}';document.head.append(css);
const pendingKey='ascend.oauth.pending.v1';const callbackURL=new URL('auth-callback.html',location.href);callbackURL.search='';callbackURL.hash='';

let status='Checking account…';
function paint(){
 const pic=user&&ready?profilePhoto():window.ASCEND_GOOGLE_PHOTO||'';
 const display=user?(ready&&state.name!=='Athlete'?state.name:user.name||user.email||'Athlete'):'ASCEND';
 panel.innerHTML=user?'<button type="button" class="ascend-user-chip" id="cloud-chip" aria-haspopup="dialog" aria-label="Open account for '+esc(display)+'" title="'+esc(display)+'">'+profileAvatar(display,pic,40)+'<span><span class="ascend-user-name">'+esc(display)+'</span><small class="ascend-user-role">Athlete</small></span><span aria-hidden="true">⌄</span></button>':configured?'<button type="button" class="primary" id="cloud-in" '+(!account||busy?'disabled':'')+'>Sign in with Google</button>':'<a href="https://github.com/solvaton473/ascend-calisthenics/blob/main/APPWRITE-SETUP.md">Cloud setup</a>';
 statusLine.textContent=status;statusLine.hidden=!!user&&ready&&!dirty&&!conflict&&!busy&&/^(Cloud saved|Cloud records up to date|Signed in)/.test(status);
 dlg.innerHTML='<div class="dialog-head"><h2>My account</h2><button type="button" class="ghost" id="cloud-close" aria-label="Close account">✕</button></div>'+(user?'<div class="ascend-profile-row"><button type="button" class="avatar-photo-button" id="cloud-photo-edit" aria-label="Change or remove profile picture" '+(!ready?'disabled':'')+'>'+profileAvatar(display,pic,64)+'</button><div><strong>'+esc(display)+'</strong><div class="muted">'+esc(user.email||'Google account')+'</div><small>Signed in · Athlete</small></div></div><p class="muted" role="status">'+esc(status)+'</p><div class="ascend-account-actions"><button class="primary" id="cloud-profile" '+(!ready?'disabled':'')+'>My profile</button><button class="secondary" id="cloud-sync" '+(busy?'disabled':'')+'>'+(ready?'Sync now':'Retry storage')+'</button><button class="ghost" id="cloud-out" '+(busy?'disabled':'')+'>Log out</button></div>':'<p>Sign in to view your account.</p>');
}
function lockView(lock){document.getElementById('view').inert=lock;document.getElementById('quick-log').disabled=lock;}
function googlePhoto(id){
 try{
  const client=new Appwrite.Client().setEndpoint(config.endpoint).setProject(config.projectId);
  const url=new Appwrite.Avatars(client).getPhoto({userId:id,width:128,height:128,output:'png',rating:'g'});
  if(user?.$id!==id||!url)return;window.ASCEND_GOOGLE_PHOTO=String(url);paint();
 }catch(e){/* Keep initials or custom photo if the provider image is unavailable. */}
}
const key=()=>KEY+'.account.'+config.projectId+'.'+user.$id;
function cache(){try{localStorage.setItem(key(),JSON.stringify({state,base,dirty}));return true;}catch(e){return false;}}
function readCache(){try{const x=JSON.parse(localStorage.getItem(key()));return x&&valid(x.state)?x:null;}catch(e){return null;}}
function params(){return {databaseId:config.databaseId,tableId:config.tableId,rowId:user.$id};}
async function getRemote(){try{return await db.getRow(params());}catch(e){if(e.code===404&&['row_not_found','document_not_found'].includes(e.type))return null;throw e;}}
function decode(row){const s=JSON.parse(row.payload);if(!valid(s))throw Error('Invalid cloud data; no data overwritten.');return s;}
const hasData=s=>s.workouts.length||s.metrics.length||Object.keys(s.goals).length||Object.keys(s.skills).length||!!s.profile||!!s.evolution||!!s.challenge||!!s.avatar||s.name!=='Athlete'||s.weeklyTarget!==3;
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
  ready=true;cache();render();lockView(false);window.dispatchEvent(new Event('ascend-account-ready'));setStatus(conflict?'Cloud changes detected. Review before syncing.':dirty?'Local changes pending.':'Signed in · cloud records loaded.');
 }catch(e){
  ready=false;state=fresh();state.name=(user.name||'Athlete').slice(0,60);render();lockView(true);
  setStatus('Signed in · storage unavailable. Retry storage or log out. '+(e.message||''));
 }finally{busy=false;paint();if(ready&&dirty&&!conflict)void sync();}
}
async function boot(){
 if(!configured){setStatus('Local mode · Appwrite project not configured yet.');return;}
 if(!window.Appwrite||!Appwrite.Account||!Appwrite.TablesDB){setStatus('Cloud SDK unavailable. Guest mode only; signed-in records are not loaded. Reconnect and reload before signing in.');return;}
 const client=new Appwrite.Client().setEndpoint(config.endpoint).setProject(config.projectId);
 account=new Appwrite.Account(client);db=new Appwrite.TablesDB(client);
 window.ASCEND_NOTIFICATION_ACCOUNT={ready:()=>!!(user&&ready&&!conflict),id:()=>user?.$id||null,verified:()=>user?.emailVerification===true,read:async()=>{if(!user||!ready||conflict)throw Error('Sign in and synchronize first.');const id=user.$id,p={databaseId:config.databaseId,tableId:'notification_prefs',rowId:id};try{const row=await db.getRow(p);if(user?.$id!==id)throw Error('Account changed');return JSON.parse(row.payload);}catch(e){if(e.code===404&&['row_not_found','document_not_found'].includes(e.type))return null;throw e;}},write:async x=>{if(!user||!ready||conflict)throw Error('Sign in and synchronize first.');const id=user.$id,p={databaseId:config.databaseId,tableId:'notification_prefs',rowId:id},data={payload:JSON.stringify(x)};let existing;try{existing=await db.getRow(p);}catch(e){if(e.code!==404||!['row_not_found','document_not_found'].includes(e.type))throw e;}if(user?.$id!==id)throw Error('Account changed');if(existing)await db.updateRow({...p,data});else await db.createRow({...p,data,permissions:[Appwrite.Permission.read(Appwrite.Role.user(id)),Appwrite.Permission.update(Appwrite.Role.user(id)),Appwrite.Permission.delete(Appwrite.Role.user(id))]});if(user?.$id!==id)throw Error('Account changed');}};
 window.ASCEND_COACH_ACCOUNT={ready:()=>!!(user&&ready),ask:async payload=>{if(!user||!ready||config.coachEnabled!==true)throw Error('Pilot unavailable');const id=user.$id;const execution=await new Appwrite.Functions(client).createExecution({functionId:config.coachFunctionId,body:JSON.stringify(payload),async:false,method:Appwrite.ExecutionMethod.POST,path:'/'});if(user?.$id!==id||!ready)throw Error('Account changed');if(execution.status!=='completed'||execution.responseStatusCode!==200)throw Error('Coach unavailable');const reply=JSON.parse(execution.responseBody);if(typeof reply.reply!=='string')throw Error('Invalid coach reply');return reply.reply;}};busy=true;lockView(true);paint();
 try{
  user=await account.get();window.dispatchEvent(new Event('ascend-account-changed'));guest=JSON.parse(JSON.stringify(state));window.ASCEND_GOOGLE_PHOTO='';paint();
  void googlePhoto(user.$id);
  await loadAccount();
 }catch(e){user=null;guest=null;busy=false;lockView(false);setStatus(e.code===401?(new URL(location.href).searchParams.get('login')==='failed'?'Google sign-in could not be completed. Retry in your browser; if it persists, check Google OAuth settings.':'Local mode · sign in to synchronize.'):'Cloud connection unavailable. Guest mode only; signed-in records are not loaded. Reconnect and reload.');}
}
async function onClick(e){const b=e.target.closest('button');if(!b)return;
 if(b.id==='cloud-in'){if(busy||!account)return;try{busy=true;paint();const nonce=crypto.randomUUID(),success=new URL(callbackURL),failure=new URL(callbackURL);failure.searchParams.set('failed','1');sessionStorage.setItem(pendingKey,JSON.stringify({nonce,created:Date.now()}));const result=await account.createOAuth2Token({provider:Appwrite.OAuthProvider.Google,success:success.href,failure:failure.href,state:nonce});if(result)location.assign(String(result));}catch(err){try{sessionStorage.removeItem(pendingKey)}catch{}busy=false;setStatus('Unable to start Google sign-in. Please retry.');}}
 if(b.id==='cloud-chip'&&user){if(!dlg.open)dlg.showModal();return;}if(b.id==='cloud-close'){dlg.close();return;}if(b.id==='cloud-photo-edit'&&ready){dlg.close();window.ASCEND_PROFILE_PHOTO?.open();return;}if(b.id==='cloud-profile'&&ready){dlg.close();go('profile');}
 if(b.id==='cloud-sync'){if(ready)await sync(true);else if(user)await loadAccount();}
 if(b.id==='cloud-out'){if(busy)return;if(dirty&&!confirm('Unsynced account records remain in this browser. Sign out anyway?'))return;try{busy=true;paint();await window.ASCEND_NOTIFICATION_UI?.beforeLogout();await account.deleteSession({sessionId:'current'});if(dlg.open)dlg.close();user=null;ready=false;window.dispatchEvent(new Event('ascend-account-changed'));window.ASCEND_GOOGLE_PHOTO='';state=guest||fresh();guest=null;base=null;dirty=false;conflict=false;queued=false;render();lockView(false);setStatus('Signed out. Local guest mode.');}catch(err){setStatus('Sign-out failed: '+err.message);}finally{busy=false;paint();}}
}
panel.addEventListener('click',onClick);dlg.addEventListener('click',onClick);
window.addEventListener('online',()=>{if(ready&&dirty&&!conflict)void sync();});
window.addEventListener('beforeunload',e=>{if(user&&dirty){e.preventDefault();e.returnValue='';}});
paint();void boot();
})();
