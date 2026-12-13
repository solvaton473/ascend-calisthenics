/* ASCEND 3D avatar: actual procedural 3D mesh, projected and lit locally.
 No facial analysis, body scan, body-composition inference or external AI service. */
'use strict';
(()=>{
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),prefs=()=>({enabled:false,photo:false,measure:false,skin:'warm',hair:'short',outfit:'forest',motion:true,...state.avatar});
const skins={warm:'#b87e58',light:'#e2b799',deep:'#694532',olive:'#a88765',neutral:'#a2b4ac'};
const outfits={forest:'#164c3b',charcoal:'#25343c',teal:'#0F6862',blue:'#295388'};
const getProfile=()=>athleteProfile();
function shape(p,o){
 const adult=Number.isFinite(p.age)&&p.age>=18;
 const scan=adult&&o.scan?o.scan:null;
 if(!adult||!o.measure)return {height:1,width:1,adaptive:false,scan};
 const h=Number.isFinite(p.heightCm)?clamp(p.heightCm/170,.78,1.23):1;
 const width=Number.isFinite(p.weightKg)?clamp(Math.sqrt(p.weightKg/75)/Math.sqrt(h),.82,1.24):1;
 return {height:h,width,adaptive:true,scan};
}
function coachInfo(){
 const p=getProfile(),e=state.evolution||{},c=e.checkins?.find(x=>x.date===dateKey())||null,a=e.assessment,engine=window.ASCEND_EVOLUTION_TEST;
 const r=engine?.readiness(c),progress=engine?.progress(state);
 const adult=Number.isFinite(p.age)&&p.age>=18,ageUnknown=p.age==null;
 const recent=state.workouts.filter(w=>w.date>=dateKey(dayOffset(-6))&&w.date<=dateKey()).length;
 let msg,action,label;
 if(c?.pain){msg='Today, prioritize recovery. Stop movements that cause pain. Seek appropriate advice if symptoms are severe or persist.';action='wellness';label='Review readiness';}
 else if(!adult){msg=ageUnknown?'Set your age if you want adult measurement-based avatar scaling. For training, focus on comfortable movement and good technique.':'Focus on enjoyable movement, skills and recovery. Your avatar stays neutral and does not change shape based on your measurements.';action='wellness';label='Check in';}
 else if(!c){msg='How are you feeling today? Record sleep, energy and soreness before planning a session.';action='wellness';label='Check readiness';}
 else if(r?.mode==='light'){msg='A lighter day is appropriate. Rest or choose comfortable easy movement; skip strenuous skills and jumps.';action='wellness';label='Review recovery';}
 else if(!a){msg='Complete your training assessment so I can help select exercises that suit your ability, equipment and time.';action='coach';label='Complete assessment';}
 else {const plan=engine?.suggested(a,c,current());msg=plan?.rows?.length?'Your readiness supports '+(r?.mode==='reduced'?'a reduced-volume':'a manageable')+' session. '+plan.rows.length+' exercises are available in your personalized plan. Keep the effort controlled and rest when you need to.':'Choose recovery today, or review your training preferences.';action=plan?.rows?.length?'coach':'wellness';label=plan?.rows?.length?'Review my workout':'Recovery check-in';}
 if(adult&&p.age>=65&&!c?.pain)msg+=' Progress conservatively and prioritize balance, controlled technique and recovery.';
 return {msg,action,label,recent,rank:progress?.rank||'Rookie',xp:progress?.xp||0,readiness:r?.label||'Not checked in'};
}
const questions={
 'readiness':()=>coachInfo().msg,
 'progress':()=>{const c=coachInfo();return 'You have logged '+c.recent+' sessions in the last seven days and earned '+c.xp+' XP. Your rank is '+c.rank+'. Your progress is about consistency and skills, not how your avatar looks.';},
 'plan':()=>{const e=state.evolution||{},p=getProfile(),a=e.assessment,c=e.checkins?.find(x=>x.date===dateKey());if(!(p.age>=18))return 'Choose enjoyable, age-appropriate activities. The adult adaptive plan is not recommended through this avatar.';if(!a||!c)return 'Complete your assessment and today’s check-in first.';const plan=window.ASCEND_EVOLUTION_TEST?.suggested(a,c,current());return plan?.rows?.length?'Your adapted session includes '+plan.rows.map(x=>x.name).join(', ')+'. Review the sets in My coach before starting.':(plan?.why||'Take a recovery day if needed.');},
 'appearance':()=> 'Your avatar is a stylized representation. If enabled, its dimensions follow reported adult height and weight within a limited visual range. I cannot determine body fat, muscle mass, fitness or health from weight or a photograph.'
};
let answerKey='readiness',instances=[],raf=0;
const hex=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];
const rot=(v,yaw)=>[v[0]*Math.cos(yaw)+v[2]*Math.sin(yaw),v[1],-v[0]*Math.sin(yaw)+v[2]*Math.cos(yaw)];
// Ellipsoidal meshes generated in world coordinates; each surface has 3D normals.
function ellipsoid(parts,center,radii,color,tilt=0){
 const [cx,cy,cz]=center,[rx,ry,rz]=radii,N=14,M=10,verts=[],ct=Math.cos(tilt),st=Math.sin(tilt);
 for(let j=0;j<=M;j++){const p=-Math.PI/2+Math.PI*j/M;for(let i=0;i<=N;i++){const t=2*Math.PI*i/N,xx=rx*Math.cos(p)*Math.cos(t),yy=ry*Math.sin(p),zz=rz*Math.cos(p)*Math.sin(t);verts.push([cx+xx*ct-yy*st,cy+xx*st+yy*ct,cz+zz]);}}
 const rgb=hex(color);
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){const k=j*(N+1)+i;parts.push({v:[verts[k],verts[k+1],verts[k+N+2],verts[k+N+1]],rgb});}
}
function limb(parts,a,b,r1,r2,color){const dx=b[0]-a[0],dy=b[1]-a[1];ellipsoid(parts,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],[r1,Math.hypot(dx,dy)/2+r2,r1*.92],color,-Math.atan2(dx,dy));}
function mesh(sh,o,t,speaking=false){
 const w=sh.width,h=sh.height,skin=skins[o.skin]||skins.warm,kit=outfits[o.outfit]||outfits.forest,parts=[];
 const E=(p,r,c,tilt=0)=>ellipsoid(parts,p,r,c,tilt),swing=o.motion?Math.sin(t)*.045:0;
 E([0,1.52,0],[.245*w,.48,.158*w],kit);E([0,1.23,0],[.205*w,.235,.145*w],kit);E([0,1.065,0],[.222*w,.18,.145*w],'#202b31');
 E([0,2.02,0],[.083,.145,.082],skin);E([0,2.245,.008],[.163,.207,.145],skin);
 if(o.hair!=='bald'){E([0,2.365,-.018],[.169,o.hair==='curly'?.128:.09,.151],'#242423');if(o.hair==='long')E([0,2.19,-.116],[.178,.225,.082],'#242423');}
 for(const sign of [-1,1]){
  const arm=sh.scan?.arm||1,x=sign*.285*w,shoulder=[x,1.83,0],elbow=[x+sign*(.10+swing)*arm,1.83-.34*arm,.018],hand=[x+sign*(.13+swing)*arm,1.83-.65*arm,.025];
  E(shoulder,[.108*w,.123,.1*w],kit);limb(parts,shoulder,elbow,.085*w,.018,skin);limb(parts,elbow,hand,.066*w,.024,skin);E(hand,[.065,.09,.047],skin);
  const hip=[sign*.115*w,1.04,0],knee=[sign*.135*w,.59,.012],ankle=[sign*.145*w,.15,0];
  limb(parts,hip,knee,.117*w,.034,'#252f34');limb(parts,knee,ankle,.087*w,.022,skin);E([ankle[0],.095,.063],[.105*w,.085,.18],'#20272b');E([ankle[0],.055,.064],[.108*w,.025,.183],'#A8E063');
 }
 // Neutral facial features (not inferred from photograph).
 E([-.055,2.27,.134],[.022,.011,.012],'#2a2623');E([.055,2.27,.134],[.022,.011,.012],'#2a2623');E([0,2.225,.144],[.022,.034,.027],skin);E([0,2.174,.128],[.046,speaking ? .014+.015*Math.abs(Math.sin(t*7)) : .008,.009],speaking?'#372622':'#594239');
 // Small lime kit insignia.
 E([.08*w,1.69,.151*w],[.038,.046,.012],'#A8E063');
 const leg=sh.scan?.leg||1,hipY=.15+.89*leg;const fitY=y=>y<=.15||y>=1.83?y:y<=1.04?.15+(y-.15)*leg:hipY+(y-1.04)*(1.83-hipY)/.79;
 return parts.map(f=>({rgb:f.rgb,v:f.v.map(v=>[v[0],fitY(v[1])*h,v[2]])}));
}
function draw(m,t){
 const ctx=m.ctx,W=m.canvas.width,H=m.canvas.height,o=m.options,sh=m.shape,yaw=m.yaw;
 ctx.clearRect(0,0,W,H);const bg=ctx.createRadialGradient(W*.5,H*.38,10,W*.5,H*.5,W*.72);bg.addColorStop(0,'#164538');bg.addColorStop(1,'#101b20');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 const scale=Math.min(W*.75,H*.82/(2.52*1.23)),base=H*.91;
 const project=v=>[W/2+v[0]*scale,base-v[1]*scale];
 ctx.fillStyle='rgba(0,0,0,.33)';ctx.beginPath();ctx.ellipse(W/2,base+3,scale*.43,scale*.10,0,0,Math.PI*2);ctx.fill();
 const speaking=o.motion&&window.ASCEND_VOICE?.isSpeaking()===true;const model=o.motion?mesh(sh,o,t,speaking):(m.model||(m.model=mesh(sh,o,0)));const faces=model.map(f=>{const v=f.v.map(x=>rot(x,yaw)),z=v.reduce((s,p)=>s+p[2],0)/v.length;return {v,z,rgb:f.rgb};}).sort((a,b)=>a.z-b.z);
 for(const f of faces){const [a,b,c]=f.v,u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);if(len<1e-10)continue;const light=.45+.55*Math.abs((n[0]*-.35+n[1]*.55+n[2]*.76)/len);ctx.fillStyle='rgb('+f.rgb.map(x=>Math.round(x*light)).join(',')+')';ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.65;ctx.beginPath();f.v.forEach((p,i)=>{const [x,y]=project(p);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.closePath();ctx.fill();ctx.stroke();}
 // A user's explicit local photo is displayed as a face decal, not reconstructed anatomy.
 if(!(o.photo&&window.ASCEND_FACE?.draw(ctx,project,yaw,sh.height))&&m.photo?.complete&&m.photo.naturalWidth&&Math.cos(yaw)>.48){const center=project(rot([0,2.24*sh.height,.15],yaw)),pw=.272*scale*Math.cos(yaw),ph=.315*scale*sh.height;ctx.save();ctx.beginPath();ctx.ellipse(center[0],center[1],pw/2,ph/2,0,0,Math.PI*2);ctx.clip();ctx.drawImage(m.photo,center[0]-pw/2,center[1]-ph/2,pw,ph);ctx.restore();}
}
function stop(){cancelAnimationFrame(raf);raf=0;instances=[];}
function mount(){
 stop();const o=prefs(),p=getProfile();
 for(const canvas of document.querySelectorAll('[data-avatar-canvas]')){
  const ctx=canvas.getContext('2d');if(!ctx)continue;
  const sh=shape(p,o),reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,options={...o,motion:o.motion&&!reduce};
  const m={canvas,ctx,shape:sh,options,yaw:0,photo:null};const ratio=Math.min(1.5,window.devicePixelRatio||1);
  canvas.width=Math.round(340*ratio);canvas.height=Math.round(400*ratio);
  if(o.photo&&typeof p.photo==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(p.photo)){const img=new Image();img.onload=()=>{if(canvas.isConnected)draw(m,0)};img.src=p.photo;m.photo=img;}
  let lastX=null;
  canvas.addEventListener('pointerdown',e=>{lastX=e.clientX;canvas.setPointerCapture?.(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(lastX===null)return;m.yaw+=(e.clientX-lastX)*.012;lastX=e.clientX;draw(m,0);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{lastX=null});
  const rotation=canvas.parentElement.querySelector('[data-avatar-rotate]');if(rotation)rotation.addEventListener('input',()=>{m.yaw=Number(rotation.value)*Math.PI/180;draw(m,0)});
  draw(m,0);instances.push(m);
 }
 let lastDraw=-Infinity;function tick(ms){if(document.hidden||!instances.some(m=>m.canvas.isConnected&&m.options.motion)){raf=0;return;}if(ms-lastDraw>=100){lastDraw=ms;for(const m of instances)if(m.canvas.isConnected&&m.options.motion)draw(m,ms/850);}raf=requestAnimationFrame(tick);}
 if(instances.some(m=>m.options.motion)&&!document.hidden)raf=requestAnimationFrame(tick);
}
function visual(full=false){const o=prefs();if(!o.enabled)return '<div><p class="muted">Create your optional 3D avatar coach to personalize your training experience.</p><button class="primary" data-go="avatar">Create my avatar →</button></div>';return '<div class="avatar-visual"><canvas data-avatar-canvas role="img" aria-label="Rotatable stylized 3D athlete avatar"></canvas>'+(full?'<label>Rotate avatar<input data-avatar-rotate type="range" min="-180" max="180" value="0"></label><small class="muted">Drag to rotate or use the slider.</small>':'')+'</div>';}
function companion(full=false){const c=coachInfo(),o=prefs();return card(section('Your ASCEND coach','<span class="tag">3D companion · Beta</span>')+'<div class="avatar-coach-grid">'+visual(full)+'<div><div class="eyebrow">'+esc(state.name)+' · '+esc(c.rank)+'</div><h2>'+esc(c.readiness)+'</h2><p class="muted mini" id="avatar-speaking" role="status">'+(window.ASCEND_VOICE?.isSpeaking()?'Coach is speaking…':'Voice coach ready')+'</p><p class="avatar-message" id="avatar-answer">'+esc((questions[answerKey]||questions.readiness)())+'</p><div class="avatar-buttons"><button class="primary" data-go="'+c.action+'">'+esc(c.label)+' →</button><button class="secondary" data-go="avatar">Avatar settings</button></div>'+(full?'<div class="avatar-buttons">'+[['readiness','How am I today?'],['progress','Review my progress'],['plan','What should I train?'],['appearance','How does my avatar change?']].map(([k,n])=>'<button class="secondary" data-avatar-question="'+k+'">'+n+'</button>').join('')+'</div><button class="ghost" id="avatar-speak">Read coaching message aloud</button>'+(window.ASCEND_VOICE?.controls()||''):'')+'</div></div><p class="muted mini">Coaching uses ASCEND’s existing rule-based assessment, readiness and progress data. The separate online conversational coach requires server activation. Neither coach provides medical diagnosis.</p>');}
function select(name,obj,v){return '<select name="'+name+'">'+Object.keys(obj).map(k=>'<option value="'+k+'" '+(k===v?'selected':'')+'>'+esc(k.charAt(0).toUpperCase()+k.slice(1))+'</option>').join('')+'</select>';}
function page(){
 const p=getProfile(),o=prefs(),adult=Number.isFinite(p.age)&&p.age>=18;
 return companion(true)+(window.ASCEND_BODY_SCAN?.panel()||'')+(window.ASCEND_FACE?.panel()||'')+(window.ASCEND_REAL_MODEL?.panel()||'')+(window.ASCEND_CAPTURE?.panel()||'')+(window.ASCEND_CHAT?.panel()||'')+card(section('Personalize your 3D avatar')+'<p class="muted">This is a stylized animated model, not a scan or prediction of your actual appearance. Profile photo, height, weight and age are optional. Body-size updates are adult-only and require opt-in; there is no ideal body target.</p><form id="avatar-settings"><label class="check"><input type="checkbox" name="enabled" '+(o.enabled?'checked':'')+'> Enable my 3D avatar</label><label class="check"><input type="checkbox" name="photo" '+(o.photo?'checked':'')+'> Use my uploaded, centered profile picture as a face decal (rendered on this device)</label><label class="check"><input type="checkbox" name="measure" '+(o.measure&&adult?'checked':'')+' '+(!adult?'disabled':'')+'> Reflect my reported adult height and weight in the model</label>'+(!adult?'<p class="muted mini">Adult age must be recorded to enable measurement-based changes.</p>':'')+'<div class="form-grid"><label>Skin colour'+select('skin',skins,o.skin)+'</label><label>Hair style'+select('hair',{short:1,curly:1,long:1,bald:1},o.hair)+'</label><label>Kit colour'+select('outfit',outfits,o.outfit)+'</label></div><label class="check"><input type="checkbox" name="motion" '+(o.motion?'checked':'')+'> Animate idle movement</label><div class="avatar-buttons"><button class="primary">Save avatar preferences</button><button type="button" class="secondary" data-go="profile">Edit photo and measurements</button><button type="button" class="ghost" id="avatar-reset">Reset avatar</button></div></form><p class="muted mini">A new saved measurement updates the model automatically. The renderer uses your uploaded profile photo, not the external Google account image. A change in weight is not assumed to be muscle or fat. Fitness progress affects the coaching message and rank separately. Disable scaling or remove the avatar at any time.</p>');
}
const css=document.createElement('style');css.textContent='.avatar-coach-grid{display:grid;grid-template-columns:minmax(180px,300px) 1fr;gap:20px;align-items:center}.avatar-visual{max-width:340px;width:100%;margin:auto}.avatar-visual canvas{display:block;width:100%;height:auto;border-radius:16px;touch-action:pan-y;cursor:grab;border:1px solid #426657}.avatar-visual canvas:active{cursor:grabbing}.avatar-buttons{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.avatar-message{padding:14px;border-radius:12px;background:#16392e;border:1px solid #35584a;line-height:1.65}.avatar-coach-grid h2{margin:8px 0}@media(max-width:660px){.avatar-coach-grid{grid-template-columns:1fr}.avatar-visual{max-width:280px}}';document.head.append(css);
nav.splice(2,0,['avatar','◉','Avatar coach']);views.avatar=page;
const dashboard=views.dashboard;views.dashboard=()=>companion(false)+dashboard();
const original=views.coach;views.coach=()=>companion(false)+original();
const priorRender=render;render=function(){window.ASCEND_FACE?.check();priorRender();mount();window.ASCEND_FACE?.preview();window.ASCEND_REAL_MODEL?.paint();window.ASCEND_CAPTURE?.paint();window.ASCEND_CHAT?.paint();const root=document.getElementById('view');if(location.hash==='#avatar')window.ASCEND_VOICE?.bind(root);};
document.addEventListener('submit',e=>{if(e.target.id!=='avatar-settings')return;e.preventDefault();const d=new FormData(e.target),p=getProfile(),a={enabled:d.has('enabled'),photo:d.has('photo'),measure:d.has('measure')&&p.age>=18,skin:String(d.get('skin')),hair:String(d.get('hair')),outfit:String(d.get('outfit')),motion:d.has('motion'),...(state.avatar?.scan?{scan:state.avatar.scan}:{})};if(!validAvatar(a))return notice('Invalid avatar preferences.');state.avatar=a;change('Avatar preferences saved.');});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if('avatarQuestion'in b.dataset){const k=b.dataset.avatarQuestion;if(!Object.hasOwn(questions,k))return;answerKey=k;const el=document.getElementById('avatar-answer');if(el)el.textContent=questions[k]();}if(b.id==='avatar-speak'){window.ASCEND_VOICE?.say((questions[answerKey]||questions.readiness)(),true);}if(b.id==='avatar-reset'&&confirm('Reset avatar preferences? Your training history and profile remain intact.')){delete state.avatar;answerKey='readiness';change('Avatar reset.');}});
document.addEventListener('change',e=>{if(location.hash==='#avatar'&&!e.target.closest('dialog'))window.ASCEND_VOICE?.change(e.target,document.getElementById('view'));});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else mount();});window.addEventListener('pagehide',stop);
window.addEventListener('ascend-voice-state',()=>{const n=document.getElementById('avatar-speaking');if(n)n.textContent=window.ASCEND_VOICE?.isSpeaking()?'Coach is speaking…':'Voice coach ready';});
window.ASCEND_AVATAR_REDRAW=()=>{for(const m of instances)if(m.canvas.isConnected)draw(m,0);};
window.ASCEND_AVATAR_TEST={shape,mesh,coachInfo};
render();
})();