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
    w.AudioContext=function(){this.sampleRate=100;this.currentTime=0;this.destination={kind:'dest'};this.resume=()=>{};
      this.createBuffer=()=>({getChannelData:()=>new Float32Array(100)});
      this.createGain=()=>node('gain');this.createBufferSource=()=>node('src');this.createBiquadFilter=()=>node('filter');this.createOscillator=()=>node('osc');
      this.createPanner=()=>node('panner');this.createConvolver=()=>node('convolver');
      const L={};for(const k of['positionX','positionY','positionZ','forwardX','forwardY','forwardZ','upX','upY','upZ'])L[k]=prm(0);this.listener=L;A.ctx=this};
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
  const D=await open('D');const v=D.w.__vl,A=D.w.__audio,V=(x,y,z)=>new D.w.THREE.Vector3(x,y,z);
  $(D,'soloBtn').click();await sleep(400);v.P.inv=1e12;v.bots.forEach(b=>{b.dead=true;b.respawnAt=1e12;b.av.group.visible=false});
  const L=A.ctx.listener,cp=v.camera.position;
  check(Math.abs(L.positionX.value-cp.x)<.01&&Math.abs(L.positionY.value-cp.y)<.01&&Math.abs(L.positionZ.value-cp.z)<.01,'the listener sits at the camera');
  v.P.yaw=Math.PI/2;await sleep(200);
  check(Math.abs(L.forwardX.value+1)<.05&&Math.abs(L.forwardZ.value)<.05,'the listener turns with your view (facing '+L.forwardX.value.toFixed(2)+', '+L.forwardZ.value.toFixed(2)+')');
  check(!!v.verbIn,'a room echo is set up for gunfire');
  // ambience
  await sleep(1500);
  check(v.amb&&v.amb.g.gain.value>.6&&v.amb.g.outs[0]===v.master,'station hum and air handling play during a match, through the main volume ('+(v.amb?v.amb.g.gain.value.toFixed(2):'none')+')');
  // a positioned shot
  const n0=A.nodes.length;v.sfx3('carbine',V(cp.x+10,cp.y,cp.z));const made=A.nodes.slice(n0);
  const pn=made.find(n=>n.kind==='panner');
  check(pn&&pn.panningModel==='HRTF'&&Math.abs(pn.positionX.value-(cp.x+10))<.01,'a shot 10 m away plays from where it was fired, with head-related panning');
  const srcs=made.filter(n=>n.kind==='src'||n.kind==='osc').length;check(srcs>=5,'a rifle shot is built from several layers ('+srcs+')');
  check(made.some(n=>n.kind==='gain'&&n.outs.includes(v.verbIn)),'part of the shot goes through the room echo');
  const lp=d=>{const k=A.nodes.length;v.sfx3('carbine',V(cp.x+d,cp.y,cp.z));const f=A.nodes.slice(k).find(n=>n.kind==='filter'&&n.type==='lowpass'&&n.outs[0]&&n.outs[0].kind==='panner');return f?f.frequency.value:0};
  const near=lp(5),far=lp(60);check(far<near*.25,'far shots sound duller than near ones ('+far.toFixed(0)+' Hz against '+near.toFixed(0)+' Hz)');
  const k1=A.nodes.length;v.sfx3('carbine',V(cp.x+200,cp.y,cp.z));check(A.nodes.length===k1,'sounds out of earshot are skipped');
  // footsteps
  v.P.pos.set(0,0,30);v.P.vel.set(0,0,0);v.P.yaw=0;v.P.stance=0;await sleep(300);
  const s0=v.sndCount.step||0;key(D,'KeyW');await sleep(1500);key(D,'KeyW','keyup');const walk=(v.sndCount.step||0)-s0;
  check(walk>=2&&walk<=9,'your footsteps sound as you walk ('+walk+' in 1.5 s)');
  await sleep(500);const s1=v.sndCount.step||0;await sleep(1000);check((v.sndCount.step||0)===s1,'standing still makes no footsteps');
  // drone footsteps are positioned
  const b=v.bots[0];b.dead=false;b.respawnAt=1e12;b.av.group.visible=true;b.pos.set(8,0,30);b.state='patrol';b.path=null;b.pathAt=-9;b.know=null;b.knowAt=-99;b.wantCover=false;b.ammo=24;b.nextShot=1e12;b.reloadAt=0;b.spotAt=-1;b.stance=0;
  b.pos.set(1,0,16);b.path=v.navPath(b.pos,b.pos.clone().set(1,0,-30));b.pi=0; // a straight walk down the walkway
  v.P.stance=2;const k2=A.nodes.length,s2=v.sndCount.step||0;await sleep(2000);const bs=(v.sndCount.step||0)-s2;
  check(bs>=3&&A.nodes.slice(k2).some(n=>n.kind==='panner'),'a walking drone makes footsteps you can place ('+bs+' in 2 s)');
  b.dead=true;b.av.group.visible=false;v.P.stance=0;
  // grenade blast is positioned and has a tail
  const k3=A.nodes.length;v.sfx3('boom',V(cp.x,cp.y,cp.z-15));const bl=A.nodes.slice(k3);check(bl.some(n=>n.kind==='panner')&&bl.filter(n=>n.kind==='src').length>=3,'a blast plays where it went off, with a rumble and debris');
  // leaving fades the ambience out
  $(D,'pause').click();await sleep(100);$(D,'pauseLeave').click();await sleep(1800);
  check(v.game.mode==='menu'&&v.amb.g.gain.value<.05,'the station hum fades out on the menu ('+v.amb.g.gain.value.toFixed(2)+')');
  check(D.errs.length===0,'no script errors'+(D.errs.length?': '+D.errs.join(' | '):''));
  console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
