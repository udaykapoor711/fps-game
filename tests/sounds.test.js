const {JSDOM,VirtualConsole,ResourceLoader}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(''+__dirname+'/../index.html','utf8');
const three=fs.readFileSync(__dirname+'/../vendor/three.min.js','utf8')+`;THREE.WebGLRenderer=function(){this.domElement=document.createElement('canvas');this.pr=1;this.setPixelRatio=v=>{this.pr=v};this.getPixelRatio=()=>this.pr;this.shadowMap={enabled:true,type:0};this.info={render:{calls:12,triangles:34000},memory:{textures:9}};this.setSize=()=>{};this.render=(sc)=>{sc.updateMatrixWorld()}};`;
class L extends ResourceLoader{fetch(url,o){if(url.includes('three.min'))return Promise.resolve(Buffer.from(three));return Promise.resolve(Buffer.from(''))}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// mock PeerJS broker
const broker=new Map();
class MockConn{constructor(){this.h={};this.open=false}on(ev,f){(this.h[ev]=this.h[ev]||[]).push(f)}_e(ev,...a){(this.h[ev]||[]).forEach(f=>f(...a))}
  send(d){const o=this.other,c=JSON.parse(JSON.stringify(d));setTimeout(()=>{if(o.open)o._e('data',c)},2)}
  close(){if(!this.open)return;this.open=false;this.other.open=false;setTimeout(()=>{this._e('close');this.other._e('close')},2)}}
class MockPeer{constructor(id){if(typeof id!=='string')id=null;this.id=id||'p'+Math.random().toString(36).slice(2,8);this.h={};this.cs=[];
  setTimeout(()=>{if(broker.has(this.id)){this._e('error',{type:'unavailable-id'});return}broker.set(this.id,this);this._e('open',this.id)},5)}
  on(ev,f){(this.h[ev]=this.h[ev]||[]).push(f)}_e(ev,...a){(this.h[ev]||[]).forEach(f=>f(...a))}
  connect(target){const a=new MockConn(),b=new MockConn();a.other=b;b.other=a;b.peer=this.id;a.peer=target;this.cs.push(a);
    setTimeout(()=>{const t=broker.get(target);if(!t){this._e('error',{type:'peer-unavailable'});return}t.cs.push(b);t._e('connection',b);setTimeout(()=>{a.open=b.open=true;a._e('open');b._e('open')},5)},5);return a}
  destroy(){if(broker.get(this.id)===this)broker.delete(this.id);this.cs.forEach(c=>c.close())}reconnect(){}}
async function open(label){
  const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(label+' jsdomError '+(e.stack||e.message)));vc.on('error',e=>errs.push(label+' console.error '+e));
  const dom=new JSDOM(html,{runScripts:'dangerously',resources:new L(),pretendToBeVisual:true,virtualConsole:vc,url:'https://example.test/',beforeParse(w){
    const ctx=new Proxy({},{get:(t,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):k==='measureText'?()=>({width:60}):k==='canvas'?{width:256,height:256}:()=>{} ,set:()=>true});
    const dots=w.__dots=[];
    const mctx=new Proxy({fillStyle:''},{get:(t,k)=>k==='arc'?(x,y,r)=>dots.push({x,y,r,c:t.fillStyle}):k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true}});
    w.HTMLCanvasElement.prototype.getContext=function(){return this.id==='mini'?mctx:ctx};
    const prm=v=>({value:v,setValueAtTime(x){this.value=x},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){}});
    const A=w.__audio={nodes:[]};
    const node=(kind)=>{const n={kind,outs:[],connect(t){this.outs.push(t);this.to=t;return t},start(){this.started=true},stop(){},frequency:prm(0),gain:prm(1),positionX:prm(0),positionY:prm(0),positionZ:prm(0)};A.nodes.push(n);return n};
    w.AudioContext=function(){this.sampleRate=44100;this.currentTime=0;this.destination={kind:'dest'};this.resume=()=>{A.resumed=(A.resumed||0)+1};
      this.createBuffer=(ch,n,sr)=>{const d=[];for(let i=0;i<ch;i++)d.push(new Float32Array(n));return{numberOfChannels:ch,length:n,sampleRate:sr,duration:n/sr,getChannelData:i=>d[i]}};
      this.createGain=()=>node('gain');this.createBufferSource=()=>{const n=node('src');n.playbackRate=prm(1);const st=n.start;n.start=function(t){this.at=t||0;this.started=true};return n};this.createBiquadFilter=()=>node('filter');this.createOscillator=()=>node('osc');
      this.createPanner=()=>node('panner');this.createConvolver=()=>node('convolver');this.createDynamicsCompressor=()=>{const n=node('limiter');for(const k of['threshold','knee','ratio','attack','release'])n[k]=prm(0);return n};
      this.decodeAudioData=(ab,ok,bad)=>{try{const {execFileSync}=require('child_process');const out=execFileSync('ffmpeg',['-v','error','-i','pipe:0','-ac','1','-ar','44100','-f','f32le','pipe:1'],{input:Buffer.from(ab),maxBuffer:1<<28});
          const x=new Float32Array(out.buffer.slice(out.byteOffset,out.byteOffset+out.length));A.decoded=x.length;const b={numberOfChannels:1,length:x.length,sampleRate:44100,duration:x.length/44100,getChannelData:()=>x};setTimeout(()=>ok(b),1)}catch(e){A.decodeErr=String(e);setTimeout(()=>bad&&bad(e),1)}};
      const L={};for(const k of['positionX','positionY','positionZ','forwardX','forwardY','forwardZ','upX','upY','upZ'])L[k]=prm(0);this.listener=L;A.ctx=this};
    w.fetch=url=>{const m=/assets\/([\w.-]+)$/.exec(url);A.fetched=(A.fetched||[]).concat(url);if(!m||!fs.existsSync(__dirname+'/../assets/'+m[1]))return Promise.resolve({ok:false,status:404});const b=fs.readFileSync(__dirname+'/../assets/'+m[1]);return Promise.resolve({ok:true,status:200,arrayBuffer:()=>Promise.resolve(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))})};
    w.Peer=MockPeer;
    w.addEventListener('error',e=>errs.push(label+' error '+(e.error&&e.error.stack||e.message)));
  }});
  await new Promise(r=>dom.window.addEventListener('load',r));await sleep(200);
  return{w:dom.window,d:dom.window.document,errs,label};
}
const key=(p,code,type='keydown')=>p.w.dispatchEvent(new p.w.KeyboardEvent(type,{code,key:code,bubbles:true}));
const tap=async(p,code)=>{key(p,code);await sleep(40);key(p,code,'keyup')};
const mouse=(p,type,button=0)=>p.d.querySelector('#game canvas').dispatchEvent(new p.w.MouseEvent(type,{button,bubbles:true}));
let fails=0;const check=(c,msg)=>{console.log((c?'PASS ':'FAIL ')+msg);if(!c)fails++};
const $=(p,id)=>p.d.getElementById(id);
(async()=>{
  const D=await open('D');const v=D.w.__vl,A=D.w.__audio,V=(x,y,z)=>new D.w.THREE.Vector3(x,y,z),OF=v.OF;
  // the file is fetched while the menu shows, and nothing plays before the first tap
  check((A.fetched||[]).some(u=>/assets\/sounds\.mp3$/.test(u))&&!A.ctx,'the sound file is fetched on the menu, and sound waits for your first tap or click');
  D.w.dispatchEvent(new D.w.Event('pointerdown'));await sleep(1500);
  check(!!A.ctx&&A.resumed>=1,'the first tap starts sound (as phones require)');
  {const m=v.master,l=v.SND.lim;check(l&&m.outs.includes(l)&&l.to===A.ctx.destination&&l.threshold.value<=-3&&l.ratio.value>=10,'everything passes through a limiter at the end, so many shots at once never clip')}
  check(v.SND.ready&&!v.SND.fail,'the recordings decode once sound has started'+(A.decodeErr?' ('+A.decodeErr.slice(0,120)+')':''));
  const S=v.SND,want={ar_own:3,ar_near:3,ar_far:2,sn_own:2,sn_near:2,sn_far:2,ar_magout:1,ar_magin:1,ar_rack:1,ar_dry:1,sn_magout:1,sn_magin:1,sn_bolt:1,step_floor:5,step_carpet:5,step_wood:5};
  check(Object.entries(want).every(([k,n])=>S.clip[k]&&S.clip[k].length===n),'every clip is cut from the file: 3 auto rifle and 2 sniper takes each near you, nearby and far off, mag out, mag in, bolt and dry fire for each, and 5 footsteps on each of three surfaces');
  // each clip starts with its sound, is loud enough and never clips
  {let worstStart=0,minPk=9,maxPk=0,bad=[];for(const k in S.clip)for(const b of S.clip[k]){const x=b.getChannelData(0);let pk=0;for(const s of x)pk=Math.max(pk,Math.abs(s));let i=0;while(i<x.length&&Math.abs(x[i])<pk*.04)i++;const ms=i/b.sampleRate*1000;worstStart=Math.max(worstStart,ms);minPk=Math.min(minPk,pk);maxPk=Math.max(maxPk,pk);if(ms>8||pk<.3||pk>1)bad.push(k)}
   check(!bad.length,'every clip starts with its sound within '+worstStart.toFixed(1)+' ms (8 allowed), peaks between '+minPk.toFixed(2)+' and '+maxPk.toFixed(2)+', never past full scale'+(bad.length?' (bad: '+bad.join(',')+')':''))}
  {const len=k=>S.clip[k].map(b=>b.duration);check(Math.max(...len('ar_own'))<=1.15&&Math.min(...len('sn_own'))>=1.5&&Math.max(...len('step_wood'))<.4,'shots keep their echo tail (auto rifle about 1.1 s, sniper about 1.8 s); steps are short')}
  const played=n0=>A.nodes.slice(n0).filter(n=>n.kind==='src'&&n.buffer);const which=b=>Object.keys(S.clip).find(k=>S.clip[k].includes(b));
  // in a match
  $(D,'soloBtn').click();await sleep(500);v.P.inv=1e12;v.bots.forEach(b=>{b.dead=true;b.respawnAt=1e12;b.av.group.visible=false});
  v.P.pos.set(0,0,30);v.P.vel.set(0,0,0);v.P.yaw=0;v.P.pitch=0;await sleep(200);
  // your own shots: the recording made beside the shooter, started the moment you fire
  {v.switchTo(0);await sleep(700);const n0=A.nodes.length,t0=A.ctx.currentTime;mouse(D,'mousedown');await sleep(30);mouse(D,'mouseup');await sleep(50);const p=played(n0).map(n=>[which(n.buffer),n.at]);
   check(p.some(([k,at])=>k==='ar_own'&&Math.abs(at-t0)<.01),'firing the auto rifle plays a real AR-15 shot recorded beside the shooter, with no delay ('+p.map(x=>x[0]).join(',')+')')}
  {v.inv.rail.ammo=5;v.switchTo(1);await sleep(900);const n0=A.nodes.length;mouse(D,'mousedown');await sleep(30);mouse(D,'mouseup');await sleep(700);const p=played(n0);const k=p.map(n=>which(n.buffer));
   const shot=p.find(n=>which(n.buffer)==='sn_own'),bolt=p.find(n=>which(n.buffer)==='sn_bolt'),t0=shot?shot.at:0;
   check(shot&&!k.includes('ar_own')&&bolt&&bolt.at-t0>.3&&bolt.at-t0<.6,'the sniper sounds different: a .30-06 bolt-action rifle, then the bolt worked about 0.4 s later ('+k.join(',')+')')}
  // shots from others: nearby and far recordings, placed where they were fired
  {const cp=v.camera.position,n0=A.nodes.length;v.sfx3('carbine',V(cp.x+10,cp.y,cp.z));v.sfx3('carbine',V(cp.x+70,cp.y,cp.z));v.sfx3('rail',V(cp.x-12,cp.y,cp.z));v.sfx3('rail',V(cp.x-80,cp.y,cp.z));
   const p=played(n0);const k=p.map(n=>which(n.buffer));const toPan=(n,d=0)=>!!n&&d<7&&(n.kind==='panner'||(n.outs||[]).some(o=>toPan(o,d+1)));
   check(k.join(',')==='ar_near,ar_far,sn_near,sn_far'&&p.every(toPan),'shots by others use the nearby or far-off recording by distance, each placed where it was fired ('+k.join(',')+')')}
  // a long burst never piles up endless voices
  {for(let i=0;i<40;i++)v.sfx('carbine');check(S.gun.length<=12,'a long burst keeps at most 12 shot tails ringing, the oldest fading out ('+S.gun.length+')')}
  // reloads
  {v.switchTo(0);await sleep(700);v.inv.carbine.ammo=3;const n0=A.nodes.length;v.startReload();await sleep(2100);const k=played(n0).map(n=>which(n.buffer));
   check(k.includes('ar_magout')&&k.includes('ar_magin')&&k.indexOf('ar_magout')<k.indexOf('ar_magin'),'reloading the auto rifle plays a real magazine coming out, then going in ('+k.join(',')+')')}
  {v.switchTo(1);await sleep(900);v.inv.rail.ammo=1;const n0=A.nodes.length;v.startReload();await sleep(2800);const k=played(n0).map(n=>which(n.buffer));
   check(k.includes('sn_magout')&&k.includes('sn_magin')&&k.includes('sn_bolt'),'reloading the sniper plays its own magazine and bolt ('+k.join(',')+')')}
  // what is underfoot
  {const desk=v.solids.find(s=>Math.abs(s.y1-OF.DESK)<.01&&s.x1-s.x0>40),seat=v.solids.find(s=>Math.abs(s.y1-OF.SEAT)<.01&&s.x1-s.x0>4&&s.x1-s.x0<5);
   const a=v.surfAt(V(0,0,30)),b=v.surfAt(V(25.5,0,0)),c=v.surfAt(V((desk.x0+desk.x1)/2,OF.DESK,(desk.z0+desk.z1)/2)),e=v.surfAt(V((seat.x0+seat.x1)/2,OF.SEAT,(seat.z0+seat.z1)/2)),f=v.surfAt(V(11.25,OF.CAB+1.2,12));
   check(a==='floor'&&b==='carpet'&&c==='wood'&&e==='carpet'&&f!=='carpet','footsteps know the surface: the walkway floor, the carpet under the desks, wood on a desk top, the fabric seat of a chair ('+[a,b,c,e,f].join(', ')+')')}
  {const steps=async(x,y,z,n)=>{v.P.pos.set(x,y,z);v.P.vel.set(0,0,0);v.P.yaw=0;await sleep(200);const n0=A.nodes.length;key(D,'KeyW');await sleep(n);key(D,'KeyW','keyup');await sleep(100);return played(n0).map(n=>[which(n.buffer),n.buffer,n.playbackRate.value])};
   v.switchTo(0);await sleep(400);
   const fl=await steps(1,0,40,1400),cp=await steps(25.5,0,6,1400),wd=await steps(24.5,OF.DESK,16.8,900);
   const ks=l=>[...new Set(l.map(x=>x[0]).filter(k=>/^step/.test(k)))].join(',');
   check(ks(fl)==='step_floor'&&ks(cp)==='step_carpet'&&ks(wd)==='step_wood','walking plays real footsteps for that surface: walkway, carpet, desk top ('+[ks(fl),ks(cp),ks(wd)].join(' / ')+')');
   const all=[...fl,...cp].filter(x=>/^step/.test(x[0]));let same=0;for(let i=1;i<all.length;i++)if(all[i][1]===all[i-1][1])same++;const rates=new Set(all.map(x=>x[2].toFixed(3)));
   check(all.length>=4&&same===0&&rates.size>=all.length-1,'no step repeats the take before it, and each plays at a slightly different pitch ('+all.length+' steps, '+same+' repeats)')}
  // landing from a jump: both feet
  {v.P.pos.set(0,6,0);v.P.vel.set(0,-12,0);v.P.onGround=false;const n0=A.nodes.length;await sleep(600);const k=played(n0).map(n=>which(n.buffer)).filter(k=>/^step/.test(k));check(k.length>=2,'landing from a jump plays two footfalls, heavier ('+k.length+')')}
  check(D.errs.length===0,'no script errors'+(D.errs.length?': '+D.errs.join(' | '):''));
  console.log(fails?'FAILURES: '+fails:'ALL PASSED');process.exit(fails?1:0);
})();
