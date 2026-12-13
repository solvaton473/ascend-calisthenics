/* ASCEND mobile installation and navigation */
'use strict';
(()=>{
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const header=document.querySelector('.sidebar .brand');const net=document.createElement('p');net.className='guide-note';net.style.cssText='padding:8px 12px;border:1px solid #36534b;border-radius:8px;margin:0 0 12px';net.setAttribute('role','status');document.querySelector('main header').after(net);function network(){net.hidden=navigator.onLine;net.textContent='Offline · cached training tools and guest records may work. Google sign-in, camera-model download and cloud synchronization require connectivity. Reconnect and reload to access your account.';}window.addEventListener('online',network);window.addEventListener('offline',network);network();
 const install=document.createElement('button');install.id='install-ascend';install.type='button';install.className='secondary install-ascend';install.textContent='Install app';install.hidden=standalone();header.after(install);
 let deferred=null;
 const instructions=document.createElement('dialog');instructions.id='install-help';instructions.innerHTML='<div class="dialog-head"><h2>Install ASCEND</h2><button class="ghost" type="button" aria-label="Close">✕</button></div><p style="margin:12px 0">Android: open this site in Chrome, tap the menu and choose Install app or Add to Home screen.</p><p style="margin:12px 0">iPhone: open this site in Safari, tap Share, choose Add to Home Screen, enable Open as Web App if offered, then tap Add.</p><p class="muted">Open the installed app and sign in with the same Google account to synchronize your progress. Camera permission may be requested again.</p>';document.body.append(instructions);instructions.querySelector('button').onclick=()=>instructions.close();
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;install.hidden=false;});
 install.onclick=async()=>{if(deferred){const prompt=deferred;deferred=null;try{await prompt.prompt();await prompt.userChoice;}catch(e){instructions.showModal();}}else instructions.showModal();};
 window.addEventListener('appinstalled',()=>{deferred=null;install.hidden=true;});
 const nav=document.getElementById('nav');function focusActive(){const active=nav.querySelector('[aria-current="page"]');if(active&&matchMedia('(max-width:760px)').matches){const n=nav.getBoundingClientRect(),r=active.getBoundingClientRect();if(r.left<n.left||r.right>n.right)nav.scrollLeft+=r.left-n.left-(n.width-r.width)/2;}}
 window.addEventListener('hashchange',()=>requestAnimationFrame(focusActive));focusActive();
 if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
})();