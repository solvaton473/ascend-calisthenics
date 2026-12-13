import {createHash} from 'node:crypto';
import webpush from 'web-push';
// Server-only scheduled worker. No arbitrary message text or recipients accepted from requests.
const endpoint='https://nyc.cloud.appwrite.io/v1',project='6b1e68f0003805048677',db='/tablesdb/ascend/tables/';
const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(s);
function owned(row,id){return validId(id)&&row.$id===id&&Array.isArray(row.$permissions)&&['read','update','delete'].every(x=>row.$permissions.includes(x+'("user:'+id+'")'));}
function due(profile,prefs,now){if(!profile||profile.birthdayGreetings===false||typeof profile.dateOfBirth!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(profile.dateOfBirth)||!Number.isFinite(Date.parse(profile.dateOfBirth+'T00:00:00Z'))||new Date(profile.dateOfBirth+'T00:00:00Z').toISOString().slice(0,10)!==profile.dateOfBirth||typeof prefs?.timezone!=='string'||prefs.timezone.length>80)return null;try{const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:prefs.timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));const date=parts.year+'-'+parts.month+'-'+parts.day;if(date<profile.dateOfBirth||Number(parts.hour)<8||date.slice(5)!==profile.dateOfBirth.slice(5))return null;return Number(parts.year);}catch{return null;}}
function subscription(x){try{if(!x||typeof x.endpoint!=='string'||x.endpoint.length>2048)return null;const u=new URL(x.endpoint),host=u.hostname;const allowed=host==='fcm.googleapis.com'||host==='updates.push.services.mozilla.com'||host==='web.push.apple.com'||host.endsWith('.push.apple.com')||host.endsWith('.notify.windows.com');if(!allowed||u.protocol!=='https:'||u.username||u.password||u.port||u.hash)return null;if(!/^[A-Za-z0-9_-]{87}$/.test(x.keys?.p256dh||'')||!/^[A-Za-z0-9_-]{22}$/.test(x.keys?.auth||''))return null;return {endpoint:u.href,keys:{p256dh:x.keys.p256dh,auth:x.keys.auth}};}catch{return null;}}
export default async ({req,res})=>{
 const env=process.env,key=req.headers['x-appwrite-key'];
 const reply=(body,code=200)=>res.json(body,code,{'Cache-Control':'no-store'});
 if(env.NOTIFICATIONS_ACTIVE!=='true'||!key)return reply({status:'inactive'},503);
 // Only Appwrite's scheduled trigger is allowed; no client-supplied delivery parameters.
 if(req.headers['x-appwrite-trigger']!=='schedule')return reply({status:'scheduled only'},403);
 const email=env.EMAIL_ACTIVE==='true',push=env.PUSH_ACTIVE==='true'&&!!(env.VAPID_PUBLIC_KEY&&env.VAPID_PRIVATE_KEY&&env.VAPID_SUBJECT);
 if(!email&&!push)return reply({status:'no channel configured'},503);
 const headers={'X-Appwrite-Project':project,'X-Appwrite-Key':key,'Content-Type':'application/json'};
 const request=(path,method='GET',body)=>fetch(endpoint+path,{method,headers,...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(4000)});
 const now=new Date(),stats={checked:0,reserved:0,accepted:0,failed:0};let cursor=null;
 const reserve=async(id,year,channel)=>{const rowId=createHash('sha256').update(id+':'+year+':'+channel).digest('hex').slice(0,32);const r=await request(db+'notification_ledger/rows','POST',{rowId,data:{channel,year},permissions:[]});return r.ok?rowId:null;};
 try{if(push)webpush.setVapidDetails(env.VAPID_SUBJECT,env.VAPID_PUBLIC_KEY,env.VAPID_PRIVATE_KEY);
 // Bounded pilot: 100 preference rows; scale with a queued/cursor-based dispatcher before broad rollout.
 const q=new URLSearchParams();q.append('queries[]',JSON.stringify({method:'limit',values:[100]}));
 const list=await request(db+'notification_prefs/rows?'+q.toString());if(!list.ok)return reply({status:'preferences unavailable'},503);
 const rows=await list.json();if(rows.total>100)return reply({status:'pilot capacity exceeded; upgrade dispatcher'},503);
 for(const row of rows.rows||[]){stats.checked++;const id=row.$id;if(!owned(row,id))continue;let pref;try{pref=JSON.parse(row.payload);}catch{continue;}if(!(email&&pref.email===true)&&!(push&&pref.push===true))continue;
 const r=await request(db+'progress/rows/'+encodeURIComponent(id));if(!r.ok)continue;const progress=await r.json();if(!owned(progress,id))continue;let profile;try{profile=JSON.parse(progress.payload).profile;}catch{continue;}const year=due(profile,pref,now);if(!year)continue;
 const ur=await request('/users/'+encodeURIComponent(id));if(!ur.ok)continue;const user=await ur.json();if(user.$id!==id||user.status===false)continue;
 if(email&&pref.email===true&&user.emailVerification===true&&typeof user.email==='string'&&user.email){const msg=await reserve(id,year,'email');if(msg){stats.reserved++;try{const sent=await request('/messaging/messages/email','POST',{messageId:msg,subject:'Happy birthday from ASCEND!',content:'Happy birthday! Wishing you a wonderful year of strength, health and new achievements. From the ASCEND team. Manage birthday notifications in ASCEND > Menu > Notifications.',users:[id],html:false,draft:false});if(sent.ok)stats.accepted++;else stats.failed++;}catch{stats.failed++;}}}
 if(push&&pref.push===true){const sub=subscription(pref.subscription);if(sub){const msg=await reserve(id,year,'push');if(msg){stats.reserved++;try{await webpush.sendNotification(sub,JSON.stringify({kind:'birthday',title:'Happy birthday from ASCEND!',body:'Wishing you a wonderful year of strength and new achievements.'}),{TTL:3600,timeout:5000});stats.accepted++;}catch{stats.failed++;}}}}
 }
 return reply(stats);
 }catch{return reply({status:'worker error',...stats},503);}
};
