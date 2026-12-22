const {JSDOM,VirtualConsole,ResourceLoader}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const three=fs.readFileSync(__dirname+'/../vendor/three.min.js','utf8')+`;THREE.WebGLRenderer=function(){this.domElement=document.createElement('canvas');this.pr=1;this.setPixelRatio=v=>{this.pr=v};this.getPixelRatio=()=>this.pr;this.shadowMap={enabled:true,type:0};this.info={render:{calls:12,triangles:34000},memory:{textures:9}};this.setSize=()=>{};this.render=(sc)=>{sc.updateMatrixWorld()}};`;
const vend=f=>fs.readFileSync(__dirname+'/../vendor/'+f,'utf8');
const MODELS=process.env.NOMODELS?false:true;
class L extends ResourceLoader{fetch(url,o){if(url.includes('three.min'))return Promise.resolve(Buffer.from(three));if(MODELS&&url.includes('GLTFLoader'))return Promise.resolve(Buffer.from(vend('GLTFLoader.js')));if(MODELS&&url.includes('SkeletonUtils'))return Promise.resolve(Buffer.from(vend('SkeletonUtils.js')));return Promise.resolve(Buffer.from(''))}}
const fetched=[];
function fakeFetch(w,opts={}){return url=>{fetched.push(url);const m=/assets\/([\w.-]+)$/.exec(url);if(!m||opts.fail)return Promise.resolve({ok:false,status:404});const b=fs.readFileSync(__dirname+'/../assets/'+m[1]);return new Promise(r=>setTimeout(()=>r({ok:true,status:200,arrayBuffer:()=>Promise.resolve(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))}),opts.delay||5))}}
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
async function open(label,opts={}){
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
    w.Peer=MockPeer;if(MODELS&&!opts.nofetch)w.fetch=fakeFetch(w,opts);
    w.addEventListener('error',e=>errs.push(label+' error '+(e.error&&e.error.stack||e.message)));
  }});
  await new Promise(r=>dom.window.addEventListener('load',r));await sleep(200);
  return{w:dom.window,d:dom.window.document,errs,label};
}
const mouse=(p,type,button=0)=>p.d.querySelector('#game canvas').dispatchEvent(new p.w.MouseEvent(type,{button,bubbles:true}));
let fails=0;const check=(c,msg)=>{console.log((c?'PASS ':'FAIL ')+msg);if(!c)fails++};
const $=(p,id)=>p.d.getElementById(id);
const waitModels=async v=>{for(let i=0;i<80&&!v.MDL.ready&&!v.MDL.fail;i++)await sleep(100)};
(async()=>{
  // ---------- the models load and dress everyone ----------
  const D=await open('D');const v=D.w.__vl,T=D.w.THREE,V=()=>new T.Vector3();
  await waitModels(v);
  check(v.MDL.ready&&!v.MDL.fail,'the 3D character and gun models load ('+v.MDL.ms+' ms, '+(v.MDL.bytes/1024).toFixed(0)+' KB)');
  check(fetched.filter(u=>/assets\/(moves|people|rifle|sniper)\.glb$/.test(u)).length===4,'the four model files are downloaded once each (moves, office people, auto rifle, sniper)');
  check(v.MDL.bytes<1.8e6,'the four model files together stay under 1.8 MB, the people\'s pictures load after ('+(v.MDL.bytes/1e6).toFixed(2)+' MB)');
  check(v.MDL.tpl.length===5,'there is an office person for each of the four characters and for the practice bots');
  check(v.MDL.clipsBy.length===5&&v.MDL.clipsBy.every(c=>['idle','walk','jog','run','cidle','cwalk','prone','die','aim','rest'].every(k=>c[k]&&c[k].tracks.length>0)),'every person has all ten moves copied onto their own skeleton');
  // ---------- the full-size office ----------
  const OF=v.OF,S=v.solids,V3=(x,y,z)=>new T.Vector3(x,y,z);
  check(!fetched.some(u=>/arena\.glb/.test(u)),'the office furniture is built in code: no furniture file to download');
  const tops=S.filter(s=>Math.abs(s.y1-OF.DESK)<.01&&s.x1-s.x0>40),seats=S.filter(s=>Math.abs(s.y1-OF.SEAT)<.01&&s.x1-s.x0>4&&s.x1-s.x0<5),keys=S.filter(s=>Math.abs(s.y1-OF.DESK-.3)<.01&&s.x1-s.x0>4);
  check(tops.length===16&&seats.length===64&&keys.length===64,'16 long desk tops 7.4 m up, with 64 desks, 64 keyboards and 64 chairs ('+tops.length+', '+keys.length+', '+seats.length+')');
  // every chair can be climbed from beside it with the double jump, and from every seat a desk is in reach
  let fromFloor=0,toDesk=0;for(const c of seats){const cx=(c.x0+c.x1)/2,cz=(c.z0+c.z1)/2;
    if([[c.x1+1,cz],[c.x0-1,cz],[cx,c.z1+1],[cx,c.z0-1]].some(([x,z])=>!v.blocked(V3(x,.05,z),.4,1.7)&&v.climbTop(V3(x,0,z))===c.y1))fromFloor++;
    const back=S.find(o=>o.y0>OF.SEAT&&o.z1-o.z0<1&&o.x0<cx&&o.x1>cx&&Math.abs((o.z0+o.z1)/2-cz)<3),dir=Math.sign(cz-(back.z0+back.z1)/2);
    const t=v.climbTop(V3(cx,c.y1,cz+dir*1.6));if(t!==null&&t>=OF.DESK-.01&&t<=OF.DESK+.31)toDesk++}
  check(fromFloor===seats.length,'every one of the '+seats.length+' chairs can be climbed from beside it with a double jump ('+fromFloor+')');
  check(toDesk===seats.length,'from every seat a double jump reaches the desk it is pulled up to ('+toDesk+')');
  check(v.climbTop(V3(0,0,0))===null&&v.climbTop(V3(tops[0].x0+6,0,tops[0].z1+1))===null,'out in the open, or straight from the floor to a desk 7.4 m up, the second jump is just a jump');
  {const ce=v.scene.getObjectByName('ceiling');check(ce&&ce.position.y===OF.CEIL&&S.some(s=>s.y1===OF.CAB+1.2),'a 34 m ceiling over oak cabinets with planters, 12 m to the top of the planter tray')}
  const solidsWith=JSON.stringify(v.solids);
  // menu: your own suit turning beside the menu
  await sleep(300);const sf=v.showFig;
  check(sf&&sf.group.visible&&sf.group.parent===v.menuCam,'on the menu your chosen suit stands beside the menu card');
  const r0=sf.group.rotation.y;await sleep(400);check(v.showFig.group.rotation.y>r0,'the menu suit turns slowly so you see it from all sides');
  check(sf.ch===v.myChar,'the menu shows the suit you picked');
  const cards=[...D.d.querySelectorAll('[data-ch]')];const other=cards.find(c=>+c.dataset.ch!==v.myChar);
  if(other){other.click();await sleep(200);check(v.showFig&&v.showFig.ch===+other.dataset.ch,'pick another suit and the menu model changes to it')}
  // into a match
  $(D,'soloBtn').click();await sleep(700);
  check(!v.showFig,'the menu model goes away once the match starts');
  const b=v.bots.find(x=>!x.dead);
  check(b&&b.av.m&&b.av.m.group.visible&&!b.av.fig.visible,'opponents are drawn with the animated model, the old blocky figure is hidden');
  {const sk=[];b.av.m.group.traverse(o=>{if(o.isSkinnedMesh)sk.push(o)});const tk=[];v.showFig&&v.showFig.group.traverse(o=>{if(o.isSkinnedMesh)tk.push(o)});
   check(sk.length>0&&sk.every(o=>o.material.skinning===true)&&tk.every(o=>o.material.skinning===true),'the animated bodies are drawn with skinning on, so they move instead of standing frozen in a T pose ('+sk.length+' skinned meshes)')}
  check(b.av.parts.length===11&&b.av.parts.filter(p=>p.userData.head).length===2,'every opponent still has the same 11 hit zones, 2 of them the head, so hits stay as fair as before');
  // the hidden hit zones still take hits
  const hp=b.av.parts.find(p=>p.userData.head);hp.updateMatrixWorld(true);const hpos=hp.getWorldPosition(V());
  const rc=new T.Raycaster(hpos.clone().add(new T.Vector3(0,0,3)),new T.Vector3(0,0,-1));const hit=rc.intersectObjects(b.av.parts,false)[0];
  check(hit&&hit.object.userData.head,'a shot at a hidden head zone still counts as a head hit');
  // the model's head stays on the head hit zone while standing, crouching and lying down
  const off=st=>{v.setStancePose(b.av,st);b.stance=st;for(let i=0;i<40;i++)v.walkAnim(b.av,0,1/30);b.av.group.updateMatrixWorld(true);const hb=b.av.m.group.getObjectByName('Cabeca').getWorldPosition(V());hp.updateMatrixWorld(true);const hq=hp.getWorldPosition(V());return hb.distanceTo(hq)};
  const o0=off(0),o1=off(1),o2=off(2);
  check(o0<.25,'standing, the model\'s head sits on the head hit zone ('+(o0*100|0)+' cm)');
  check(o1<.3,'crouching, the model\'s head sits near the head hit zone ('+(o1*100|0)+' cm)');
  check(o2<.3,'lying down, the model\'s head stays near the head hit zone ('+(o2*100|0)+' cm)');
  b.av.stance=0;b.stance=0;
  // animation follows movement
  const f=b.av.m;for(let i=0;i<60;i++)v.mdlAnim(f,0,0,1/30,0);const idleW=f.w.idle;for(let i=0;i<60;i++)v.mdlAnim(f,0,6.5,1/30,0);
  check(idleW>.9&&f.w.idle<.1&&(f.w.run+f.w.jog)>.9,'standing still plays the idle, moving fast blends to the run');
  for(let i=0;i<60;i++)v.mdlAnim(f,1,2,1/30,0);check(f.w.cwalk>.9,'crouch moving plays the crouch walk');
  for(let i=0;i<60;i++)v.mdlAnim(f,0,0,1/30,0);check(f.gun.visible&&!f.snipe.visible,'with the auto rifle out, the model holds the rifle');
  for(let i=0;i<5;i++)v.mdlAnim(f,0,0,1/30,1);check(!f.gun.visible&&f.snipe.visible,'switch to the sniper and the model holds the sniper');
  for(let i=0;i<5;i++)v.mdlAnim(f,0,0,1/30,2);check(!f.gun.visible&&!f.snipe.visible,'with the blade or a grenade out, no gun is shown');
  // every gun points where its owner faces: all people, both rifles, every move, turned any way
  {const T=D.w.THREE,moves=[['idle',0,0],['walk',0,2],['jog',0,5],['run',0,9],['crouch',1,0],['crouch walk',1,2],['at rest',0,0,1]],yaws=[0,1.2,-2.5,Math.PI];let worst=1,bad=[],tried=0,behind=0;
   for(let ch=0;ch<v.MDL.tpl.length;ch++)for(const [mv,st,spd,rel] of moves)for(const yaw of yaws)for(const wid of[0,1]){
     const fg=v.mdlFigure(ch,0);fg.relaxed=!!rel;const holder=new T.Group();holder.rotation.y=yaw;holder.add(fg.group);for(let i=0;i<40;i++)v.mdlAnim(fg,st,spd,1/30,wid);holder.updateMatrixWorld(true);
     const g=wid?fg.snipe:fg.gun,dir=new T.Vector3(0,0,-1).transformDirection(g.matrixWorld),face=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),d=dir.dot(face);
     const hand=g.parent.getWorldPosition(new T.Vector3()),tip=new T.Vector3(0,0,-.8).applyMatrix4(g.matrixWorld),chest=fg.obj.getObjectByName('Peito').getWorldPosition(new T.Vector3());
     if(tip.clone().sub(chest).dot(face)<hand.clone().sub(chest).dot(face))behind++;
     tried++;if(!rel)worst=Math.min(worst,d);if(d<(rel?-.2:.75))bad.push(ch+' '+mv+' '+yaw.toFixed(1)+' '+(wid?'sniper':'rifle')+' '+d.toFixed(2));v.MDL.figs.delete(fg)}
   check(!bad.length&&behind===0&&tried===v.MDL.tpl.length*moves.length*yaws.length*2,'every gun points the way its owner faces, never backwards: '+tried+' checks over '+v.MDL.tpl.length+' people, both rifles, '+moves.map(m=>m[0]).join(', ')+' and four turns (worst aim '+worst.toFixed(2)+(bad.length?', wrong: '+bad.slice(0,4).join('; '):'')+')')}
  // death: the body falls, then disappears
  v.damageBot(b,999,0);check(b.av.group.visible&&b.av.m.dying,'an eliminated opponent plays a fall instead of vanishing');
  await sleep(3200);check(!b.av.group.visible,'the fallen body goes away a few seconds later');
  // first person: real gun models, and the sight stays clear
  v.P.pitch=0;v.RC.p=0;v.RC.y=0;let meshes=0;v.vm.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position.count>300)meshes++});
  check(meshes>0,'your own auto rifle in first person uses the real gun model');
  v.inv.carbine.ammo=30;mouse(D,'mousedown',2);await sleep(650);v.camera.updateMatrixWorld(true);
  const solid=hs=>hs.some(h=>!h.object.isSprite&&!(h.object.material&&h.object.material.transparent));const asp=v.camera.aspect;let blocked=0,tot=0;
  for(let a=0;a<6.28;a+=.4)for(const r of[0,.02,.04,.06]){tot++;rc.setFromCamera(new T.Vector2(Math.cos(a)*r/asp,Math.sin(a)*r),v.camera);if(solid(rc.intersectObjects(v.vm.children,true)))blocked++}
  check(blocked===0,'aiming the real auto rifle, nothing solid covers the middle of the sight ('+blocked+' of '+tot+' points)');
  mouse(D,'mouseup',2);await sleep(300);
  // your arms are your own character's: sleeve, cuff and hand cut from the body, fingers curled
  const sl=[];v.vm.traverse(o=>{if(o.isMesh&&o.userData.realArm)sl.push(o)});
  check(sl.length===2&&sl.every(o=>o.material===v.MDL.armMat[v.myChar]),'in first person you see both arms of your own character, in their own sleeves');
  check(sl.every(o=>{o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;return b.max.z-b.min.z<.75&&b.min.z>-.2&&o.geometry.index.count/3>300}),'each arm is a real sleeve and hand (not a box), and stops before the bottom of the screen');
  // your own body when you go down
  v.P.hp=1;v.hurt(50,{});await sleep(200);
  check(v.P.dead&&v.selfFig&&v.selfFig.group.visible&&v.selfFig.dying,'when you go down you see your own suit fall');
  check(v.selfFig.ch===v.myChar,'the fallen body is the suit you picked');
  // settings: the models can be turned off and back on
  const cb=$(D,'sMdl');cb.checked=false;cb.dispatchEvent(new D.w.Event('change'));await sleep(50);
  const b2=v.bots[0];check(!b2.av.m&&b2.av.fig.visible,'turning off 3D models in settings brings back the light blocky figures');
  cb.checked=true;cb.dispatchEvent(new D.w.Event('change'));await sleep(50);check(!!v.bots[0].av.m,'turning them back on dresses everyone again');
  check(D.errs.length===0,'no errors'+(D.errs.length?': '+D.errs[0]:''));
  // ---------- if the models can't load, the game still plays ----------
  const F=await open('F',{fail:true});const vf=F.w.__vl;await waitModels(vf);
  check(!vf.MDL.ready&&!!vf.MDL.fail,'when the model files can\'t be downloaded the game notices');
  check(JSON.stringify(vf.solids)===solidsWith,'the office, its cover and everything you climb are exactly the same with or without the model files ('+vf.solids.length+' boxes)');
  $(F,'soloBtn').click();await sleep(500);const bf=vf.bots[0];
  check(!bf.av.m&&bf.av.fig.visible&&bf.av.parts.length===11,'and plays on with the blocky figures and the same hit zones');
  vf.damageBot(bf,999,0);check(!bf.av.group.visible,'without models an eliminated opponent disappears at once, as before');
  check(F.errs.length===0,'no errors without models'+(F.errs.length?': '+F.errs[0]:''));
  // ---------- a browser with no 3D graphics gets a clear message ----------
  {const vc=new VirtualConsole();const noGL=three+";THREE.WebGLRenderer=function(){throw new Error('Error creating WebGL context.')};";
   class L2 extends L{fetch(url,o){if(url.includes('three.min'))return Promise.resolve(Buffer.from(noGL));return super.fetch(url,o)}}
   const N=new JSDOM(html,{runScripts:'dangerously',resources:new L2(),pretendToBeVisual:true,virtualConsole:vc,url:'https://example.test/',beforeParse(w){w.HTMLCanvasElement.prototype.getContext=()=>null;w.fetch=()=>Promise.resolve({ok:false,status:404});w.Peer=MockPeer}});
   for(let i=0;i<40&&!N.window.document.getElementById('noGL');i++)await sleep(100);const m=N.window.document.getElementById('noGL');
   check(!!m&&/needs 3D graphics/.test(m.textContent)&&/WebGL/.test(m.textContent),'a browser without 3D graphics (WebGL) shows a clear message instead of an empty menu');N.window.close()}
  console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0);
})();
