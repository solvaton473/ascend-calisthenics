/* ASCEND voice coach: local device speech, no microphone. */
'use strict';
(()=>{
const supported='speechSynthesis'in window&&'SpeechSynthesisUtterance'in window;
let enabled=false,choice='',last='',speaking=false,utteranceEpoch=0;
function markSpeaking(v){if(speaking===v)return;speaking=v;window.dispatchEvent(new Event('ascend-voice-state'));}
try{const p=JSON.parse(localStorage.getItem('ascend.voice.v1')||'{}');enabled=p.enabled===true;choice=typeof p.choice==='string'?p.choice:'';}catch{}
const voices=()=>supported?speechSynthesis.getVoices().filter(v=>/^en\b/i.test(v.lang)&&v.localService):[];
function savePref(){try{localStorage.setItem('ascend.voice.v1',JSON.stringify({enabled,choice}));}catch{}}
function stop(){utteranceEpoch++;markSpeaking(false);if(supported)speechSynthesis.cancel();last='';}
function say(msg,force=false){if(!supported||!enabled||document.hidden||!msg||(!force&&msg===last))return;try{const v=voices().find(x=>x.voiceURI===choice)||voices().find(x=>/female|samantha|zira|karen/i.test(x.name))||voices()[0];if(!v)return;stop();const token=++utteranceEpoch,u=new SpeechSynthesisUtterance(msg);u.voice=v;u.lang=v.lang;u.rate=1.04;u.onstart=()=>{if(token===utteranceEpoch)markSpeaking(true);};u.onend=u.onerror=()=>{if(token===utteranceEpoch)markSpeaking(false);};speechSynthesis.speak(u);last=msg;}catch{}}
function controls(){return supported?'<label class="check"><input id="voice-enabled" type="checkbox" '+(enabled?'checked':'')+'> Voice coach</label><label>English voice<select id="voice-choice"><option value="">Automatic</option></select></label><p class="guide-note" id="voice-note">Paced counts are cues, not detected repetitions. No microphone access.</p>':'<p class="guide-note">Voice coaching is unavailable in this browser.</p>';}
function bind(root){if(!supported)return;const s=root.querySelector('#voice-choice');if(!s)return;s.replaceChildren(new Option('Automatic',''));for(const v of voices())s.add(new Option(v.name,v.voiceURI));s.value=choice;const n=root.querySelector('#voice-note');if(n)n.textContent=voices().length?'Paced counts are cues, not detected repetitions. No microphone access.':'No local English voice found. Visual guidance remains available.';}
function change(t,root){if(t.id==='voice-enabled'){enabled=t.checked;savePref();if(enabled){bind(root);say('Voice coach enabled.',true);}else stop();return true;}if(t.id==='voice-choice'){choice=t.value;savePref();say('Coach voice selected.',true);return true;}return false;}
if(supported){speechSynthesis.addEventListener?.('voiceschanged',()=>{const d=document.getElementById('guide-dialog');if(d?.open)bind(d);});window.addEventListener('pagehide',stop);}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.addEventListener('ascend-account-changed',stop);
window.ASCEND_VOICE={say,stop,controls,bind,change,isSpeaking:()=>speaking};
})();