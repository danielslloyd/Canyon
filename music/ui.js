{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
let part='melody',slot='main',fam='Soft picks',hist=[],hi=-1,ab='A',other=null,fav=[],hT=0,busy=false;
const first=()=>{const s=BAND.Synthwave();s.parts.melody=P('s73',MELP['Soft flute'][1]);s.loop='0,21';return s};
// Accept only known fields and in-range numbers, so pasted or old saved settings cannot break the page
function clean(o){const s=first();if(!o||typeof o!=='object')return s;const num=(v,k)=>Number.isFinite(v)?Math.min(k[3],Math.max(k[2],v)):null;
  for(const k of GK){const v=num(o.g?.[k[0]],k);if(v!=null)s.g[k[0]]=v}
  for(const n in PARTS){const q=o.parts?.[n];if(!q)continue;const t=s.parts[n]=P(s.parts[n].inst);for(const k of K){const v=num(q[k[0]],k);if(v!=null)t[k[0]]=v}const set=n==='drums'?KITS:INST;if(Object.hasOwn(set,q.inst))t.inst=q.inst;if(Object.hasOwn(INST,q.layer))t.layer=q.layer;t.mute=!!q.mute}
  for(const id of['loop','crh','dr'])if([...$(id).options].some(x=>x.value===o[id]))s[id]=o[id];return s}
// Short form: only what differs from the defaults
function pack(){const o={g:{},parts:{},crh:S.crh,dr:S.dr,loop:S.loop};for(const k in S.g)if(S.g[k]!==GDEF[k])o.g[k]=S.g[k];for(const n in S.parts){const p=S.parts[n],q=o.parts[n]={inst:p.inst};if(p.mix)q.layer=p.layer;if(p.mute)q.mute=true;for(const k in DEF)if(p[k]!==DEF[k])q[k]=p[k]}return o}
const say=t=>$('stat').textContent=t;
onLoad=(s,n)=>{busy=s===1;say(s===1?'Loading '+n+'…':s<0?'Could not load '+n+'. Tap it to try again.':playing?'Playing':'Ready')};
const save=()=>{try{localStorage.gymno=JSON.stringify({s:S,fav,other,ab})}catch{}};
function push(){clearTimeout(hT);const j=JSON.stringify(S);if(hist[hi]===j)return;hist=hist.slice(0,hi+1).concat(j).slice(-80);hi=hist.length-1;hb();save()}
const later=()=>{clearTimeout(hT);hT=setTimeout(push,350)};
const hb=()=>{$('undo').disabled=hi<1;$('redo').disabled=hi>=hist.length-1};
const flush=()=>{if(hT){clearTimeout(hT);push()}};
function swap(s){if(playing){const x=beatNow(),len=S.loop;S=s;anchor={t:AC.currentTime,b:x};if(len!==s.loop)seek(0)}else S=s;apply();draw();if(AC)needAll()}
const cur=()=>S.parts[part],lib=()=>part==='drums'?KITS:INST,key=()=>slot==='main'||part==='drums'?'inst':'layer';
function shown(){const q=$('q').value.trim().toLowerCase(),L=lib(),all=Object.values(L);if(part==='drums')return all;if(q)return all.filter(i=>(i.n+' '+i.f).toLowerCase().includes(q));
  return fam==='All'?all:fam==='Soft picks'?SOFT.map(k=>L[k]):fam==='Favourites'?fav.map(k=>L[k]).filter(Boolean):all.filter(i=>i.f===fam)}
function pick(id){const p=cur();p[key()]=id;if(key()==='layer'&&!p.mix){p.mix=40}apply();draw();push();if(AC)part==='drums'?needAll():need(id)}
function step(d){const l=shown().map(i=>i.id);if(!l.length)return;const a=l.indexOf(cur()[key()]);pick(l[a<0?0:(a+d+l.length)%l.length])}
const knob=(k,v,g)=>`<label class="k" for="${g+k[0]}"><span>${k[1]}</span><output id="o${g+k[0]}">${k[6](v)}</output><input type="range" id="${g+k[0]}" min="${k[2]}" max="${k[3]}" step="${k[4]}" value="${v}"></label>`;
function list(){const L=shown(),id=cur()[key()];$('list').innerHTML=L.map(i=>`<div><button class="i" data-i="${i.id}" aria-pressed="${i.id===id}">${esc(i.n)}</button><button class="s" data-s="${i.id}" aria-pressed="${fav.includes(i.id)}" aria-label="Favourite ${esc(i.n)}">${fav.includes(i.id)?'★':'☆'}</button></div>`).join('')||'<p class="dim">'+(fam==='Favourites'&&!$('q').value?'Tap a star to keep an instrument here.':'No instrument matches that search.')+'</p>'}
function draw(){const p=cur(),dr=part==='drums';
  $('parts').innerHTML=Object.entries(PARTS).map(([k,n])=>{const q=S.parts[k];return`<button role="tab" data-p="${k}" aria-selected="${k===part}">${n}<small>${q.mute?'Muted':esc((k==='drums'?KITS:INST)[q.inst].n)}</small></button>`}).join('');
  $('nm').textContent=lib()[p.inst].n+(!dr&&p.mix?' + '+INST[p.layer].n:'');
  $('mute').setAttribute('aria-pressed',p.mute);$('solo').setAttribute('aria-pressed',!!solo);$('solo').textContent='Solo '+PARTS[part].toLowerCase();
  $('tA').setAttribute('aria-pressed',slot==='main'||dr);$('tB').setAttribute('aria-pressed',slot!=='main'&&!dr);$('tB').disabled=dr;$('q').disabled=dr;
  const F=dr?['Drum kits']:['Soft picks','Favourites','All','Synth',...Object.keys(GM)];$('fam').innerHTML=F.map(f=>`<button data-f="${esc(f)}" aria-pressed="${dr||f===fam}">${esc(f)}</button>`).join('');
  list();
  const gs=[...new Set(K.map(k=>k[7]))].filter(g=>!dr||g!=='Blend layer'),no=dr?['tone','breath','skip','fade','vib','vibr','vibd','spread','wow']:[];
  $('knobs').innerHTML=gs.map(g=>`<div><h3>${g}</h3>${K.filter(k=>k[7]===g&&!no.includes(k[0])).map(k=>knob(k,p[k[0]],'p-')).join('')}</div>`).join('');
  const n=Math.ceil(GK.length/3);$('gk').innerHTML=[0,1,2].map(j=>`<div>${GK.slice(j*n,j*n+n).map(k=>knob(k,S.g[k[0]],'g-')).join('')}</div>`).join('');
  for(const i of['loop','crh','dr'])$(i).value=S[i];$('ab').textContent='Version '+ab;$('abc').textContent='Copy to '+(ab==='A'?'B':'A');$('code').value=JSON.stringify(pack())}
const slide=(box,tab,pre)=>$(box).addEventListener('input',e=>{const id=e.target.id.slice(2),k=tab.find(x=>x[0]===id);if(!k)return;const v=+e.target.value;$('o'+e.target.id).textContent=k[6](v);if(id==='bpm')tempo(v);else(pre==='p'?cur():S.g)[id]=v;apply();if(id==='mix'&&v&&AC)need(cur().layer);if(id==='mix')$('nm').textContent=INST[cur().inst].n+(v?' + '+INST[cur().layer].n:'');$('code').value=JSON.stringify(pack());later()});
slide('knobs',K,'p');slide('gk',GK,'g');
// Double-click a slider to put it back
for(const b of['knobs','gk'])$(b).addEventListener('dblclick',e=>{const k=(b==='gk'?GK:K).find(x=>x[0]===e.target.id?.slice(2));if(k){e.target.value=k[5];e.target.dispatchEvent(new Event('input',{bubbles:true}))}});
$('mp').innerHTML=Object.keys(MELP).map(n=>`<button data-n="${esc(n)}">${esc(n)}</button>`).join('');$('bp').innerHTML=Object.keys(BAND).map(n=>`<button data-n="${esc(n)}">${esc(n)}</button>`).join('');
const clk=(id,f)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(b)f(b.dataset,b)});
clk('mp',d=>{flush();const[i,o]=MELP[d.n];part='melody';slot='main';if(solo)solo=part;S.parts.melody=P(i,o);apply();draw();push();if(AC)needAll();else go()});
clk('bp',d=>{flush();const s=BAND[d.n]();s.loop=S.loop;solo=null;swap(s);push();if(!playing)go()});
clk('parts',d=>{part=d.p;if(solo)solo=part;slot='main';apply();draw();$('parts').querySelector(`[data-p=${part}]`).focus({preventScroll:true})});
clk('fam',d=>{fam=d.f;$('q').value='';const x=$('fam').scrollLeft;draw();$('fam').scrollLeft=x});
clk('list',d=>{const y=$('list').scrollTop,x=$('fam').scrollLeft;if(d.s){fav=fav.includes(d.s)?fav.filter(k=>k!==d.s):[...fav,d.s];save();list()}else{pick(d.i);if(!playing)go()}$('list').scrollTop=y;$('fam').scrollLeft=x});
$('q').addEventListener('input',list);
$('tA').onclick=()=>{slot='main';draw()};$('tB').onclick=()=>{slot='layer';draw()};
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('rnd').onclick=()=>{if(part==='drums')return step(1);const a=Object.keys(INST).filter(k=>!['s55','s30','s101'].includes(k));pick(a[Math.floor(Math.random()*a.length)])};
$('rst').onclick=()=>{const p=cur();S.parts[part]=P(p.inst,{layer:p.layer,mute:p.mute,vol:BAND.Synthwave().parts[part].vol});apply();draw();push()};
$('mute').onclick=()=>{cur().mute=!cur().mute;apply();draw();push();if(AC)needAll()};
$('solo').onclick=()=>{solo=solo?null:part;apply();draw()};
async function go(){if(busy&&!AC)return;say('Loading sounds…');$('play').textContent='Stop';try{await start();say('Playing')}catch(e){$('play').textContent='Play';say('Audio could not start: '+e.message)}}
$('play').onclick=()=>{if(playing){stop();$('play').textContent='Play';say('Stopped')}else go()};
$('undo').onclick=()=>{flush();if(hi>0){swap(JSON.parse(hist[--hi]));hb();save()}};$('redo').onclick=()=>{if(hi<hist.length-1){swap(JSON.parse(hist[++hi]));hb();save()}};
$('ab').onclick=()=>{flush();const o=other||clone(S);other=clone(S);ab=ab==='A'?'B':'A';swap(o);push()};
$('abc').onclick=()=>{other=clone(S);save();say('Copied to version '+(ab==='A'?'B':'A'))};
for(const i of['loop','crh','dr'])$(i).onchange=e=>{const p=pos();S[i]=e.target.value;if(i==='loop')seek(p);push();$('code').value=JSON.stringify(pack())};
$('cp').onclick=async()=>{const t=JSON.stringify(pack());$('code').value=t;try{await navigator.clipboard.writeText(t);say('Settings copied')}catch{$('code').select();say('Select the text below and copy it')}};
$('ld').onclick=()=>{let o;try{o=JSON.parse($('code').value)}catch{return say('That text is not valid settings')}flush();swap(clean(o));push();say('Settings loaded')};
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY/.test(e.target.tagName))return;if(e.key===' '){e.preventDefault();$('play').click()}});
document.querySelector('details').addEventListener('toggle',async()=>{if(!$('lic').textContent)try{$('lic').textContent=await(await fetch('gm/NOTICES.txt')).text()}catch{$('lic').textContent='The full notice could not load.'}});
// Canyon of notes: chords are strata, melody is the bright line above
const cv=$('roll'),sp=$('spec');let W=0,H=0,bg=null;
function paint(){const d=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;sp.width=sp.clientWidth*d;sp.height=sp.clientHeight*d;
  bg=document.createElement('canvas');bg.width=cv.width;bg.height=cv.height;const c=bg.getContext('2d');c.scale(d,d);const x=b=>b/63*W;
  c.fillStyle='#ffd9a0';c.beginPath();c.arc(W*.8,H*.3,H*.15,0,7);c.fill();
  ['#d9605f','#b2445a','#8c3352','#632542','#2b1020'].forEach((col,j)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,H);for(let b=0;b<21;b++){const ch=CH[b],n=j<3?ch[Math.max(0,ch.length-1-j)]:BA[b]+(j===3?14:3),y=H*(.98-(n-38)/34*.5)+(j===4?H*.02:0);c.lineTo(x(b*3)+(b?4:0),y);c.lineTo(x(b*3+3)-(b<20?4:0),y)}c.lineTo(W,H);c.fill()});}
const yM=n=>H*(.47-(n-64)/17*.38);
function frame(){if(!cv.clientWidth||!bg?.width)return requestAnimationFrame(frame);const d=cv.width/W||1,c=cv.getContext('2d'),q=pos(),x=b=>b/63*W;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);if(bg)c.drawImage(bg,0,0);c.scale(d,d);
  const[a,b]=range();MEL.forEach(([t,l,n])=>{const on=q>=t&&q<t+l;c.fillStyle=on?'#ffffff':t>=a&&t<b?'#3a1230':'#3a123066';c.beginPath();c.roundRect(x(t)+1,yM(n)-(on?6:4),Math.max(4,x(l)-2),on?12:8,5);c.fill()});
  c.fillStyle='#2b102099';if(a)c.fillRect(0,0,x(a),H);if(b<63)c.fillRect(x(b),0,W,H);c.fillStyle='#63dccb';c.fillRect(x(q)-1.5,0,3,H);
  if(AC&&playing){const s=sp.getContext('2d'),w=sp.width,h=sp.height,an=bus[part].an,f=new Uint8Array(an.frequencyBinCount),xf=z=>Math.log2(z/60)/Math.log2(14000/60)*w;an.getByteFrequencyData(f);base(s,w,h,xf);s.fillStyle='#ff9b62';s.beginPath();s.moveTo(0,h);for(let k=1;k<f.length;k++){const z=k*AC.sampleRate/2048;if(z>14000)break;if(z>=60)s.lineTo(xf(z),h-f[k]/255*h*.95)}s.lineTo(w,h);s.fill()}
  if(playing||cv.dirty){cv.dirty=0}requestAnimationFrame(frame)}
function base(s,w,h,xf){s.clearRect(0,0,w,h);s.fillStyle='#43192f';s.fillRect(0,0,w,h);s.fillStyle='#8c3352';s.fillRect(xf(2000),0,xf(5000)-xf(2000),h)}
const idle=()=>{const w=sp.width,h=sp.height;base(sp.getContext('2d'),w,h,z=>Math.log2(z/60)/Math.log2(14000/60)*w)};
const ro=new ResizeObserver(()=>{if(cv.clientWidth&&sp.clientWidth){paint();idle()}});ro.observe(cv);ro.observe(sp);
cv.addEventListener('click',e=>{const r=cv.getBoundingClientRect(),b=Math.floor((e.clientX-r.left)/r.width*21)*3,[lo,hi2]=range();if(b<lo||b>=hi2){S.loop='0,21';$('loop').value='0,21';push()}seek(b)});
document.addEventListener('visibilitychange',()=>{if(playing)tick()});
function boot(d){let sv=null;try{sv=JSON.parse(localStorage.gymno||'null')}catch{}sv=d?.s?d:sv;S=clean(sv?.s);if(!sv)S=first();fav=Array.isArray(sv?.fav)?sv.fav.filter(k=>Object.hasOwn(INST,k)||Object.hasOwn(KITS,k)):[];other=sv?.other?clean(sv.other):null;ab=sv?.ab==='B'?'B':'A';if(d?.part&&Object.hasOwn(PARTS,d.part))part=d.part;
  if(!other){other=clone(S);other.parts.melody=BAND.Synthwave().parts.melody}draw();push();frame()}
boot({});
}
