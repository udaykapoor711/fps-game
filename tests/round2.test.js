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
  const D=await open('D');const v=D.w.__vl,V=(x,y,z)=>new D.w.THREE.Vector3(x,y,z),H=v.HALF;
  // ---------- characters: four suits to choose from ----------
  const chips=[...$(D,'suits').children];
  check(chips.map(b=>b.textContent).join()==='Manager,Intern,IT tech,Director','the menu offers four office characters');
  check(chips[0].getAttribute('aria-pressed')==='true'&&/navy suit/i.test($(D,'suitNote').textContent),'the Manager is chosen at first and their look is described');
  chips[2].click();check(v.myChar===2&&D.w.localStorage.getItem('voidline.char')==='2'&&chips[2].getAttribute('aria-pressed')==='true'&&/striped tie/.test($(D,'suitNote').textContent),'choosing the IT tech is applied, described and remembered');
  const avs=[0,1,2,3,4].map(c=>v.makeAvatar(1,'T'+c,c));
  check(avs.every(a=>a.parts.length===11&&a.parts.filter(p=>p.userData.head).length===2),'every suit has the same 11 hit parts, 2 of them count as the head');
  const size=a=>{a.group.updateMatrixWorld(true);const b=new D.w.THREE.Box3();a.parts.forEach(p=>b.expandByObject(p));return b.getSize(V(0,0,0))};
  const sz=avs.map(size),h0=sz[0].y;
  check(sz.every(s=>Math.abs(s.y-h0)<.08&&s.x<1.1&&s.z<1.3),'hit areas are the same height on every suit, so no look is harder to hit ('+sz.map(s=>s.y.toFixed(2)).join(' / ')+' m)');
  const look=a=>{const out=[];a.fig.traverse(o=>{if(o.isMesh&&o.material)out.push(o.material.color.getHexString()+(o.material.emissive?o.material.emissive.getHexString():''))});return out.sort().join()};
  check(new Set(avs.map(look)).size===5,'each character and the practice bots look different (colours and shapes)');
  check(new Set(avs.map(a=>a.parts[0].material.color.getHex())).size===5,'their jackets and shirts are different colours');
  check(avs.slice(0,4).every(a=>a.parts[0].geometry.type==='CylinderGeometry'&&a.parts[3].geometry.type==='CylinderGeometry'),'human suits use rounded torsos and limbs');
  avs.forEach(a=>v.scene.remove(a.group));
  check(v.bots.every(b=>b.av.ch===4),'practice bots use their own office look');
  // ---------- map ----------
  check(H===64&&v.MINI.range===40,'the deck is 128 m across (was 84 m), and the mini map shows 40 m around you');
  check(v.SPAWNS.length>=16&&v.SPAWNS.every(([x,z])=>!v.blocked(V(x,v.groundAt(x,z)+.01,z),.5,1.75)),'all '+v.SPAWNS.length+' spawn points are open');
  {const far=v.SPAWNS.filter(([x,z])=>Math.max(Math.abs(x),Math.abs(z))>40).length;check(far>=8,'spawn points are spread out to the new edges ('+far+' beyond 40 m)')}
  const tall=v.solids.filter(s=>s.y1>=2.5&&s.y0<.1&&(s.x1-s.x0>=2.5||s.z1-s.z0>=2.5)).length;check(tall>=60,'walls, buildings and containers taller than a standing pilot ('+tall+' pieces at least 2.5 m high)');
  v.navBuild();
  const reach=v.SPAWNS.filter(([x,z])=>{const p=v.navPath(V(0,0,30),V(x,v.groundAt(x,z),z));return p&&p.length>0}).length;
  check(reach===v.SPAWNS.length,'every spawn point can be walked to from the middle, through the doorways ('+reach+' of '+v.SPAWNS.length+')');
  check(!v.los(V(0,1.6,12),V(40,1.6,12))&&!v.los(V(25.5,1.6,0),V(25.5,1.6,24.5))&&!v.los(V(30,1.6,45),V(30,1.6,58)),'cabinets, desk legs and the frosted glass cabins block sight from the walkway and the aisles');
  {const down=([ax,az])=>{for(let x=14.5;x<61;x+=1)for(const ez of[6.6,-6.6])if(v.los(V(x,v.OF.DESK+1.6,Math.sign(az)>=0?6.6:-6.6),V(ax,1.2,az)))return true;return false};
   check(down([25.5,0])&&down([49.5,0]),'from the edge of a desk you can shoot down at players in the aisle below')}
  check(!v.los(V(31.5,v.OF.DESK+1.6,15),V(31.5,1,12)),'under a desk you are hidden from someone standing on top of it');
  {let lines=0;for(let x=-8;x<=8;x+=4){let run=0,best=0;for(let z=-H+4;z<=H-4;z+=4){if(v.los(V(x,1.6,z),V(x,1.6,z+4)))run+=4;else run=0;best=Math.max(best,run)}if(best>=100)lines++}
    check(lines===0,'a box of paper and floor plants out on the walkway: no straight lane down it stays open for 100 m ('+lines+' lanes)')}
  check(v.solidMeshes.filter(m=>m.material&&m.material.map).length>150,'desks, cabinets, frosted glass and chairs are drawn with their own grain, doors and weave');
  // ---------- practice match, then aiming ----------
  $(D,'soloBtn').click();await sleep(1200);v.P.inv=1e12;v.bots.forEach(b=>{b.dead=true;b.respawnAt=1e12;b.av.group.visible=false});
  v.P.pos.set(0,0,30);v.P.vel.set(0,0,0);
  const aimOff=async()=>{if(v.scoped){await tap(D,'KeyE')}await sleep(30)};
  v.switchTo(1);await sleep(450);check(v.W[v.cur].scope,'sniper in hand');
  // right button: a quick tap (or a two-finger click) stays aimed, the next tap stops
  mouse(D,'mousedown',2);await sleep(60);mouse(D,'mouseup',2);D.w.dispatchEvent(new D.w.MouseEvent('mouseup',{button:2,bubbles:true}));await sleep(60);
  check(v.scoped,'a quick right click or two-finger click stays zoomed in');
  mouse(D,'mousedown',2);await sleep(40);mouse(D,'mouseup',2);await sleep(40);check(!v.scoped,'the next quick click zooms out');
  mouse(D,'mousedown',2);await sleep(400);check(v.scoped,'holding the right button zooms while held');mouse(D,'mouseup',2);await sleep(40);check(!v.scoped,'letting go after a hold zooms out');
  // Ctrl+click
  mev(D,'mousedown',{button:0,ctrlKey:true});mev(D,'mouseup',{button:0,ctrlKey:true});await sleep(40);check(v.scoped&&!v.firing,'Ctrl+click (a Mac secondary click) zooms without firing');
  mev(D,'mousedown',{button:0,ctrlKey:true});mev(D,'mouseup',{button:0,ctrlKey:true});await sleep(40);check(!v.scoped,'Ctrl+click again zooms out');
  // double-click / double-tap with the sniper
  v.inv.rail.ammo=5;await sleep(1300);
  mouse(D,'mousedown');mouse(D,'mouseup');await sleep(90);mouse(D,'mousedown');mouse(D,'mouseup');await sleep(400);
  check(v.scoped&&v.inv.rail.ammo===5,'a double-click or double-tap zooms the sniper in without firing (ammo '+v.inv.rail.ammo+')');
  mouse(D,'mousedown');await sleep(40);mouse(D,'mouseup');await sleep(30);check(v.inv.rail.ammo===4,'zoomed in, one click fires at once');
  await sleep(1300);mouse(D,'mousedown');mouse(D,'mouseup');await sleep(90);mouse(D,'mousedown');mouse(D,'mouseup');await sleep(60);check(!v.scoped,'a double-click while zoomed zooms out');
  await sleep(1300);const a0=v.inv.rail.ammo;mouse(D,'mousedown');mouse(D,'mouseup');await sleep(450);check(v.inv.rail.ammo===a0-1&&!v.scoped,'a single click while not zoomed still fires, a moment later');
  v.cfg.dblAim=false;await sleep(1300);const a1=v.inv.rail.ammo;mouse(D,'mousedown');await sleep(40);mouse(D,'mouseup');await sleep(30);check(v.inv.rail.ammo===a1-1,'with double-click zoom switched off a click fires at once');v.cfg.dblAim=true;
  // pinch on a trackpad (Chrome and Edge: wheel with Ctrl; Safari: gesture events)
  await aimOff();const w0=v.cur;wheel(D,-3,true);wheel(D,-4,true);wheel(D,-5,true);await sleep(30);check(v.scoped&&v.cur===w0,'pinching out on the trackpad zooms in and does not change weapon');
  await sleep(450);wheel(D,6,true);wheel(D,6,true);await sleep(30);check(!v.scoped,'pinching in zooms out');
  {const e=new D.w.Event('gesturechange',{cancelable:true});e.scale=1.3;D.d.dispatchEvent(e);await sleep(20);const on=v.scoped;const f=new D.w.Event('gesturechange',{cancelable:true});f.scale=.8;D.d.dispatchEvent(f);await sleep(20);
    check(on&&!v.scoped,'Safari trackpad pinch zooms in and out')}
  // two-finger scrolling no longer spins through weapons
  v.switchTo(0);await sleep(450);for(let i=0;i<8;i++){wheel(D,4);await sleep(5)}check(v.cur===0,'small trackpad scroll steps do not change weapon on their own');
  for(let i=0;i<8;i++){wheel(D,4);await sleep(5)}check(v.cur===1,'a deliberate swipe changes weapon once');
  for(let i=0;i<20;i++){wheel(D,8);await sleep(5)}check(v.cur===1,'one long swipe changes weapon only once');
  await sleep(500);wheel(D,100);check(v.cur===2,'one mouse wheel notch changes weapon at once');await sleep(300);wheel(D,-100);check(v.cur===1,'and back');
  // aim key and aim modes
  await sleep(500);await tap(D,'KeyE');check(v.scoped,'E aims');await tap(D,'KeyE');check(!v.scoped,'E again stops aiming');
  v.openSettings();check(v.KB0.aim==='KeyE'&&[...$(D,'kbList').querySelectorAll('span')].some(s=>s.textContent==='Aim · zoom'),'the aim key is listed in Controls and can be changed');const am=[...$(D,'aimRow').children];
  check(am.map(b=>b.textContent).join()==='Tap or hold,Hold,Tap to switch'&&am[0].getAttribute('aria-pressed')==='true','settings offer Tap or hold (default), Hold and Tap to switch');
  am[1].click();check(v.cfg.aimMode==='hold'&&/held/.test($(D,'aimNote').textContent),'Hold is applied and explained');v.closeSettings();
  mouse(D,'mousedown',2);await sleep(60);mouse(D,'mouseup',2);await sleep(30);check(!v.scoped,'in Hold mode a quick click does not stay aimed');
  key(D,'KeyE');await sleep(30);check(v.scoped,'in Hold mode E aims while held');key(D,'KeyE','keyup');await sleep(30);check(!v.scoped,'and stops on release');
  v.openSettings();[...$(D,'aimRow').children][2].click();v.closeSettings();
  mouse(D,'mousedown',2);await sleep(500);mouse(D,'mouseup',2);await sleep(30);check(v.scoped,'in Tap to switch mode even a long press stays aimed');mouse(D,'mousedown',2);mouse(D,'mouseup',2);await sleep(30);check(!v.scoped,'and the next press stops');
  v.openSettings();[...$(D,'aimRow').children][0].click();check($(D,'sDbl').checked,'double-click zoom is on by default');v.closeSettings();
  check([...$(D,'keysHelp').querySelectorAll('b')].some(b=>b.textContent==='Trackpad'),'the controls card explains trackpad aiming');
  // ---------- footsteps ----------
  v.initAudio();check(v.stepBufs&&v.stepBufs.length===6&&v.landBufs&&v.landBufs.length===3,'6 footstep and 3 landing variations are made when sound starts');
  const A=D.w.__audio,n0=A.nodes.length;v.sfx('step',1);v.sfx('step',1);v.sfx('land',1);
  const srcs=A.nodes.slice(n0).filter(n=>n.kind==='src');check(srcs.length===3&&srcs.every(s=>s.started&&v.stepBufs.concat(v.landBufs).includes(s.buffer)),'steps and landings play the prepared sounds');
  check(srcs[0].buffer!==srcs[1].buffer,'two steps in a row never use the same variation');
  check(A.nodes.slice(n0).filter(n=>n.kind==='osc').length===0,'no beeping oscillator tones in footsteps any more');
  check(D.errs.length===0,'no script errors'+(D.errs.length?': '+D.errs.join(' | '):''));
  console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
