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
  const D=await open('D');const v=D.w.__vl,T=D.w.THREE,V=(x,y,z)=>new T.Vector3(x,y,z);const def0=v.cfg.dynres;
  const draws=()=>{let n=0,cast=0;v.scene.updateMatrixWorld();v.scene.traverseVisible(o=>{if(o.isMesh||o.isPoints||o.isSprite||o.isLine){n++;if(o.castShadow)cast++}});return{n,cast}};
  // merged static geometry
  const [ms,md]=v.mergeInfo;
  check(ms.made>=10&&ms.from>=100&&md.from>=10,'static office pieces are merged by look ('+ms.from+' into '+ms.made+' meshes, '+md.from+' details into '+md.made+')');
  check(v.solidMeshes.filter(m=>m.visible).length<=2,'solid boxes are hidden from drawing once merged ('+v.solidMeshes.filter(m=>m.visible).length+' still drawn)');
  const merged=v.scene.children.filter(c=>c.userData.merged);
  check(merged.every(m=>m.geometry.boundingSphere&&m.geometry.index&&m.geometry.attributes.normal.count===m.geometry.attributes.position.count),'merged meshes carry normals, texture coordinates and bounds');
  // a merged wall still occupies the same place it used to: compare a ray against the hidden box and the merged look
  {const ray=new T.Raycaster(V(0,1.5,30),V(0,0,1));const a=ray.intersectObjects(v.solidMeshes.filter(m=>!m.userData.hid),false)[0],b=ray.intersectObjects(merged,false)[0];
   check(a&&b&&Math.abs(a.distance-b.distance)<1e-3,'the merged bulkhead is drawn exactly where hits land ('+(a&&a.distance.toFixed(3))+' vs '+(b&&b.distance.toFixed(3))+' m)')}
  check(!v.los(V(0,1.5,12),V(30,1.5,12))&&v.los(V(0,1.5,12),V(0,1.5,17)),'cabinets and desks still block line of sight after merging');
  $(D,'soloBtn').click();await sleep(1200);
  // figures: decorative pieces merged, hit parts kept
  const av=v.bots[0].av;let meshes=0;av.group.traverse(o=>{if(o.isMesh)meshes++});
  check(av.merged&&av.merged.from>=8&&meshes<=22&&av.parts.length===11&&av.parts.every(p=>p.userData.av===av),'each pilot is drawn with fewer pieces and keeps all 11 hit zones ('+meshes+' meshes, '+(av.merged&&av.merged.from)+' pieces merged)');
  const d1=draws();check(d1.n<200,'a practice round with three bots draws under 200 objects ('+d1.n+', was about 311)');
  // shadows by preset
  const setG=async k=>{v.cfg.gfx=k;v.applyGfx();await sleep(50)};
  await setG('medium');const sm=v.renderer.shadowMap;
  check(sm.enabled&&sm.autoUpdate===false&&sm.needsUpdate===true,'Medium draws station shadows once and keeps them');
  check(!v.figCast&&av.parts.every(p=>!p.castShadow)&&draws().cast<40,'Medium: pilots use soft contact shadows instead of redrawing sun shadows ('+draws().cast+' shadow casters)');
  await setG('high');check(sm.autoUpdate===true&&v.figCast&&av.parts.every(p=>p.castShadow),'High keeps live sun shadows from every pilot');
  await setG('low');check(!sm.enabled,'Low turns sun shadows off');
  // planet detail
  const segs=()=>v.planetMeshes.map(([m])=>m.geometry.parameters.widthSegments).join();
  await setG('low');const lo=segs();await setG('high');const hi=segs();await setG('medium');const me=segs();
  {const ce=v.scene.getObjectByName('ceiling'),li=v.scene.getObjectByName('lights');check(v.planetMeshes.length===0&&ce&&!ce.castShadow&&ce.position.y>=v.OF.CEIL-.01&&li&&li.isInstancedMesh&&li.count>=60,'a dark open ceiling '+(ce?ce.position.y:0)+' m up with '+(li?li.count:0)+' zigzag light strips, drawn as one, and the ceiling casts no shadow')}
  // contact shadows follow the ground
  const b=v.bots[0];av.group.position.set(1,0,-30);av.group.updateMatrixWorld(true);v.blobTick();const bw=V();av.blob.getWorldPosition(bw);
  check(av.blob.visible&&Math.abs(bw.y-(v.floorBelow(av.group.position.x,av.group.position.y,av.group.position.z)+.02))<.03,'each pilot has a contact shadow on the deck under them');
  const gy=av.group.position.y;av.group.position.y=gy+2.5;av.group.updateMatrixWorld(true);v.blobTick();av.blob.getWorldPosition(bw);
  check(Math.abs(bw.y-(v.floorBelow(av.group.position.x,gy+2.5,av.group.position.z)+.02))<.03&&av.blob.scale.x>1.5,'mid jump the shadow stays on the deck and spreads ('+bw.y.toFixed(2)+' m)');
  av.group.position.set(31.5,v.OF.DESK,15);av.group.updateMatrixWorld(true);v.blobTick();av.blob.getWorldPosition(bw);
  check(av.blob.visible&&Math.abs(bw.y-(v.OF.DESK+.02))<.05,'standing on a desk, the shadow sits on the desk top ('+bw.y.toFixed(2)+' m)');
  av.group.position.y=gy;
  check(v.floorBelow(31.5,1,15)<1&&v.floorBelow(31.5,7.5,15)>=7.3,'under a desk the shadow uses the floor you are above, not the desk top; on the desk it uses the desk');
  // dynamic resolution
  v.game.mode='live';const base=v.GFX.medium.pr();const pr=()=>v.renderer.getPixelRatio();
  v.cfg.dynres=true;v.applyGfx();let t=1e6;
  v.drsTick(26,40,t+=500);v.drsTick(26,40,t+=500);const down1=pr();
  check(Math.abs(down1-base*.9)<1e-3,'two slow half seconds lower the resolution by 10% ('+base.toFixed(2)+' to '+down1.toFixed(2)+')');
  for(let i=0;i<12;i++)v.drsTick(30,45,t+=500);
  check(Math.abs(pr()-base*.6)<1e-3,'it never drops below 60% of the preset ('+pr().toFixed(2)+')');
  for(let i=0;i<8;i++)v.drsTick(15,18,t+=500);const up=pr();
  check(up>base*.6+1e-3,'when frames are quick for 4 seconds it gives resolution back ('+up.toFixed(2)+')');
  v.drsTick(26,40,t+=500);v.drsTick(26,40,t+=500);const back=pr();for(let i=0;i<16;i++)v.drsTick(15,18,t+=500);
  check(Math.abs(pr()-back)<1e-3,'after a quick drop right after raising, it waits before trying again (no flicker)');
  v.drsTick(26,2000,t+=500);v.drsTick(26,2000,t+=500);check(Math.abs(pr()-back)<1e-3,'a long pause such as a hidden tab does not count as slow');
  v.cfg.dynres=false;v.applyGfx();v.drsTick(26,40,t+=500);v.drsTick(26,40,t+=500);check(Math.abs(pr()-base)<1e-3,'with Auto resolution off the preset resolution is kept');
  v.cfg.dynres=true;v.applyGfx();v.game.mode='menu';v.drsTick(26,40,t+=500);v.drsTick(26,40,t+=500);check(Math.abs(pr()-base)<1e-3,'menus never change the resolution');
  {const el=$(D,'sDyn');el.checked=false;el.dispatchEvent(new D.w.Event('change'));const off=v.cfg.dynres;el.checked=true;el.dispatchEvent(new D.w.Event('change'));
   check(def0===true&&off===false&&v.cfg.dynres===true,'the Auto resolution switch in settings is on by default and turns the feature off and on')}
  v.game.mode='live';
  check(D.errs.length===0,'no script errors ('+D.errs.slice(0,2).join(' | ')+')');
  console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0);
})();
