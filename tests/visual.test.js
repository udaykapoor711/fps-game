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
    const node=()=>({connect(t){this.to=t},start(){},stop(){},frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},gain:{value:1,setValueAtTime(){},exponentialRampToValueAtTime(){}}});
    w.__gains=[];
    w.AudioContext=function(){this.sampleRate=100;this.currentTime=0;this.destination={dest:1};this.resume=()=>{};this.createBuffer=()=>({getChannelData:()=>new Float32Array(100)});
      this.createGain=()=>{const n=node();w.__gains.push(n);return n};this.createBufferSource=node;this.createBiquadFilter=node;this.createOscillator=node};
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
  const D=await open('D');const v=D.w.__vl,V=(x,y,z)=>new D.w.THREE.Vector3(x,y,z);
  $(D,'soloBtn').click();await sleep(1200);v.P.inv=1e12;v.bots.forEach(b=>{b.dead=true;b.respawnAt=1e12;b.av.group.visible=false});
  $(D,'pause')&&$(D,'pause').click();await sleep(200);
  // hands
  const hands=()=>v.vm.children.filter(c=>c.userData.hand).length;const got=[];
  for(let i=0;i<5;i++){v.switchTo(i);await sleep(380);got.push(hands())}v.switchTo(0);await sleep(400);
  check(got.join()==='2,2,1,1,1','gloved hands hold each weapon (rifle and sniper two hands, blade and grenades one: '+got.join(',')+')');
  // reload: left hand goes to the magazine and back
  v.inv.carbine.ammo=10;v.startReload();let far=0;const t0=Date.now();while(v.reloadUntil&&Date.now()-t0<3000){await sleep(30);if(v.vmHandL)far=Math.max(far,v.vmHandL.position.distanceTo(v.vmHandLRest))}
  await sleep(100);check(far>.08&&v.vmHandL.position.distanceTo(v.vmHandLRest)<1e-6,'the left hand reaches for the magazine while reloading and returns ('+far.toFixed(2)+' m)');
  // impact marks on a wall
  v.P.pos.set(0,0,v.HALF-4);v.P.vel.set(0,0,0);v.P.yaw=Math.PI;v.P.pitch=0;v.P.stance=0;await sleep(300);
  const n0=v.marks.filter(m=>m.visible).length;mouse(D,'mousedown');await sleep(60);mouse(D,'mouseup');await sleep(100);
  const vis=v.marks.filter(m=>m.visible);const m=vis[vis.length-1];
  check(vis.length>n0&&m&&Math.abs(m.position.z-(v.HALF-1-.012))<.03,'a shot at the bulkhead leaves a mark on its surface ('+(m?m.position.z.toFixed(3):'none')+')');
  if(m){const dir=m.getWorldDirection(V(0,0,0));check(dir.z<-.99,'the mark lies flat against the wall ('+dir.toArray().map(x=>x.toFixed(2)).join(',')+')')}
  for(let i=0;i<100;i++)v.mark(V(0,1,40.98),V(0,0,-1),.09);check(v.marks.length<=48,'old marks are reused, never more than 48 ('+v.marks.length+')');
  const mm=v.marks[0];mm.visible=true;mm.userData.born=D.w.performance.now()/1000-28;await sleep(100);const op=mm.material.opacity;mm.userData.born-=5;await sleep(100);
  check(op<1&&op>0&&!mm.visible,'marks fade out after about 30 seconds');
  // casings
  v.switchTo(0);await sleep(400);v.inv.carbine.ammo=30;const c0=v.casings.filter(c=>c.visible).length;
  mouse(D,'mousedown');await sleep(200);mouse(D,'mouseup');await sleep(60);const live=v.casings.filter(c=>c.visible);
  check(live.length>c0,'the rifle ejects spent casings ('+live.length+')');
  await sleep(1500);const lay=v.casings.filter(c=>c.visible);check(lay.length>0&&lay.every(c=>Math.abs(c.position.y-.006)<.02),'casings fall and settle on the deck');
  await sleep(1300);check(v.casings.every(c=>!c.visible),'casings are cleared after a few seconds');
  v.inv.carbine.ammo=30;mouse(D,'mousedown');await sleep(2000);mouse(D,'mouseup');check(v.casings.length<=20,'casings are reused, never more than 20 ('+v.casings.length+')');
  // grenade scorch
  v.P.pos.set(0,0,30);v.P.yaw=0;v.P.pitch=-.6;v.switchTo(3);await sleep(400);const s0=v.scorches.filter(s=>s.visible).length;
  mouse(D,'mousedown');await sleep(60);mouse(D,'mouseup');await sleep(2600);
  const sc=v.scorches.filter(s=>s.visible);check(sc.length>s0&&sc.every(s=>Math.abs(s.position.y-.012)<.02),'a frag blast scorches the floor where it went off');
  // office details do not change play
  {const pcs=v.details.children.reduce((a,c)=>a+(c.userData.merged||1),0);check(pcs>=24&&v.details.children.some(c=>c.isInstancedMesh),'tall windows onto the city, sills, frames, radiators and signs line the outer walls ('+pcs+' pieces in '+v.details.children.length+' draws)')}
  let inSolid=false;v.details.traverse(o=>{if(v.solidMeshes.includes(o))inSolid=true});
  check(!inSolid&&v.los(V(-30,6.6,v.HALF-1.8),V(30,6.6,v.HALF-1.8)),'the details do not block movement or shots');
  check(v.bots[0].av.parts.length===11,'shoulder armour on figures can be hit');
  check(D.errs.length===0,'no script errors'+(D.errs.length?': '+D.errs.join(' | '):''));
  console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
