/* Synthesized SFX and music for the Pip maze (no audio files needed except the optional boost loop).
 * Reliability notes (sounds used to cut out on iPhone):
 * - iOS only unlocks Web Audio inside a user gesture, and suspends/"interrupts" the context after calls,
 *   notifications or route changes. unlock() runs synchronously in every gesture and plays a silent buffer;
 *   cues issued while the context is not running retry resume() instead of being dropped forever.
 * - A failed boost-loop download no longer disables every sound (it used to set enabled=false).
 * - Burst limiting is time-based, so a voice whose onended never fires can no longer block later cues.
 * - Web Audio follows the iPhone ring/silent switch: with the switch on silent there is no game sound. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else root.MazeSound=factory})(typeof window==='undefined'?globalThis:window,function(createContext,loadAudio){
'use strict';
 let ctx=null,master=null,enabled=false,muted=false,loop=null,visible=true,boostBuffer=null,loadPromise=null,pending=null;
 const live=new Set(); // {nodes:Set,end:number}
 loadAudio=loadAudio||async function(context){const response=await fetch('./assets/boost-loop.mp3');if(!response.ok)throw Error('Unable to load boost sound');return context.decodeAudioData(await response.arrayBuffer())};
 const running=()=>Boolean(ctx&&ctx.state==='running');
 // iOS can leave the context 'suspended' or 'interrupted'; only a resume() inside a user gesture brings it back.

 function ensureContext(){
  if(ctx)return true;
  try{
   ctx=createContext();
   const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(ctx.destination);
   master=ctx.createGain();master.gain.value=1.8;master.connect(comp); // louder on phone speakers; the compressor keeps peaks clean
   ctx.onstatechange=()=>{if(!running())stopLoop();else if(musicOn&&mGain){mNext=Math.max(mNext,ctx.currentTime+.1)}else if(musicWanted)startMusic();if(running()&&pending){const p=pending;pending=null;if(performance.now()-p.at<350)cue(p.type)}};
   return true;
  }catch(_){ctx=null;return false}
 }
 function loadBoost(){
  if(boostBuffer||loadPromise||!ctx)return;
  loadPromise=loadAudio(ctx).then(b=>{boostBuffer=b}).catch(()=>{}).finally(()=>{loadPromise=null});
 }
 // Must be called synchronously from a user gesture (pointerdown/pointerup/keydown).
 function unlock(){
  if(muted)return;
  enabled=true;
  if(!ensureContext())return;
  if(ctx.state!=='running'){try{const r=ctx.resume();if(r&&r.catch)r.catch(()=>{})}catch(_){}}
  try{const b=ctx.createBuffer(1,1,22050),s=ctx.createBufferSource();s.buffer=b;s.connect(ctx.destination);s.start(0)}catch(_){}
  loadBoost();
  if(musicWanted&&!mGain)startMusic();
 }
 async function setEnabled(value){if(!value){enabled=false;stopLoop();stopShots();return}unlock()}

 function stopLoop(){if(!loop)return;const old=loop;loop=null;try{const t=ctx.currentTime;old.gain.gain.cancelScheduledValues(t);old.gain.gain.setValueAtTime(old.gain.gain.value,t);if(running()){old.gain.gain.linearRampToValueAtTime(0,t+.06);old.source.stop(t+.07)}else{old.gain.gain.setValueAtTime(0,t);old.source.stop(t)}}catch(_){}old.source.onended=()=>{old.source.disconnect();old.gain.disconnect()}}
 function stopShots(){for(const g of live)for(const n of g.nodes){try{n.stop()}catch(_){}}live.clear();pending=null}
 function sync(active){boostDuck(Boolean(active)&&!muted);if(muted||!enabled||!visible||!running()||!active){stopLoop();return}if(loop||!boostBuffer)return;const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=boostBuffer;source.loop=true;source.connect(gain);gain.connect(master);gain.gain.setValueAtTime(0,ctx.currentTime);gain.gain.linearRampToValueAtTime(.20,ctx.currentTime+.08);source.start();loop={source,gain}}

 // Layered little sounds. One group per cue; at most 4 overlapping pickup bursts.
 function cue(type){
  if(muted||!enabled||!visible||!ctx)return;
  if(!running()){pending={type,at:performance.now()};try{const r=ctx.resume();if(r&&r.catch)r.catch(()=>{})}catch(_){}return}
  const t=ctx.currentTime;
  for(const g of live)if(g.end<t)live.delete(g);
  if(type!=='celebrate'&&live.size>=4)return;
  const group={nodes:new Set(),end:t};live.add(group);
  duck(t);
  function out(node,volume,start,length,attack=.008){
   const gain=ctx.createGain(),at=t+start;node.connect(gain);gain.connect(master);
   gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(volume,at+attack);
   gain.gain.exponentialRampToValueAtTime(.0001,at+length);
   group.end=Math.max(group.end,at+length+.05);return gain;
  }
  function voice(source,start,length,volume,attack){
   out(source,volume,start,length,attack);group.nodes.add(source);
   source.onended=()=>{group.nodes.delete(source);try{source.disconnect()}catch(_){}};
   source.start(t+start);source.stop(t+start+length+.02);
  }
  function tone(frequency,start,length,volume,wave='sine',end=frequency,attack){
   const o=ctx.createOscillator();o.type=wave;o.frequency.setValueAtTime(frequency,t+start);
   if(end!==frequency)o.frequency.exponentialRampToValueAtTime(end,t+start+length*.8);voice(o,start,length,volume,attack);
  }
  function noise(start,length,volume,hp=0){
   const source=ctx.createBufferSource(),size=Math.max(1,Math.floor(ctx.sampleRate*length));
   const buffer=ctx.createBuffer(1,size,ctx.sampleRate),data=buffer.getChannelData(0);
   for(let i=0;i<size;i++)data[i]=(Math.random()*2-1)*(1-i/size);
   source.buffer=buffer;
   if(hp){const f=ctx.createBiquadFilter();f.type='highpass';f.frequency.value=hp;source.connect(f);out(f,volume,start,length);group.nodes.add(source);source.start(t+start);source.stop(t+start+length+.02)}
   else voice(source,start,length,volume);
  }
  if(type==='gift'){
   // A soft tissue-paper burst followed by a bright, three-note music-box flourish.
   noise(0,.12,.075);tone(1046.5,.025,.32,.055);tone(1318.5,.10,.32,.05);tone(1568,.18,.34,.045);
  }else if(type==='balloon'){
   // A short pop with a springy whistle lift, not a sustained alarm.
   noise(0,.065,.14);tone(185,0,.13,.09,'triangle',75);tone(440,.045,.27,.055,'triangle',740);
  }else if(type==='extension'){
   tone(392,0,.24,.06,'triangle',523.25);tone(587.33,.10,.24,.035,'sine',659.25);
  }else if(type==='flag'){
   // A flutter and a pair of delicate bell notes.
   noise(0,.09,.035);tone(1318.5,.025,.28,.055);tone(1760,.13,.32,.045);
  }else if(/^tick[1-5]$/.test(type)){
   // Route preview countdown: a soft wood tick plus a music-box note that climbs toward the start.
   const n=+type[4],f=[0,1046.5,987.77,880,783.99,698.46][n];
   noise(0,.03,.045,2500);tone(f,0,.22,n===1?.075:.06,'triangle');tone(f*2,.005,.1,.02);
  }else if(type==='go'){
   // Preview over, play: a quick bright upward chime with a sparkle.
   tone(1046.5,0,.22,.07,'triangle');tone(1318.5,.07,.24,.06,'triangle');tone(1568,.14,.4,.065,'triangle');noise(.12,.3,.025,5000);
  }else if(type==='celebrate'){
   // Arrival at the goal (~2.4 s): confetti pop, horn blast, a rising fanfare, a held major
   // chord and bell sparkles.
   noise(0,.18,.16);noise(.02,.9,.05,3000);
   tone(330,.05,.42,.07,'sawtooth',494);tone(332,.05,.42,.045,'square',496);
   const fan=[[523.25,.32],[659.25,.44],[783.99,.56],[1046.5,.70]];
   for(const [f,at] of fan)tone(f,at,.34,.07,'triangle');
   for(const f of [523.25,659.25,783.99,1046.5])tone(f,.86,1.5,.045,'triangle',f,.03);
   tone(261.63,.86,1.5,.05,'sine',261.63,.03);
   [2093,2637,3136,2637,3520,3136].forEach((f,i)=>tone(f,1.0+i*.14,.4,.022));
   noise(1.05,.7,.03,6000);
  }
 }

 function setMuted(value){muted=Boolean(value);if(muted){stopLoop();stopShots();stopMusic()}}

 /* ---------- Background music an original pentatonic 6/8 loop.
  * One plucked voice over a light drum pattern: DUM . tak DUM tak (tak).
  * Sits under the effects, nearly silent during the balloon boost, follows the sound button, pauses with the game. */
 const NOTE={C5:523.25,D5:587.33,E5:659.25,G5:783.99,A5:880};
 // durations in eighth notes; each bar is 6 eighths (6/8)
 const SONG=[['E5',2],['G5',1],['E5',1],['D5',2],['C5',2],['D5',2],['E5',2],['G5',2],['A5',1],['G5',1],['E5',2],['D5',3],['C5',3],[null,6]];
 const DRUM=['dum',null,'tak','dum','tak','tak2']; // per eighth of a 6/8 bar
 const EIGHTH=60/(132*3)*1.5*1.0, MUSIC_LEVEL=.6; // ≈0.23 s per eighth (dotted quarter ≈ 88 bpm)
 let musicOn=false,musicWanted=false,mGain=null,mTimer=0,mNext=0,mIdx=0,mLeft=0,mEighth=0,boostDucked=false;
 function pluck(freq,at,len,vol,dest){
  const g=ctx.createGain(),f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(freq*7,at);f.frequency.exponentialRampToValueAtTime(freq*2.2,at+len*.6);
  g.connect(dest);f.connect(g);g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(vol,at+.004);g.gain.exponentialRampToValueAtTime(.0001,at+len);
  for(const [mul,amp,type,det] of [[1,1,'triangle',0],[1,.35,'sawtooth',4],[2,.18,'sine',0]]){const o=ctx.createOscillator(),og=ctx.createGain();o.type=type;o.frequency.value=freq*mul;o.detune.value=det;og.gain.value=amp;o.connect(og);og.connect(f);o.start(at);o.stop(at+len+.05)}
 }
 function drum(kind,at,dest){
  if(kind==='dum'){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(150,at);o.frequency.exponentialRampToValueAtTime(58,at+.16);g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(.16,at+.005);g.gain.exponentialRampToValueAtTime(.0001,at+.28);o.connect(g);g.connect(dest);o.start(at);o.stop(at+.3);return}
  const len=kind==='tak'?.07:.05,size=Math.max(1,Math.floor(ctx.sampleRate*len)),buf=ctx.createBuffer(1,size,ctx.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<size;i++)d[i]=(Math.random()*2-1)*(1-i/size)**2;
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=buf;f.type='bandpass';f.frequency.value=kind==='tak'?2400:3200;f.Q.value=1.4;
  g.gain.value=kind==='tak'?.11:.05;src.connect(f);f.connect(g);g.connect(dest);src.start(at);src.stop(at+len+.02);
 }
 function scheduleMusic(){
  if(!musicOn||!running()||!mGain)return;
  while(mNext<ctx.currentTime+.45){
   if(mLeft<=0){const [n,len]=SONG[mIdx];mLeft=len;
    if(n){const dur=len*EIGHTH;pluck(NOTE[n],mNext,Math.min(1.2,dur+.25),.075,mGain);
     // roll on long notes: soft re-strikes every eighth
     for(let r=1;r<len;r++)pluck(NOTE[n],mNext+r*EIGHTH,.35,.03,mGain)}
    mIdx=(mIdx+1)%SONG.length;if(mIdx===0)mEighth=0}
   if(mEighth>=2){const k=DRUM[(mEighth-2)%6];if(k)drum(k,mNext,mGain)}
   mNext+=EIGHTH;mLeft--;mEighth++;
  }
 }
 function startMusic(){
  if(musicOn&&mGain)return;
  if(muted||!enabled||!visible||!ensureContext()||!running())return;
  musicOn=true;mGain=ctx.createGain();mGain.gain.setValueAtTime(.0001,ctx.currentTime);mGain.gain.linearRampToValueAtTime(boostDucked?MUSIC_LEVEL*.03:MUSIC_LEVEL,ctx.currentTime+1.2);mGain.connect(master);
  mNext=ctx.currentTime+.15;mIdx=0;mLeft=0;mEighth=0;scheduleMusic();clearInterval(mTimer);mTimer=setInterval(scheduleMusic,100);
 }
 function stopMusic(){
  musicOn=false;clearInterval(mTimer);mTimer=0;if(!mGain)return;const g=mGain;mGain=null;
  try{const t=ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(.0001,t+.35);setTimeout(()=>{try{g.disconnect()}catch(_){}},600)}catch(_){}
 }
 function music(on){musicWanted=Boolean(on);if(on)startMusic();else stopMusic()}
 const level=()=>boostDucked?MUSIC_LEVEL*.03:MUSIC_LEVEL;
 function duck(t){if(!mGain)return;try{mGain.gain.cancelScheduledValues(t);mGain.gain.setTargetAtTime(Math.min(level(),MUSIC_LEVEL*.35),t,.03);mGain.gain.setTargetAtTime(level(),t+.45,.25)}catch(_){}}
 // Balloon boost: the music almost disappears under the boost sound, then comes back.
 function boostDuck(on){if(boostDucked===on)return;boostDucked=on;if(!mGain||!ctx)return;try{const t=ctx.currentTime;mGain.gain.cancelScheduledValues(t);mGain.gain.setTargetAtTime(level(),t,on?.06:.4)}catch(_){}}

 function setVisible(value){visible=value;if(!value){stopLoop();stopShots();stopMusic()}}
 function reset(){stopLoop();stopShots();stopMusic()}
 return {setEnabled,unlock,sync,cue,music,setVisible,setMuted,reset,get enabled(){return enabled},get muted(){return muted},get ready(){return running()}};
});
