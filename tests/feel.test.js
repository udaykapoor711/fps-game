const {JSDOM,VirtualConsole,ResourceLoader}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(''+__dirname+'/../index.html','utf8');
const three=fs.readFileSync(__dirname+'/../vendor/three.min.js','utf8')+`;THREE.WebGLRenderer=function(){this.domElement=document.createElement('canvas');this.setPixelRatio=()=>{};this.setSize=()=>{};this.render=(sc)=>{sc.updateMatrixWorld()}};`;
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
    w.HTMLCanvasElement.prototype.getContext=()=>ctx;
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
const spd=v=>Math.hypot(v.P.vel.x,v.P.vel.z);
const move=(p,dx,dy)=>{const e=new p.w.MouseEvent('mousemove',{bubbles:true});Object.defineProperty(e,'movementX',{value:dx});Object.defineProperty(e,'movementY',{value:dy});p.d.dispatchEvent(e)};
(async()=>{
  const D=await open('D');D.d.getElementById('soloBtn').click();await sleep(1500);
  const v=D.w.__vl;v.P.inv=1e12;v.bots.forEach(b=>{b.nextShot=1e12});
  D.d.getElementById('pause')&&D.d.getElementById('pause').click();await sleep(200);
  v.P.pos.set(0,0,30);v.P.vel.set(0,0,0);v.P.yaw=0;await sleep(300);
  // acceleration and braking
  key(D,'KeyW');await sleep(60);const s1=spd(v);await sleep(450);const s2=spd(v);
  check(s1>.5&&s1<6.5,'walking ramps up instead of jumping to full speed ('+s1.toFixed(2)+' m/s after 60 ms)');
  check(Math.abs(s2-7)<.3,'walking reaches 7 m/s ('+s2.toFixed(2)+')');
  key(D,'KeyW','keyup');await sleep(40);const s3=spd(v);await sleep(300);const s4=spd(v);
  check(s3>1&&s4<.05,'braking slows smoothly then stops ('+s3.toFixed(2)+' then '+s4.toFixed(2)+')');
  // sprint, and firing cancels sprint
  v.P.pos.set(0,0,30);v.P.yaw=Math.PI;await sleep(100);
  key(D,'KeyW');key(D,'ShiftLeft');await sleep(600);const s5=spd(v);
  check(s5>9.6&&v.sprintT>.9,'Shift sprints at about 10 m/s ('+s5.toFixed(2)+')');
  const a0=v.inv.carbine.ammo;mouse(D,'mousedown');await sleep(20);const a1=v.inv.carbine.ammo;await sleep(350);const a2=v.inv.carbine.ammo;mouse(D,'mouseup');
  check(a1===a0&&a2<a0,'trigger lowers sprint first, then fires ('+a0+'→'+a1+'→'+a2+')');
  key(D,'KeyW','keyup');key(D,'ShiftLeft','keyup');await sleep(500);
  // recoil climbs and recovers, aim stays where the player put it
  v.inv.carbine.ammo=30;const pitch0=v.P.pitch;mouse(D,'mousedown');await sleep(700);const rc1=v.RC.p;mouse(D,'mouseup');await sleep(900);const rc2=v.RC.p;
  check(rc1>.02,'rifle recoil climbs while spraying ('+rc1.toFixed(3)+' rad)');
  check(rc2<.004&&Math.abs(v.P.pitch-pitch0)<1e-9,'recoil settles back and the aim point is unchanged ('+rc2.toFixed(4)+')');
  // aim down sights
  v.inv.carbine.ammo=30;mouse(D,'mousedown',2);await sleep(450);const fovA=v.camera.fov,adsA=v.adsT;
  check(adsA>.95&&fovA<58,'right button aims down the rifle sight (fov '+fovA.toFixed(1)+')');
  mouse(D,'mouseup',2);await sleep(450);check(v.adsT<.05&&Math.abs(v.camera.fov-75)<.5,'releasing returns to hip view');
  // reload stages
  v.inv.carbine.ammo=3;await tap(D,'KeyR');await sleep(100);check(v.reloadUntil>0,'R starts a reload');
  await sleep(1800);check(v.inv.carbine.ammo===30&&!v.reloadUntil,'reload refills the magazine after 1.7 s');
  // sniper scope with breath
  await tap(D,'Digit2');await sleep(450);mouse(D,'mousedown',2);await sleep(700);
  check(D.d.getElementById('scope').style.display==='block'&&Math.abs(v.camera.fov-20)<1,'sniper zooms to the scope');
  const hint1=D.d.getElementById('scopeHint').textContent;key(D,'ShiftLeft');await sleep(200);const hint2=D.d.getElementById('scopeHint').textContent;key(D,'ShiftLeft','keyup');
  check(hint1.includes('Left Shift')&&hint2.includes('Holding'),'Shift holds breath while scoped');
  mouse(D,'mouseup',2);await sleep(300);
  // sensitivity setting
  const y0=v.P.yaw;move(D,100,0);const d1=y0-v.P.yaw;v.cfg.sens=2;const y1=v.P.yaw;move(D,100,0);const d2=y1-v.P.yaw;v.cfg.sens=1;
  check(Math.abs(d2/d1-2)<.01,'mouse sensitivity setting scales turning ('+(d2/d1).toFixed(2)+'x)');
  // explosion does not add lights; effects are pooled
  const lights=()=>{let n=0;v.scene.traverse(o=>{if(o.isLight)n++});return n};
  const L0=lights();await tap(D,'Digit4');await sleep(450);mouse(D,'mousedown');await sleep(60);mouse(D,'mouseup');await sleep(2400);
  check(lights()===L0,'grenade blast adds no new lights ('+L0+' lights before and after)');
  await tap(D,'Digit1');await sleep(450);
  for(let k=0;k<3;k++){v.inv.carbine.ammo=30;mouse(D,'mousedown');await sleep(1000);mouse(D,'mouseup');await sleep(300)}
  await sleep(2600);check(v.trPool.length<=12&&v.spPool.length<=40&&v.fx===0,'tracers, sparks and casings are reused and finish (pool '+v.trPool.length+' tracers, '+v.spPool.length+' sparks)');
  // landing
  v.P.pos.set(0,6,30);v.P.vel.set(0,0,0);await sleep(900);check(v.P.onGround&&v.P.pos.y===0,'falls and lands cleanly');
  check(D.errs.length===0,'no script errors');D.errs.slice(0,5).forEach(e=>console.log('  ',e.slice(0,400)));
  console.log(fails?'FAILURES: '+fails:'ALL PASSED');process.exit(0);
})().catch(e=>{console.log('HARNESS ERR',e.stack);process.exit(1)});
