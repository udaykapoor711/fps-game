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
const mev=(p,type,o)=>p.d.querySelector('#game canvas').dispatchEvent(new p.w.MouseEvent(type,Object.assign({bubbles:true},o)));
const wheel=(p,deltaY,ctrlKey=false)=>p.w.dispatchEvent(new p.w.WheelEvent('wheel',{deltaY,ctrlKey,bubbles:true,cancelable:true}));
(async()=>{
  const D=await open('D');const v=D.w.__vl,T=D.w.THREE,V=(x,y,z)=>new T.Vector3(x,y,z);
  // ---------- the rifle is named as an automatic ----------
  const car=v.W[0];
  check(car.auto===true&&car.name==='Auto rifle'&&car.short==='Auto rifle','the rifle is named as the automatic it is ('+car.name+')');
  $(D,'soloBtn').click();await sleep(300);
  const slot=[...$(D,'slots').children][0];check(slot&&/Auto rifle/.test(slot.textContent),'the weapon bar shows Auto rifle');
  check(/Auto rifle/.test($(D,'wname').textContent),'the ammo panel names the auto rifle');
  check(!/(^|[^o] )Rifle,/.test(D.d.getElementById('help')?D.d.getElementById('help').textContent:''),'help text no longer calls it just Rifle');
  // ---------- aim down sights: the sight shows where shots go ----------
  v.P.pitch=0;v.P.yaw=0;v.RC.p=0;v.RC.y=0;
  v.inv.carbine.ammo=30;mouse(D,'mousedown',2);await sleep(650);
  check(v.adsT>.97,'right button raises the auto rifle sight');
  v.camera.updateMatrixWorld(true);
  const rc=new T.Raycaster();const solid=hs=>hs.some(h=>!h.object.isSprite&&!(h.object.material&&h.object.material.transparent));
  const asp=v.camera.aspect;let blocked=0,tot=0;
  for(let a=0;a<6.28;a+=.4)for(const r of[0,.02,.04,.06]){tot++;rc.setFromCamera(new T.Vector2(Math.cos(a)*r/asp,Math.sin(a)*r),v.camera);if(solid(rc.intersectObjects(v.vm.children,true)))blocked++}
  check(blocked===0,'nothing solid of the gun covers the middle of the sight, so you see what you aim at ('+blocked+' of '+tot+' points covered)');
  const rp=v.reticle.getWorldPosition(V(0,0,0)).project(v.camera);
  check(v.reticle.visible&&v.reticle.material.opacity>.95&&Math.abs(rp.x)<1e-6&&Math.abs(rp.y)<1e-6,'the red sight dot sits exactly on the line the bullets travel');
  const fwd=v.camera.getWorldDirection(V(0,0,0));
  let worst=0;for(let i=0;i<300;i++){const d=v.aimDir(v.curSpread(car));worst=Math.max(worst,d.angleTo(fwd))}
  check(worst<.002,'standing still, aimed shots land inside the sight dot (widest '+(worst*1000).toFixed(2)+' mrad, the ring is 11 mrad)');
  check(v.aimDir(0).angleTo(fwd)<1e-9,'with no spread a shot goes exactly where the camera points');
  // an aimed shot at a wall leaves its mark in the middle of the view
  v.bots.forEach(b=>{b.dead=true});v.P.pos.set(0,v.P.pos.y,20);v.P.vel.set(0,0,0);v.P.onGround=false;await sleep(50);for(let i=0;i<20&&!(v.P.onGround&&Math.hypot(v.P.vel.x,v.P.vel.z)<.1);i++)await sleep(100);await sleep(150);v.camera.updateMatrixWorld(true);
  const key=m=>m.uuid+m.position.toArray().map(x=>x.toFixed(3)).join();const before=v.marks.filter(m=>m.visible).map(key);v.inv.carbine.ammo=30;mouse(D,'mousedown');await sleep(30);mouse(D,'mouseup');await sleep(80);
  const nm=v.marks.filter(m=>m.visible&&!before.includes(key(m)));
  if(nm.length){const off=Math.min(...nm.map(m=>{const p=m.position.clone().project(v.camera);return Math.hypot(p.x*asp,p.y)}));check(off<.015,'an aimed shot marks the wall right under the sight dot (off by '+(off*100).toFixed(2)+'% of the view)')}
  else check(v.bots.some(b=>b.hp<100),'an aimed shot hits what is under the sight dot');
  mouse(D,'mouseup',2);await sleep(500);
  check(!v.reticle.visible&&v.adsT<.05,'the sight dot goes away when you stop aiming');
  // ---------- hip fire: the crosshair shows where shots can land ----------
  const gap=()=>{const m=$(D,'crossLines').getAttribute('d').match(/M36 ([\d.]+)v7/);return 36-7-+m[1]};
  const deg=s=>Math.tan(s)/Math.tan(v.camera.fov*Math.PI/360)*(D.w.innerHeight/2);
  await sleep(100);const g0=gap(),s0=v.curSpread(car);
  let w0=0;for(let i=0;i<300;i++)w0=Math.max(w0,v.aimDir(s0).angleTo(v.camera.getWorldDirection(V(0,0,0))));
  check(deg(w0)<=g0+.5,'standing hip shots all land inside the crosshair gap ('+deg(w0).toFixed(1)+' px of '+g0+' px)');
  check(s0<=.0055,'the first hip shot standing is tight ('+(s0*1000).toFixed(1)+' mrad)');
  // spray: spread blooms, the crosshair opens to match, then closes again
  v.inv.carbine.ammo=30;mouse(D,'mousedown');await sleep(1100);const sB=v.curSpread(car),gB=gap();mouse(D,'mouseup');
  let wB=0;for(let i=0;i<300;i++)wB=Math.max(wB,v.aimDir(sB).angleTo(v.camera.getWorldDirection(V(0,0,0))));
  check(v.bloom>.008&&sB>s0*2,'holding the trigger spreads shots out ('+(s0*1000).toFixed(1)+' to '+(sB*1000).toFixed(1)+' mrad)');
  check(gB>g0&&deg(wB)<=gB+.5,'the crosshair opens to match and every shot still lands inside it ('+gB+' px)');
  await sleep(900);check(v.bloom<.001&&gap()<=g0+.5,'let go and the spread and crosshair settle back');
  // recoil moves the view, and shots follow the view
  v.RC.p=.03;v.camera.rotation.set(v.P.pitch+v.RC.p,v.P.yaw,0);v.camera.updateMatrixWorld(true);
  check(v.aimDir(0).angleTo(v.camera.getWorldDirection(V(0,0,0)))<1e-9,'while recoil lifts the view, shots still go where the crosshair is');
  // sniper is unchanged: no red dot, scope instead
  v.switchTo(1);await sleep(400);v.inv.rail.ammo=5;mouse(D,'mousedown',2);await sleep(700);
  check(!v.reticle.visible&&$(D,'scope').style.display==='block','the sniper uses its scope, not the red dot');
  mouse(D,'mouseup',2);
  check(D.errs.length===0,'no errors'+(D.errs.length?': '+D.errs[0]:''));
  console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0);
})();
