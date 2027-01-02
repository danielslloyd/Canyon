// Score, instruments, sliders and presets. Notes: [bar*3+beat, beats, note]
const PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11},M=s=>12*(+s.at(-1)+1)+PC[s[0]]+(s.includes('#')?1:0);
const MEL=[];
for(const s of[4,12]){[[0,1,'F#5'],[0,2,'A5'],[1,0,'G5'],[1,1,'F#5'],[1,2,'C#5'],[2,0,'B4'],[2,1,'C#5'],[2,2,'D5']].forEach(([b,t,n])=>MEL.push([(s+b)*3+t,1,M(n)]));MEL.push([(s+3)*3,3,M('A4')])}
MEL.push([24,12,M('F#4')],[48,3,M('C#5')],[51,3,M('F#5')],[54,9,M('E4')]);MEL.sort((a,b)=>a[0]-b[0]);
const _G=['B3','D4','F#4'],_D=['A3','C#4','F#4'],CH=[...Array(8).fill([_G,_D]).flat(),_D,_G,['G3','B3'],['B3','D4','G4'],['F3','A3','D4']].map(c=>c.map(M));
const BA=[...Array(8).fill(['G2','D2']).flat(),'F#2','B1','E2','E2','D2'].map(M);
const PARTS={melody:'Melody',chords:'Chords',arp:'Sparkle',bass:'Bass',drums:'Drums'};

// Sampled instruments: program number -> name, by family
const GM={Piano:{0:'Grand piano',1:'Bright piano',2:'Electric grand',3:'Honky-tonk piano',4:'Electric piano 1',5:'Electric piano 2',6:'Harpsichord',7:'Clavinet'},
'Bells & mallets':{8:'Celesta',9:'Glockenspiel',10:'Music box',11:'Vibraphone',12:'Marimba',13:'Xylophone',14:'Tubular bells',15:'Dulcimer',108:'Kalimba',112:'Tinkle bell',114:'Steel drums',47:'Timpani'},
'Organ & reeds':{16:'Drawbar organ',17:'Percussive organ',18:'Rock organ',19:'Church organ',20:'Reed organ',21:'Accordion',22:'Harmonica',23:'Tango accordion',109:'Bagpipe'},
'Guitar & plucked':{24:'Nylon guitar',25:'Steel guitar',26:'Jazz guitar',27:'Clean electric guitar',28:'Muted guitar',29:'Overdriven guitar',30:'Distorted guitar',31:'Guitar harmonics',46:'Harp',45:'Pizzicato strings',104:'Sitar',105:'Banjo',106:'Shamisen',107:'Koto'},
Bass:{32:'Upright bass',33:'Finger bass',34:'Pick bass',35:'Fretless bass',36:'Slap bass 1',37:'Slap bass 2',38:'Synth bass 1',39:'Synth bass 2'},
Strings:{40:'Violin',41:'Viola',42:'Cello',43:'Double bass',44:'Tremolo strings',48:'String ensemble',49:'Slow strings',50:'Synth strings 1',51:'Synth strings 2',110:'Fiddle',55:'Orchestra hit'},
Voice:{52:'Choir aahs',53:'Voice oohs',54:'Synth voice'},
Brass:{56:'Trumpet',57:'Trombone',58:'Tuba',59:'Muted trumpet',60:'French horn',61:'Brass section',62:'Synth brass 1',63:'Synth brass 2'},
Woodwind:{64:'Soprano sax',65:'Alto sax',66:'Tenor sax',67:'Baritone sax',68:'Oboe',69:'English horn',70:'Bassoon',71:'Clarinet',72:'Piccolo',73:'Flute',74:'Recorder',75:'Pan flute',76:'Blown bottle',77:'Shakuhachi',78:'Whistle',79:'Ocarina',111:'Shanai'},
'Sampled synth':{80:'Square lead',81:'Saw lead',82:'Calliope lead',83:'Chiff lead',84:'Charang lead',85:'Voice lead',86:'Fifths lead',87:'Bass and lead',88:'New age pad',89:'Warm pad',90:'Polysynth pad',91:'Choir pad',92:'Bowed pad',93:'Metallic pad',94:'Halo pad',95:'Sweep pad',96:'Ice rain',97:'Soundtrack',98:'Crystal',99:'Atmosphere',100:'Brightness',101:'Goblins',102:'Echoes',103:'Sci-fi'}};
// Synths. e: attack, decay, sustain, release. cut/env/edec: filter. fm: ratio, index, index decay. p: partials [ratio, level, decay]
const SY={
original_lead:{n:'Original synthwave lead',k:'sub',w:'sawtooth',det:5,cut:1500,env:1400,edec:.5,e:[.03,2.5,.45,.35]},
original_amb:{n:'Original ambient lead',k:'add',p:[[1,1],[2,.3],[3,.1],[4,.03]],e:[.12,3,.5,1.2]},
original_lofi:{n:'Original lo-fi lead',k:'fm',fm:[1,1.5,.35],tick:.3,e:[.006,2.2,.12,.3]},
sine:{n:'Pure sine',k:'add',p:[[1,1]],e:[.04,6,.7,.3]},
softtri:{n:'Soft triangle',k:'sub',w:'triangle',cut:1400,e:[.05,5,.7,.35]},
warmsaw:{n:'Warm saw',k:'sub',w:'sawtooth',det:6,cut:650,env:350,edec:.6,e:[.07,4,.7,.5]},
velvet:{n:'Velvet lead',k:'sub',w:'sawtooth',det:3,sub:.5,cut:480,env:500,edec:.25,e:[.05,4,.75,.4]},
hollow:{n:'Hollow square',k:'sub',w:'square',cut:900,e:[.05,5,.7,.3]},
chip:{n:'Handheld chip',k:'sub',w:'square',cut:5000,e:[.004,1.5,.5,.06]},
theremin:{n:'Theremin',k:'add',p:[[1,1],[2,.12],[3,.04]],vib:[28,5.4,.15],e:[.14,9,.9,.3]},
whistler:{n:'Desert whistle',k:'add',p:[[1,1],[2,.05]],br:.12,vib:[14,5,.3],e:[.07,9,.9,.2]},
breathflute:{n:'Breath flute',k:'add',p:[[1,1],[2,.22],[3,.08],[4,.02]],br:.3,vib:[9,4.8,.4],e:[.09,9,.85,.25]},
aah:{n:'Synth choir aah',k:'sub',w:'sawtooth',det:9,fo:[700,1100,2500],vib:[10,5,.3],e:[.25,9,.9,.7]},
ooh:{n:'Synth choir ooh',k:'sub',w:'sawtooth',det:8,fo:[350,750,2300],vib:[10,4.6,.3],e:[.25,9,.9,.7]},
glassbell:{n:'Glass bell',k:'fm',fm:[3.5,1.1,.9],e:[.004,2.2,0,1.2]},
tine:{n:'Tine piano',k:'fm',fm:[1,.9,.5],tick:.15,e:[.005,2.4,.08,.35]},
dreamkeys:{n:'Dream keys',k:'fm',fm:[2,.6,.8],det:5,e:[.012,3,.2,.8]},
softbrass:{n:'Soft FM brass',k:'fm',fm:[1,1.3,0],e:[.11,6,.8,.3]},
fmreed:{n:'FM reed',k:'fm',fm:[2,.9,0],vib:[7,5,.4],e:[.06,6,.85,.2]},
bowl:{n:'Singing bowl',k:'add',p:[[1,1,1],[1.004,.6,1],[2.71,.3,.6],[5.15,.1,.35]],e:[.03,5,0,2.5]},
woodmallet:{n:'Wooden mallet',k:'add',p:[[1,1,1],[3.93,.25,.2],[9.2,.08,.08]],e:[.003,.8,0,.3]},
thumb:{n:'Thumb piano',k:'add',p:[[1,1,1],[5.4,.2,.12],[2.02,.12,.5]],e:[.003,1.3,0,.5]},
musicbox:{n:'Soft music box',k:'add',p:[[1,1,1],[3,.22,.5],[6.2,.08,.2]],e:[.003,1.8,0,1]},
drift:{n:'Drifting organ',k:'add',p:[[.5,.4],[1,1],[2,.3],[3,.16]],det:4,e:[.08,9,.9,.3]},
pluck:{n:'Soft pluck',k:'ks',damp:.35,ring:.996,e:[.002,9,1,.4]},
harpish:{n:'Plucked harp',k:'ks',damp:.55,ring:.998,e:[.002,9,1,.9]},
steelstr:{n:'Bright string',k:'ks',damp:.95,ring:.998,e:[.002,9,1,.4]},
mutedstr:{n:'Muted string',k:'ks',damp:.3,ring:.982,e:[.002,9,1,.15]},
arpsynth:{n:'Synthwave arp',k:'sub',w:'sawtooth',cut:700,env:2600,edec:.12,e:[.004,.22,0,.1]},
glow:{n:'Glow pad',k:'sub',w:'sawtooth',det:8,cut:620,e:[1.1,9,.9,1.3]},
pulsebass:{n:'Synthwave bass',k:'sub',w:'sawtooth',cut:180,env:500,edec:.1,e:[.006,.3,.35,.05]},
subbass:{n:'Round sub bass',k:'add',p:[[1,1],[2,.35],[3,.12]],e:[.02,3,.6,.25]},
wind:{n:'Tuned wind',k:'add',p:[[1,.12]],br:1.6,e:[.3,9,.9,.8]}};
const INST={};
for(const k in SY)INST[k]={id:k,f:'Synth',...SY[k]};
for(const f in GM)for(const p in GM[f])INST['s'+p]={id:'s'+p,f:f,n:GM[f][p],k:'gm',file:String(p).padStart(3,'0')};
const KITS={soft:{id:'soft',n:'Soft machine',f:'Drum kits',k:'kit'},tight:{id:'tight',n:'Dusty lo-fi kit',f:'Drum kits',k:'kit'},real:{id:'real',n:'Acoustic kit',f:'Drum kits',k:'kit'},hands:{id:'hands',n:'Shakers and side stick',f:'Drum kits',k:'kit'}};
const SOFT=['s73','s71','s75','s79','s53','s11','s10','s8','s24','s46','s4','s0','s42','s60','s69','s108','s89','s26','s74','s49','velvet','sine','breathflute','theremin','dreamkeys','tine','ooh','softtri','harpish','bowl','musicbox','original_amb'];

const hzf=v=>v>=1000?(v/1000).toFixed(1)+' kHz':Math.round(v)+' Hz',pc=v=>Math.round(v)+'%',db=v=>(v>0?'+':'')+(+v).toFixed(1).replace('.0','')+' dB',ms=v=>v>=1000?(v/1000).toFixed(2)+' s':Math.round(v)+' ms',sg=u=>v=>(v>0?'+':'')+v+u;
// id, label, min, max, step, default, format, group. 'log' sliders are in octaves
const K=[['bite','Harshness, 2–5 kHz',-24,9,.5,0,db,'Tone'],['bright','Brightness limit',7,14.2,.05,14.2,v=>hzf(2**v),'Tone'],['reso','Resonance at the limit',0,14,.5,0,db,'Tone'],['tone','Overtones',-100,100,1,0,sg(''),'Tone'],['warm','Warmth, low end',-12,12,.5,0,db,'Tone'],['low','Cut rumble below',4.3,9.6,.05,4.3,v=>hzf(2**v),'Tone'],['drive','Tape drive',0,100,1,0,pc,'Tone'],['breath','Added breath',0,100,1,0,pc,'Tone'],
['attack','Softer start',0,1200,5,0,ms,'Note shape'],['skip','Trim the strike (sampled)',0,200,5,0,ms,'Note shape'],['fade','Fade while held',0,100,1,0,pc,'Note shape'],['length','Note length',20,250,5,100,pc,'Note shape'],['release','Tail after release',0,4000,20,0,ms,'Note shape'],['accent','Loudness variation',0,100,1,15,pc,'Note shape'],
['vib','Vibrato depth',0,80,1,0,v=>v+' cents','Movement'],['vibr','Vibrato speed',1,9,.1,5,v=>v+' Hz','Movement'],['vibd','Vibrato delay',0,1500,10,300,ms,'Movement'],['trem','Tremolo depth',0,100,1,0,pc,'Movement'],['tremr','Tremolo speed',.1,12,.1,4,v=>v+' Hz','Movement'],['spread','Detune width',0,40,1,0,v=>v+' cents','Movement'],['chorus','Chorus',0,100,1,0,pc,'Movement'],['wow','Tape wobble',0,50,1,0,v=>v+' cents','Movement'],['human','Loose timing',0,80,1,0,ms,'Movement'],
['echo','Echo',0,100,1,20,pc,'Space'],['rev','Reverb',0,100,1,35,pc,'Space'],['pan','Left or right',-100,100,1,0,v=>v?Math.abs(v)+(v<0?' left':' right'):'centre','Space'],
['vol','Volume',-36,12,.5,0,db,'Level and pitch'],['oct','Octave',-3,2,1,0,sg(''),'Level and pitch'],['tune','Fine tuning',-50,50,1,0,sg(' cents'),'Level and pitch'],
['mix','Blend layer amount',0,100,1,0,pc,'Blend layer'],['loct','Blend layer octave',-2,2,1,0,sg(''),'Blend layer'],['ldel','Blend layer delay',0,500,5,0,ms,'Blend layer']];
const GK=[['bpm','Tempo',40,110,1,66,v=>v+' bpm'],['key','Key',-7,7,1,0,sg(' semitones')],['room','Reverb length',.5,9,.1,3.5,v=>v+' s'],['dark','Reverb brightness',9,14,.05,12,v=>hzf(2**v)],['et','Echo time',.25,3,.25,.75,v=>v+' beats'],['fb','Echo repeats',0,85,1,40,pc],['edark','Echo brightness',9,14,.05,11.5,v=>hzf(2**v)],['air','Vinyl crackle',0,100,1,0,pc],['mvol','Master volume',-30,6,.5,0,db]];
const DEF=Object.fromEntries(K.map(k=>[k[0],k[5]])),GDEF=Object.fromEntries(GK.map(k=>[k[0],k[5]]));
const P=(inst,o={})=>({...DEF,inst,layer:'sine',mute:false,...o});
const BAND={
'Synthwave':()=>({g:{...GDEF,et:.75,room:2.8},crh:'hold',dr:'syn',parts:{melody:P('original_lead',{echo:28,rev:45}),chords:P('glow',{vol:-9,rev:35}),arp:P('arpsynth',{vol:-12,echo:40,rev:30}),bass:P('pulsebass',{vol:-6,echo:0,rev:0}),drums:P('soft',{vol:-7,echo:0,rev:18})}}),
'Ambient':()=>({g:{...GDEF,room:7,et:1.5,fb:50},crh:'hold',dr:'brush',parts:{melody:P('original_amb',{echo:35,rev:70}),chords:P('glow',{vol:-7,rev:60,attack:500,release:800}),arp:P('musicbox',{mute:true,vol:-16,rev:60}),bass:P('subbass',{vol:-5,attack:600,echo:0,rev:10}),drums:P('hands',{mute:true,vol:-14,echo:0,rev:30})}}),
'Lo-fi':()=>({g:{...GDEF,room:1.5,air:35},crh:'roll',dr:'lofi',parts:{melody:P('original_lofi',{rev:30,wow:9,bright:12,human:12,echo:0}),chords:P('tine',{vol:-7,wow:9,bright:12,rev:25,echo:0}),arp:P('pluck',{mute:true,vol:-16}),bass:P('subbass',{vol:-4,echo:0,rev:0}),drums:P('tight',{vol:-6,echo:0,rev:12})}}),
'Chamber trio':()=>({g:{...GDEF,room:2.6,bpm:64},crh:'two',dr:'brush',parts:{melody:P('s71',{rev:40,echo:0,bright:11.3,bite:-12,attack:25,vib:5}),chords:P('s46',{vol:-6,rev:40,echo:0}),arp:P('s8',{mute:true,vol:-16}),bass:P('s42',{vol:-7,rev:30,echo:0,attack:60}),drums:P('hands',{mute:true,vol:-14,echo:0})}}),
'Solo piano':()=>({g:{...GDEF,room:2.4,bpm:66},crh:'two',dr:'brush',parts:{melody:P('s0',{rev:28,echo:0,bite:-5,human:10}),chords:P('s0',{vol:-9,rev:28,echo:0,bite:-6,human:10}),arp:P('s10',{mute:true,vol:-16}),bass:P('s0',{vol:-7,rev:25,echo:0}),drums:P('hands',{mute:true,vol:-14})}}),
'Night guitar':()=>({g:{...GDEF,room:3,bpm:62},crh:'roll',dr:'brush',parts:{melody:P('s26',{rev:40,echo:18,bite:-4}),chords:P('s24',{vol:-7,rev:35,echo:0}),arp:P('s11',{mute:true,vol:-16}),bass:P('s35',{vol:-6,rev:10,echo:0}),drums:P('hands',{vol:-16,echo:0,rev:25})}}),
'Canyon voices':()=>({g:{...GDEF,room:6,et:1.5},crh:'hold',dr:'brush',parts:{melody:P('s53',{rev:60,echo:25,bite:-4,attack:60,release:400}),chords:P('s89',{vol:-9,rev:50,attack:400,release:600}),arp:P('harpish',{vol:-16,rev:55,echo:40}),bass:P('subbass',{vol:-6,attack:200,echo:0,rev:5}),drums:P('hands',{mute:true,vol:-14})}})};
const MELP={
'Soft flute':['s73',{bite:-6,attack:40,rev:45,echo:20,vib:6}],'Flute and piano':['s73',{layer:'s0',mix:45,bite:-6,attack:30,rev:40,echo:12}],'Clarinet':['s71',{bite:-12,bright:11.3,attack:30,rev:40}],'Felt piano':['s0',{bright:10.8,bite:-8,attack:12,warm:3,rev:35,echo:10}],'Low cello':['s42',{oct:-1,attack:80,bite:-5,rev:45,release:250,vib:8}],'Distant horn':['s60',{oct:-1,attack:50,bright:11,rev:65,echo:20}],'Ooh voices':['s53',{attack:60,rev:60,release:400,bite:-4}],'Vibraphone':['s11',{trem:25,tremr:4,rev:45,release:900}],'Nylon guitar':['s24',{bite:-4,rev:35,release:500}],'Music box':['s10',{bite:-7,rev:50,echo:30,oct:0}],'Velvet synth':['velvet',{rev:45,echo:25,attack:20}],'Theremin':['theremin',{rev:50,echo:22}],'Glass and choir':['glassbell',{layer:'s53',mix:60,bite:-6,rev:60,tone:-25}],'Original, tamed':['original_lead',{bite:-10,bright:10.6,attack:40,oct:0,rev:50,echo:28}],'Original':['original_lead',{echo:28,rev:45}]};
