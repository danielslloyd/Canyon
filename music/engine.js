// Tell the game's tab button whether music is on.
const tell=on=>{if(parent!==window)parent.postMessage({playing:on},location.origin)};
// Audio engine. S is the live state; voices read it at note-on, buses follow sliders at once.
let S,AC=null,OUT=null,bus={},fx={},playing=false,anchor={t:0,b:9},nextAbs=0,timer=0,solo=null,onLoad=()=>{};
const mtof=n=>440*2**((n-69)/12),dB=v=>10**(v/20),cache={},kitBuf={},lvl={};
const clone=o=>JSON.parse(JSON.stringify(o));
const rnd=(()=>{let a=7;return()=>{a=a*16807%2147483647;return a/2147483647}})();
let NOISE=null;const noise=c=>{if(NOISE?.sampleRate===c.sampleRate)return NOISE;const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return NOISE=b};
const INS=id=>INST[id]||INST.sine;

async function load(file){return cache[file]??=(async()=>{
  const r=await fetch('gm/'+file+'.json');if(!r.ok)throw Error('HTTP '+r.status);
  const j=await r.json();
  return Promise.all(j.map(async([n,b,ls,le])=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return{n,ls,le,buf:await AC.decodeAudioData(u.buffer)}}))
})().then(z=>(cache[file].z=z)).catch(e=>{delete cache[file];throw e})}
const ready=i=>i.k!=='gm'||cache[i.file]?.z;
async function need(id){const i=INS(id);if(AC&&i.k==='gm'&&!ready(i)){onLoad(1,i.n);try{await load(i.file);onLoad(0)}catch(e){onLoad(-1,i.n)}}if(AC&&ready(i))await level(i)}

// Karplus-Strong string, cached per pitch
const ksc={};
function ks(c,i,n,tone){const key=[i.id,n,tone,c.sampleRate].join();if(ksc[key])return ksc[key];
  const sr=c.sampleRate,f=mtof(n),damp=Math.min(1,i.damp*2**(tone/60)),N=sr/f-.5,L=Math.floor(N),fr=N-L,len=Math.floor(sr*5),b=c.createBuffer(1,len,sr),d=b.getChannelData(0);
  let lp=0;const ex=[];for(let j=0;j<=L;j++){lp+=(Math.random()*2-1-lp)*damp;ex.push(lp)}const m=ex.reduce((a,v)=>a+v,0)/ex.length;
  const g=Math.pow(i.ring,Math.max(.2,1)),at=(j)=>j<0?0:d[j];
  for(let j=0;j<len;j++){if(j<=L)d[j]=ex[j]-m;else{const k=j-L;d[j]=g*.5*((1-fr)*(at(k)+at(k-1))+fr*(at(k-1)+at(k-2)))}}
  let pk=0;for(let j=0;j<len;j++)pk=Math.max(pk,Math.abs(d[j]));for(let j=0;j<len;j++)d[j]*=.8/(pk||1);
  const keys=Object.keys(ksc);if(keys.length>90)delete ksc[keys[0]];return ksc[key]=b}

// One note of one instrument into dest. p: part settings
function voice(c,i,n,t,dur,g,p,dest){
  const len=dur*p.length/100,gm=i.k==='gm',e=gm?[.003,0,1,i.f==='Piano'||i.f==='Guitar & plucked'||i.f==='Bass'?.25:i.f==='Bells & mallets'?.9:.18]:i.e;
  const A=e[0]+p.attack/1000,R=e[3]+p.release/1000,off=t+Math.max(len,Math.min(A,len+.15)),end=off+R*5+.05,out=c.createGain(),f=mtof(n),T=2**(p.tone/40),src=[];
  const dec=c.createGain(),env=out.gain;
  env.setValueAtTime(0,t);env.linearRampToValueAtTime(g,t+A);env.setValueAtTime(g,Math.max(off,t+A));env.setTargetAtTime(0,Math.max(off,t+A),R/1.2+.008);
  if(!gm&&e[2]<1)dec.gain.setTargetAtTime(e[2],t+e[0],e[1]);
  let body=dec;if(p.fade){body=c.createGain();body.gain.setTargetAtTime(.02,t+A,4/(1+p.fade/6));dec.connect(body)}
  body.connect(out).connect(dest);
  const det=[],vibAmt=p.vib||(i.vib?.[0]??0);
  const on=(s,base=0)=>{s.detune.value=base+p.tune;det.push(s.detune);src.push(s);return s};
  const uni=p.spread?[-p.spread,0,p.spread]:i.det?[-i.det,i.det]:[0],U=1/Math.sqrt(uni.length);
  let into=dec;
  if(i.fo){into=c.createGain();i.fo.forEach((q,j)=>{const b=c.createBiquadFilter(),h=c.createGain();b.type='bandpass';b.frequency.value=q*2**(p.tone/200);b.Q.value=[5,8,10][j];h.gain.value=[2.4,1.3,.35][j];into.connect(b).connect(h).connect(dec)})}
  else if(i.cut){into=c.createBiquadFilter();into.type='lowpass';into.Q.value=.3;const q=into.frequency,lo=Math.min(18000,i.cut*T),hi=Math.min(18000,(i.cut+(i.env||0))*T);q.setValueAtTime(hi,t);if(i.env)q.setTargetAtTime(lo,t+.005,i.edec);into.connect(dec)}
  if(gm&&p.tone){into=c.createBiquadFilter();into.type='highshelf';into.frequency.value=Math.max(900,f*1.6);into.gain.value=p.tone*.18;into.connect(dec)}
  for(const d of uni){const u=c.createGain();u.gain.value=U;u.connect(into);
    if(i.k==='sub'){const o=on(c.createOscillator(),d);o.type=i.w;o.frequency.value=f;o.connect(u)}
    else if(i.k==='add')for(const[r,a,dk]of i.p){if(f*r>17000)continue;const o=on(c.createOscillator(),d),h=c.createGain();o.frequency.value=f*r;h.gain.value=a*(r>1.1?T**Math.log2(r):1);if(dk&&dk<1)h.gain.setTargetAtTime(0,t+.005,e[1]*dk);o.connect(h).connect(u)}
    else if(i.k==='fm'){const o=on(c.createOscillator(),d),m=on(c.createOscillator(),d),x=c.createGain(),[r,ix,dk]=i.fm;o.frequency.value=f;m.frequency.value=f*r;x.gain.setValueAtTime(ix*T*f*r,t);if(dk)x.gain.setTargetAtTime(ix*T*f*r*.06,t,dk);m.connect(x).connect(o.frequency);o.connect(u);
      if(i.tick&&f*7<16000){const k=on(c.createOscillator(),d),h=c.createGain();k.frequency.value=f*7;h.gain.setValueAtTime(i.tick*.35*T,t);h.gain.setTargetAtTime(0,t,.05);k.connect(h).connect(u)}}
    else{const s=on(c.createBufferSource(),d);let at=p.skip/1000;
      if(gm){const z=cache[i.file].z.reduce((a,b)=>Math.abs(b.n-n)<Math.abs(a.n-n)?b:a);s.buffer=z.buf;s.playbackRate.value=2**((n-z.n)/12);if(z.ls&&z.le<=z.buf.duration){s.loop=true;s.loopStart=z.ls;s.loopEnd=z.le}}
      else s.buffer=ks(c,i,n,p.tone);
      s.off=at;s.connect(u)}}
  if(i.sub){const o=on(c.createOscillator()),h=c.createGain();o.frequency.value=f/2;h.gain.value=i.sub;o.connect(h).connect(dec)}
  const br=(i.br||0)+p.breath/50;
  if(br){const s=c.createBufferSource(),b=c.createBiquadFilter(),h=c.createGain();s.buffer=noise(c);s.loop=true;s.off=rnd()*1.5;b.type='bandpass';b.frequency.value=Math.min(f*1.5,9000);b.Q.value=i.br>1?9:2;h.gain.value=br*.35;s.connect(b).connect(h).connect(dec);src.push(s)}
  if(vibAmt){const l=c.createOscillator(),h=c.createGain();l.frequency.value=p.vib?p.vibr:i.vib[1];const dl=p.vib?p.vibd/1000:i.vib[2];h.gain.setValueAtTime(0,t);h.gain.setValueAtTime(0,t+dl);h.gain.linearRampToValueAtTime(vibAmt,t+dl+.35);l.connect(h);det.forEach(q=>h.connect(q));src.push(l)}
  if(p.wow&&fx.wow&&c===AC){const h=c.createGain();h.gain.value=p.wow;fx.wow.connect(h);det.forEach(q=>h.connect(q));src[0].wowG=h}
  src.forEach(s=>{s.off!=null?s.start(t,s.off):s.start(t);s.stop(end)});
  src[0].onended=()=>{out.disconnect();if(src[0].wowG)fx.wow.disconnect(src[0].wowG)}}

// Loudness match: render one test note per instrument, weight it roughly like the ear, and store a gain
async function level(i){return lvl[i.id]??=(async()=>{
  const sr=AC.sampleRate,oc=new OfflineAudioContext(1,Math.floor(sr*1.3),sr),hp=oc.createBiquadFilter(),sh=oc.createBiquadFilter();hp.type='highpass';hp.frequency.value=90;sh.type='highshelf';sh.frequency.value=1500;sh.gain.value=4;hp.connect(sh).connect(oc.destination);
  const n=i.f==='Bass'||/bass/.test(i.id)?40:72;voice(oc,i,n,.01,1.1,.3,DEF,hp);
  const d=(await oc.startRendering()).getChannelData(0);let best=1e-5;const w=Math.floor(sr*.3);
  for(let s=0;s+w<d.length;s+=w>>1){let q=0;for(let j=s;j<s+w;j++)q+=d[j]*d[j];best=Math.max(best,Math.sqrt(q/w))}
  let pk=0;for(const v of d)pk=Math.max(pk,Math.abs(v));
  return lvl[i.id].v=Math.min(.3*.085/best,.3*.45/pk,4)})()}
const gain=i=>lvl[i.id]?.v??.2;

const KEYS={real:{k:36,s:38,h:42},hands:{k:35,s:37,h:70}};
function drum(c,kit,w,t,g,p,dest){
  const o=c.createGain();o.connect(dest);const sk=2**(p.tune/1200+p.oct*.5);
  if(KEYS[kit]){const z=cache.drums?.z?.find(q=>q.n===KEYS[kit][w]);if(!z)return;const s=c.createBufferSource();s.buffer=z.buf;s.playbackRate.value=sk;o.gain.setValueAtTime(0,t);o.gain.linearRampToValueAtTime(g*{k:.5,s:.3,h:.2}[w],t+.002+p.attack/4000);o.gain.setTargetAtTime(0,t+.25*p.length/100,.12+p.release/3000);s.connect(o);s.start(t);s.stop(t+2);return}
  const dust=kit==='tight',D=p.length/100;
  if(w==='k'){const s=c.createOscillator();s.frequency.setValueAtTime(108*sk,t);s.frequency.setTargetAtTime(48*sk,t,.035);o.gain.setValueAtTime(0,t);o.gain.linearRampToValueAtTime(g*.5,t+.003);o.gain.setTargetAtTime(0,t+.01,.11*D);s.connect(o);s.start(t);s.stop(t+1.2);return}
  const s=c.createBufferSource(),a=c.createBiquadFilter(),b=c.createBiquadFilter();s.buffer=noise(c);a.type='highpass';b.type='lowpass';a.frequency.value=(w==='s'?(dust?500:300):(dust?5000:7000))*sk;b.frequency.value=Math.min(18000,(w==='s'?4600:dust?10000:14000)*sk);
  o.gain.setValueAtTime(0,t);o.gain.linearRampToValueAtTime(g*(w==='s'?.2:.11),t+.002+p.attack/4000);o.gain.setTargetAtTime(0,t+.005,(w==='s'?(dust?.07:.13):.028)*D);s.connect(a).connect(b).connect(o);s.start(t,rnd()*1.2);s.stop(t+1)}

const curve=d=>{const a=new Float32Array(1025),k=1+d/100*9;for(let j=0;j<1025;j++){const x=j/512-1;a[j]=Math.tanh(k*x)/Math.tanh(k)*(1/(1+d/100*1.2))}return a};
function makeBus(c){const b={in:c.createGain(),dr:c.createWaveShaper(),hp:c.createBiquadFilter(),warm:c.createBiquadFilter(),bite:c.createBiquadFilter(),lp:c.createBiquadFilter(),trem:c.createGain(),tl:c.createOscillator(),td:c.createGain(),dry:c.createGain(),c1:c.createDelay(.1),c2:c.createDelay(.1),cw:c.createGain(),cl:c.createOscillator(),cd:c.createGain(),cn:c.createGain(),pan:c.createStereoPanner(),vol:c.createGain(),an:c.createAnalyser(),ec:c.createGain(),rv:c.createGain()};
  b.hp.type='highpass';b.warm.type='lowshelf';b.warm.frequency.value=280;b.bite.type='peaking';b.bite.frequency.value=3200;b.bite.Q.value=.75;b.lp.type='lowpass';b.an.fftSize=2048;b.an.smoothingTimeConstant=.8;
  b.in.connect(b.dr).connect(b.hp).connect(b.warm).connect(b.bite).connect(b.lp).connect(b.trem);
  b.tl.connect(b.td).connect(b.trem.gain);b.trem.connect(b.dry).connect(b.pan);
  const mg=c.createChannelMerger(2);b.c1.delayTime.value=.017;b.c2.delayTime.value=.023;b.cl.frequency.value=.6;b.cd.gain.value=.0025;b.cn.gain.value=-1;b.cl.connect(b.cd);b.cd.connect(b.c1.delayTime);b.cd.connect(b.cn).connect(b.c2.delayTime);b.trem.connect(b.c1).connect(mg,0,0);b.trem.connect(b.c2).connect(mg,0,1);mg.connect(b.cw).connect(b.pan);
  b.pan.connect(b.vol);b.vol.connect(b.an);b.vol.connect(OUT.in);b.vol.connect(b.ec).connect(fx.ein);b.vol.connect(b.rv).connect(fx.rin);b.tl.start();b.cl.start();return b}
const set=(a,v)=>a.setTargetAtTime(v,AC.currentTime,.03);
let irKey='';
function apply(){if(!AC)return;const g=S.g;
  for(const n in PARTS){const p=S.parts[n],b=bus[n];if(b.dv!==p.drive){b.dv=p.drive;b.dr.curve=p.drive?curve(p.drive):null}
    set(b.hp.frequency,2**p.low);set(b.warm.gain,p.warm);set(b.bite.gain,p.bite);set(b.lp.frequency,2**p.bright);set(b.lp.Q,p.reso);set(b.td.gain,p.trem/200);set(b.trem.gain,1-p.trem/200);set(b.tl.frequency,p.tremr);set(b.dry.gain,1-p.chorus/250);set(b.cw.gain,p.chorus/130);set(b.pan.pan,p.pan/100);set(b.vol.gain,(solo?solo!==n:p.mute)?0:dB(p.vol));set(b.ec.gain,p.echo/100);set(b.rv.gain,(p.rev/100)**1.3*1.1)}
  set(fx.del.delayTime,Math.min(4.9,g.et*60/g.bpm));set(fx.fb.gain,g.fb/100);set(fx.elp.frequency,2**g.edark);set(fx.rlp.frequency,2**g.dark);set(OUT.vol.gain,dB(g.mvol));set(fx.air.gain,playing?g.air/100*.5:0);
  if(irKey!==g.room){irKey=g.room;const sr=AC.sampleRate,n=Math.floor(sr*Math.min(9,g.room*1.15)),ir=AC.createBuffer(2,n,sr);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let q=0;for(let j=0;j<n;j++){const x=j/sr;q+=((Math.random()*2-1)-q)*Math.max(.12,.75-x/g.room*.6);d[j]=q*Math.exp(-6.9*x/g.room)*Math.min(1,x/.012)}}fx.cv.buffer=ir}}
function init(){if(AC)return;AC=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'});const c=AC;
  OUT={in:c.createGain(),vol:c.createGain(),cmp:c.createDynamicsCompressor()};OUT.in.gain.value=1.6;OUT.cmp.threshold.value=-9;OUT.cmp.ratio.value=8;OUT.cmp.attack.value=.004;OUT.cmp.release.value=.2;OUT.in.connect(OUT.vol).connect(OUT.cmp).connect(c.destination);
  fx={ein:c.createGain(),del:c.createDelay(5),fb:c.createGain(),elp:c.createBiquadFilter(),rin:c.createGain(),rlp:c.createBiquadFilter(),cv:c.createConvolver(),wow:c.createOscillator(),air:c.createGain()};
  fx.ein.connect(fx.del).connect(fx.elp).connect(fx.fb).connect(fx.del);fx.elp.connect(OUT.in);const er=c.createGain();er.gain.value=.3;fx.elp.connect(er).connect(fx.rin);
  fx.rin.connect(fx.rlp).connect(fx.cv).connect(OUT.in);fx.wow.frequency.value=.55;fx.wow.start();
  const cb=c.createBuffer(2,c.sampleRate*7,c.sampleRate);for(let ch=0;ch<2;ch++){const d=cb.getChannelData(ch);for(let j=0;j<d.length;j++)d[j]=(Math.random()*2-1)*.0025;for(let k=0;k<45;k++){const a=Math.floor(Math.random()*(d.length-60)),v=(Math.random()*2-1)*.12;for(let j=0;j<50;j++)d[a+j]+=v*Math.exp(-j/8)*(j%2?-1:1)}}
  const cs=c.createBufferSource();cs.buffer=cb;cs.loop=true;cs.connect(fx.air).connect(OUT.in);cs.start();
  for(const n in PARTS)bus[n]=makeBus(c);apply()}

// Every event in a bar: [beat, beats long, part, note or drum, loudness]
function barEvents(b){const a=[],c=CH[b],up=c.length<3?[c[0],c[1],c[1]]:c,late=S.crh==='hold'?0:1;
  MEL.forEach(([t,d,n])=>{if(t>=b*3&&t<b*3+3)a.push([t,d,'melody',n,1])});
  c.forEach((n,j)=>a.push([b*3+late+(S.crh==='roll'?j*.05:0),late?2:3,'chords',n,.6]));
  for(let j=0;j<6;j++){a.push([b*3+j/2,.5,'arp',up[j%3]+12,j%2?.7:.9]);}
  if(S.parts.bass.inst==='pulsebass'){for(let j=0;j<6;j++)a.push([b*3+j/2,.42,'bass',BA[b],j%2?.75:1])}else a.push([b*3,2.8,'bass',BA[b],1]);
  if(b>=2&&b<20){const d=(t,w,g)=>a.push([b*3+t,0,'drums',w,g]);
    if(S.dr==='syn'){d(0,'k',1);d(2,'s',1);for(let j=0;j<6;j++)d(j/2,'h',j%2?.5:.8)}
    else if(S.dr==='lofi'){d(0,'k',1);if(b%2)d(1.6,'k',.5);d(2.02,'s',1);for(let j=0;j<6;j++)d((j>>1)+(j%2?.6:0),'h',j%2?.6:.9)}
    else{if(b%2===0)d(0,'k',.7);d(1,'h',.6);d(2,'h',.8);if(b%4===3)d(2,'s',.5)}}
  return a.sort((x,y)=>x[0]-y[0])}
const range=()=>(S.loop||'0,21').split(',').map(v=>v*3),beatNow=()=>anchor.b+(AC.currentTime-anchor.t)*S.g.bpm/60;
function fire([,d,part,n,g],t){const p=S.parts[part];if(solo?solo!==part:p.mute)return;const sp=60/S.g.bpm;
  t=Math.max(AC.currentTime+.005,t+(p.human?rnd()*p.human/1000:0));g*=1-p.accent/100*rnd()*.7;const dst=bus[part].in;
  if(part==='drums')return drum(AC,p.inst,n,t,g,p,dst);
  const go=(id,oc,amt,dl)=>{const i=INS(id);if(amt>0&&ready(i))voice(AC,i,n+S.g.key+12*oc,t+dl,d*sp,g*amt*gain(i),p,dst)};
  const m=p.mix/100;go(p.inst,p.oct,Math.cos(m*Math.PI/2),0);go(p.layer,p.oct+p.loct,Math.sin(m*Math.PI/2),p.ldel/1000)}
function tick(){if(!playing)return;const[a,b]=range(),L=b-a,bps=S.g.bpm/60,until=beatNow()+(document.hidden?1.6:.22)*bps;
  while(nextAbs<until){const bar=Math.floor(nextAbs/3+1e-6),mod=((bar*3%L)+L)%L,src=(a+mod)/3;   // schedule in half-beat slices
    for(const e of barEvents(src)){const abs=bar*3+e[0]-src*3;if(abs>=nextAbs-1e-6&&abs<nextAbs+.25-1e-6)fire(e,anchor.t+(abs-anchor.b)/bps)}nextAbs+=.25}}
function tempo(v){if(playing){const b=beatNow();anchor={t:AC.currentTime,b};}S.g.bpm=v}
function seek(beat){const[a,b]=range();let r=beat-a;if(r<0||r>=b-a)r=0;if(AC&&playing){anchor={t:AC.currentTime+.06,b:r};nextAbs=Math.floor(r*4)/4}else anchor={t:0,b:r}}
const pos=()=>{const[a,b]=range(),L=b-a,x=playing?Math.max(0,beatNow()):anchor.b;return a+((x%L)+L)%L};
const needAll=()=>Promise.all(Object.entries(S.parts).flatMap(([n,p])=>n==='drums'?(KEYS[p.inst]&&!cache.drums?[load('drums').catch(()=>onLoad(-1,'drum kit'))]:[]):[need(p.inst),p.mix?need(p.layer):0]));
async function start(){init();AC.resume();await needAll();const r=anchor.b;playing=true;anchor={t:AC.currentTime+.12,b:r};nextAbs=Math.ceil(r*4-1e-6)/4;clearInterval(timer);timer=setInterval(tick,40);apply();tick();tell(true)}
function stop(){const[a]=range();anchor={t:0,b:pos()-a};playing=false;clearInterval(timer);apply();tell(false)}
