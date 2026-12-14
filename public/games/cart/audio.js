import {CUES,THEMES} from './audio-patterns.js';
// Lightweight Web Audio scheduler. Schedule only at note boundaries instead of
// waking the main thread 33 times per second (notably costly on mobile Safari).
let context,master,timer=null,step=0,active=false,lastEffect=0,theme='shopping',nextBeat=0;
const pref=k=>{try{return localStorage.getItem(k)!=='off'}catch{return true}};
let music=pref('pip-cart-sound')&&pref('pip-cart-music')&&pref('pip-cart-sfx'),effects=music;
function save(){try{localStorage.setItem('pip-cart-music',music?'on':'off');localStorage.setItem('pip-cart-sfx',effects?'on':'off');localStorage.setItem('pip-cart-sound',music&&effects?'on':'off')}catch{}}
function note(freq,seconds,volume=.025,type='sine'){if(!context||context.state!=='running')return;const osc=context.createOscillator(),gain=context.createGain();osc.type=type;osc.frequency.value=freq;gain.gain.setValueAtTime(0,context.currentTime);gain.gain.linearRampToValueAtTime(volume,context.currentTime+.012);gain.gain.exponentialRampToValueAtTime(.0001,context.currentTime+seconds);osc.connect(gain);gain.connect(master);osc.start();osc.stop(context.currentTime+seconds+.01);osc.onended=()=>{osc.disconnect();gain.disconnect()}}
function scheduleMusic(){clearTimeout(timer);timer=null;if(!active||!music||document.hidden||!context||context.state!=='running')return;const composition=THEMES[theme],delay=Math.max(0,(nextBeat-context.currentTime)*1000);timer=setTimeout(()=>{if(!active||!music||document.hidden||context.state!=='running')return;const midi=composition.melody[step%16];note(440*2**((midi-69)/12),.22,.065,'triangle');if(step%4===0)note(composition.bass[step%16<8?0:1],.42,.07);step++;nextBeat=context.currentTime+composition.interval;scheduleMusic()},delay)}
export function unlockAudio(){try{context??=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});if(!master){master=context.createGain();master.gain.value=.65;master.connect(context.destination);context.onstatechange=()=>{if(context.state==='running'){if(!nextBeat)nextBeat=context.currentTime;scheduleMusic()}else{clearTimeout(timer);timer=null}}}if(context.state!=='running'){const resumed=context.resume();if(resumed?.then)resumed.then(()=>{if(!nextBeat)nextBeat=context.currentTime;scheduleMusic()}).catch(()=>{})}else scheduleMusic()}catch{}}
export function setAudioScene(value,nextTheme='shopping'){const changed=nextTheme!==theme,stateChanged=active!==value;if(changed){theme=nextTheme;step=0;nextBeat=context?.currentTime||0}if(stateChanged){active=value;if(!value){step=0;nextBeat=context?.currentTime||0}}if(changed||stateChanged)scheduleMusic()}
export function soundEffect(freq=660,duration=.09){if(!effects||document.hidden)return;const now=performance.now();if(now-lastEffect<55)return;lastEffect=now;if(!context||context.state!=='running'){unlockAudio();return}note(freq,Math.min(duration,.45),.09,'sine')}
export function audioCue(name){if(!effects||document.hidden)return;if(!context||context.state!=='running'){unlockAudio();return}for(const [hz,delay,duration,gain,wave] of CUES[name]||[])setTimeout(()=>{if(effects&&!document.hidden)note(hz,duration,gain,wave)},delay*1000)}
export function toggleMusic(){return toggleAllAudio()}
export function toggleEffects(){return toggleAllAudio()}
export function toggleAllAudio(){unlockAudio();music=effects=!(music&&effects);save();scheduleMusic();if(music&&context?.state==='running')note(880,.1,.055,'sine');return music}
export const audioPreferences=()=>({music,effects,theme});
addEventListener('pointerdown',unlockAudio,{passive:true});
addEventListener('touchend',unlockAudio,{passive:true});
addEventListener('keydown',unlockAudio);
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);timer=null;context?.suspend().catch(()=>{})}else if(context){context.resume().then(()=>{if(!nextBeat)nextBeat=context.currentTime;scheduleMusic()}).catch(()=>{})}});
