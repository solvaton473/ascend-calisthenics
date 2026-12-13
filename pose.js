/* ASCEND Pose Coach — optional on-device counting, no video upload. */
'use strict';
(()=>{
const BASE='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
const MODEL='https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const rules={
 'Incline push-up':{kind:'push',low:105,high:155},
 'Standard push-up':{kind:'push',low:100,high:155},
 'Pike push-up':{kind:'push',low:105,high:155},
 'Bodyweight squat':{kind:'squat',low:110,high:160},
 'Assisted pistol squat':{kind:'squat',low:110,high:155},
 'Pistol squat':{kind:'squat',low:105,high:155},
 'Bulgarian split squat':{kind:'squat',low:110,high:155},
 'Assisted or strict pull-up':{kind:'pull',low:100,high:155},
 'Chin-up':{kind:'pull',low:100,high:155},
 'Parallel bar dip':{kind:'dip',low:105,high:155},
 'Inverted row':{kind:'row',low:105,high:155},
 'Glute bridge':{kind:'bridge',low:140,high:165,startLow:true},
 'Hanging knee raise':{kind:'raise',low:115,high:155},
 'Hanging leg raise':{kind:'raise',low:115,high:155}
};
const connections=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,31],[28,32]];
function angle(a,b,c){const u=[a.x-b.x,a.y-b.y],v=[c.x-b.x,c.y-b.y];const d=Math.hypot(...u)*Math.hypot(...v);return d>1e-6?Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/d)))*180/Math.PI:NaN;}
function usable(p){return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&(p.visibility??0)>=.65&&p.x>=.015&&p.x<=.985&&p.y>=.015&&p.y<=.985;}
function measure(rule,points,side,aspect=1){
 const sides=side==='Left'?[0]:side==='Right'?[1]:[0,1];
 const candidates=[];
 for(const i of sides){
  const ids=[11+i,13+i,15+i,23+i,25+i,27+i],p=ids.map(j=>points[j]);
  const [sh,el,wr,hip,knee,ank]=p.map(x=>x?{...x,x:x.x*aspect}:null);
  let need,deg;
  if(['push','pull','dip','row'].includes(rule.kind)){
   need=[p[0],p[1],p[2],p[3]];
   if(!need.every(usable))continue;
   const torso=Math.hypot(sh.x-hip.x,sh.y-hip.y);
   if(torso<.065)continue;
   if(rule.kind==='push'&&Math.abs(sh.x-hip.x)<torso*.30)continue;
   if(rule.kind==='row'&&Math.abs(sh.x-hip.x)<torso*.45)continue;
   if(rule.kind==='pull'&&wr.y>sh.y+.07)continue;
   if(rule.kind==='dip'&&(wr.y<sh.y-.04||Math.abs(sh.x-hip.x)>torso*.65))continue;
   deg=angle(sh,el,wr);
  }else if(rule.kind==='squat'){
   need=[p[0],p[3],p[4],p[5]];if(!need.every(usable))continue;
   if(ank.y<hip.y+.045||Math.hypot(hip.x-knee.x,hip.y-knee.y)<.04)continue;
   deg=angle(hip,knee,ank);
  }else if(rule.kind==='bridge'){
   need=[p[0],p[3],p[4],p[5]];if(!need.every(usable))continue;
   if(Math.abs(sh.y-ank.y)>.18||Math.abs(sh.x-knee.x)<.10)continue;
   deg=angle(sh,hip,knee);
  }else if(rule.kind==='raise'){
   need=[p[0],p[2],p[3],p[4]];if(!need.every(usable)||wr.y>sh.y+.06)continue;
   deg=angle(sh,hip,knee);
  }else continue;
  if(Number.isFinite(deg))candidates.push({deg,quality:Math.min(...need.map(x=>x.visibility)),side:i});
 }
 return candidates.sort((a,b)=>b.quality-a.quality)[0]||null;
}
function counter(rule){
 let phase='seek',candidate='',since=0,lastSeen=null,lastRep=-Infinity,smoothed=null;
 const start=rule.startLow?'low':'high',end=rule.startLow?'high':'low';
 return {reset(){phase='seek';candidate='';since=0;lastSeen=null;smoothed=null;},update(deg,now){
  if(!Number.isFinite(deg)){if(lastSeen===null||now-lastSeen>450)this.reset();return false;}
  if(lastSeen!==null&&now-lastSeen>450)this.reset();
  lastSeen=now;smoothed=smoothed===null?deg:.55*smoothed+.45*deg;
  const zone=smoothed<=rule.low?'low':smoothed>=rule.high?'high':'middle';
  if(zone!==candidate){candidate=zone;since=now;return false;}
  if(zone==='middle'||now-since<170)return false;
  if(phase==='seek'&&zone===start){phase='start';return false;}
  if(phase==='start'&&zone===end){phase='end';return false;}
  if(phase==='end'&&zone===start&&now-lastRep>=650){phase='start';lastRep=now;return true;}
  return false;
 }};
}
const css=document.createElement('style');css.textContent='.pose-card{margin:12px 0;padding:12px;border:1px solid #36534b;border-radius:14px;background:#14242b}.pose-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.pose-video-wrap{position:relative;width:100%;max-width:420px;margin:10px auto;background:#10171c;border-radius:12px;overflow:hidden}.pose-video-wrap video{width:100%;height:auto;display:block;transform:scaleX(-1)}.pose-video-wrap canvas{position:absolute;inset:0;width:100%;height:100%;transform:scaleX(-1);pointer-events:none}.pose-help{font-size:12px;color:#a0b4b9}.pose-status{font-size:13px;margin:8px 0;min-height:20px}.pose-toggle[aria-pressed="true"]{background:#a6ee77;color:#15251a}';document.head.append(css);
window.ASCEND_POSE={supports:n=>!!rules[n],create(){
 let stream=null,model=null,loading=false,enabled=false,epoch=0,frame=0,lastFrame=-1,lastInference=0,active=null,host=null,tracker=null,trackedSide=null,sourceStatus='',device='user';
 const video=document.createElement('video');video.autoplay=true;video.muted=true;video.playsInline=true;video.setAttribute('aria-label','Live local camera preview');
 const canvas=document.createElement('canvas'),wrap=document.createElement('div');wrap.className='pose-video-wrap';wrap.append(video,canvas);
 const ui=document.createElement('div');ui.className='pose-card';
 ui.innerHTML='<div class="pose-top"><b>Camera rep counter · Beta</b><button type="button" class="secondary pose-toggle" aria-pressed="false">Enable camera</button></div><p class="pose-help">Optional. Video is processed in your browser, not uploaded or saved. No microphone access. Only confirmed exercise counts are saved.</p><label>Camera facing<select class="pose-facing"><option value="user">Front / webcam</option><option value="environment">Rear camera</option></select></label><p class="pose-status" role="status" aria-live="polite"></p><div class="pose-preview"></div><p class="pose-help">Place the camera to your side, with your full body visible and good lighting. Use manual controls if tracking is uncertain. Not a form or safety assessment.</p>';
 const toggle=ui.querySelector('.pose-toggle'),status=ui.querySelector('.pose-status'),preview=ui.querySelector('.pose-preview'),facing=ui.querySelector('.pose-facing');
 function say(s){if(status.textContent!==s)status.textContent=s;}
 function refresh(){toggle.textContent=enabled||loading?'Disable camera':'Enable camera';toggle.setAttribute('aria-pressed',String(enabled||loading));facing.disabled=enabled||loading;if(stream){if(wrap.parentNode!==preview)preview.append(wrap);}else wrap.remove();}
 function stop(message='Camera off. Manual counting available.'){epoch++;enabled=false;loading=false;cancelAnimationFrame(frame);frame=0;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}video.srcObject=null;tracker=null;trackedSide=null;lastFrame=-1;lastInference=0;if(model){try{model.close();}catch{}model=null;}refresh();say(message);}
 async function enable(){
  if(!active||!rules[active.name])return say('Manual counting for this movement.');
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)return say('Camera requires HTTPS and a supported browser.');
  const id=++epoch;loading=true;refresh();say('Requesting camera permission…');
  let localStream=null,localModel=null;
  try{
   localStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:device},width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}}});
   if(id!==epoch){localStream.getTracks().forEach(t=>t.stop());return;}
   stream=localStream;video.srcObject=stream;refresh();await video.play();
   if(id!==epoch)return;
   say('Downloading pose model…');
   const {FilesetResolver,PoseLandmarker}=await import(BASE+'/vision_bundle.mjs');
   if(id!==epoch)return;
   const vision=await FilesetResolver.forVisionTasks(BASE+'/wasm');
   if(id!==epoch)return;
   localModel=await PoseLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:MODEL,delegate:'CPU'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.6,minPosePresenceConfidence:.6,minTrackingConfidence:.6});
   if(id!==epoch){localModel.close();return;}
   model=localModel;enabled=true;loading=false;refresh();say('Position your body in view.');
   stream.getVideoTracks().forEach(t=>t.addEventListener('ended',()=>{if(id===epoch)stop('Camera disconnected. Manual counting available.');}));
   loop();
  }catch(e){if(id!==epoch){localStream?.getTracks().forEach(t=>t.stop());return;}stop(e.name==='NotAllowedError'?'Camera permission denied. Manual counting is available.':e.name==='NotFoundError'?'No camera found. Manual counting is available.':'Camera or pose model unavailable. Manual counting remains available.');}
 }
 function overlay(points){if(!video.videoWidth)return; if(canvas.width!==video.videoWidth||canvas.height!==video.videoHeight){canvas.width=video.videoWidth;canvas.height=video.videoHeight;}const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);if(!points)return;ctx.strokeStyle='#a6ee77';ctx.fillStyle='#e6ffd8';ctx.lineWidth=3;for(const [i,j] of connections){const a=points[i],b=points[j];if(!usable(a)||!usable(b))continue;ctx.beginPath();ctx.moveTo(a.x*canvas.width,a.y*canvas.height);ctx.lineTo(b.x*canvas.width,b.y*canvas.height);ctx.stroke();}for(const i of [11,12,13,14,15,16,23,24,25,26,27,28]){const p=points[i];if(!usable(p))continue;ctx.beginPath();ctx.arc(p.x*canvas.width,p.y*canvas.height,4,0,Math.PI*2);ctx.fill();}}
 function loop(){
  if(!enabled||!model)return;
  frame=requestAnimationFrame(loop);
  if(!active||!active.isActive()||document.hidden){tracker?.reset();trackedSide=null;overlay(null);return;}
  const now=performance.now();if(video.readyState<2||video.currentTime===lastFrame||now-lastInference<100)return;
  lastFrame=video.currentTime;lastInference=now;
  try{
   const result=model.detectForVideo(video,now),points=result.landmarks?.[0];
   overlay(points);
   const rule=rules[active.name],m=points&&rule?measure(rule,points,active.side,video.videoWidth/video.videoHeight):null;
   if(!m||m.quality<.72){tracker?.update(NaN,now);say('Tracking paused · improve lighting and keep the required joints visible.');return;}
   if(trackedSide!==m.side){tracker=counter(rule);trackedSide=m.side;say('Reacquiring tracking · return to starting position.');}
   if(tracker.update(m.deg,now)){active.onRep();say('Rep detected · '+active.count()+' completed');}
   else say('Tracking · '+active.count()+' reps · '+Math.round(m.quality*100)+'% landmark visibility');
  }catch(e){stop('Tracking stopped. Manual counting remains available.');}
 }
 toggle.onclick=()=>{if(enabled||loading)stop();else void enable();};facing.onchange=()=>{device=facing.value;};
 const visibility=()=>{if(document.hidden&&(enabled||loading))stop('Camera stopped when page was hidden. Enable again to resume.');};
 const logout=e=>{if(e.target.closest?.('#cloud-out'))stop('Camera off.');};const pageHide=()=>stop();
 document.addEventListener('visibilitychange',visibility);document.addEventListener('click',logout,true);window.addEventListener('pagehide',pageHide);
 return {mount(element,ctx){if(!element)return;host=element;if(active?.key!==ctx.key){tracker=null;trackedSide=null;}active=ctx;if(!rules[ctx.name]){if(enabled||loading)stop();host.textContent='';const p=document.createElement('p');p.className='pose-help';p.textContent='Camera counting is not supported for this movement. Use manual reps or the hold timer.';host.append(p);return;}if(ui.parentNode!==host)host.append(ui);refresh();if(!enabled&&!loading)say('Camera off. Enable only when ready.');},pause(){active=null;if(enabled||loading)stop('Camera off during recovery. Re-enable for the next set.');},stop,dispose(){stop();document.removeEventListener('visibilitychange',visibility);document.removeEventListener('click',logout,true);window.removeEventListener('pagehide',pageHide);ui.remove();}};
},_test:{angle,measure,counter,rules}};
})();
