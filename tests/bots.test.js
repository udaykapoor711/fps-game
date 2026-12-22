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
  // difficulty chips
  const chips=[...$(D,'soloDiff').querySelectorAll('button')];
  check(chips.map(b=>b.textContent).join()==='Easy,Normal,Hard','practice offers Easy, Normal and Hard drones');
  check(chips[1].getAttribute('aria-pressed')==='true'&&v.botDiff==='normal','Normal is the default');
  chips[2].click();check(v.botDiff==='hard'&&D.w.localStorage.getItem('voidline.diff')==='"hard"'&&chips[2].getAttribute('aria-pressed')==='true','choosing Hard is applied and remembered');
  chips[1].click();
  // navigation grid
  v.navBuild();const {navOk,navH,navCov}=v.nav;let ok=0;for(const x of navOk)ok+=x;
  const NN=v.NAV_N,NO=v.NAV_O,HF=v.HALF;check(ok>NN*NN*.55&&ok<NN*NN,'walkable cells found ('+ok+' of '+NN*NN+')');
  check(navCov.length>60,'cover spots found next to obstacles ('+navCov.length+')');
  const k=(x,z)=>(x+NO)*NN+(z+NO);
  check(navOk[k(31,15)]&&navH[k(31,15)]>7.3,'a desk top is walkable, 7.4 m up ('+navH[k(31,15)].toFixed(1)+' m)');
  check(navOk[k(0,0)]&&navH[k(0,0)]===0,'the walkway floor is walkable');
  check(!navOk[k(HF-1,0)]&&!navOk[k(0,-(HF-1))],'outer walls are not walkable');
  const blk=p=>v.scene&&D.w.__vl.los?false:false;
  const pathOk=(pa)=>{for(let i=1;i<pa.length;i++){const a=pa[i-1],b=pa[i];if(Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))>1||b.y-a.y>v.CLIMB)return false}return true}; // no step higher than a double jump reaches
  const p1=v.navPath(V(-30,0,-30),V(30,0,30));
  check(p1&&p1.length>30&&pathOk(p1),'path across the deck from corner to corner ('+(p1?p1.length:0)+' cells)');
  let len=0;if(p1)for(let i=1;i<p1.length;i++)len+=Math.hypot(p1[i].x-p1[i-1].x,p1[i].z-p1[i-1].z);
  check(p1&&len<1.5*Math.hypot(60,60),'the path is reasonably direct ('+len.toFixed(0)+' m against '+Math.hypot(60,60).toFixed(0)+' m straight)');
  const p2=v.navPath(V(0,0,0),V(31,7.4,15));const top=p2&&p2[p2.length-1];
  check(p2&&top.y>7.3&&pathOk(p2)&&p2.some(p=>Math.abs(p.y-v.OF.SEAT)<.05),'path from the walkway up onto a desk, by way of a chair seat ('+(p2?p2.length:0)+' cells, ends at '+(top?top.y.toFixed(1):'?')+' m)');
  check(!p2||p2.every((p,i)=>!i||p.y-p2[i-1].y<v.OF.DESK-.5),'no step in it goes straight from the floor to a desk top');
  // practice
  $(D,'soloBtn').click();await sleep(150);v.P.inv=1e12;
  check(v.bots.every(b=>!b.dead&&b.ammo===24),'drones start alive with a full magazine ('+v.bots.map(b=>b.dead+':'+b.state+':'+b.ammo).join(' ')+')');
  const park=(b,x,z)=>{b.pos.set(x,v.standY(x,z),z);b.vel.set(0,0,0);b.path=null;b.state='patrol';b.know=null;b.knowAt=-99;b.dead=false;b.av.group.visible=true;b.stance=0;b.wantCover=false;b.reloadAt=0;b.ammo=24;b.nextShot=0;b.pathAt=-9;b.stuck=0};
  const hold=b=>{b.dead=true;b.respawnAt=1e12;b.av.group.visible=false};
  // find an open lane for line-of-sight tests
  let lane=null;for(let z=-36;z<=36&&!lane;z+=1.5)for(let x=-24;x<=24&&!lane;x+=2){let c=v.standY(x,z)===0&&v.standY(x+15,z)===0;for(const y of[.4,1,1.6])if(!v.los(V(x,y,z),V(x+16,y,z)))c=false;if(c)lane=[x,z]}
  check(!!lane,'found an open lane for the tests');
  const [b0,b1,b2]=v.bots;hold(b1);hold(b2);
  const placeP=(x,z,yaw)=>{v.P.pos.set(x,0,z);v.P.vel.set(0,0,0);v.P.yaw=yaw;v.P.stance=0};
  // reaction time per difficulty: time from first sight to first shot
  const react=async diff=>{D.w.__vl;chips[{easy:0,normal:1,hard:2}[diff]].click();placeP(lane[0],lane[1],Math.PI/2);park(b0,lane[0]+15,lane[1]);b0.yaw=Math.PI/2;b0.spotAt=-1;
    const t0=Date.now();while(b0.ammo===24&&Date.now()-t0<4000)await sleep(10);return (Date.now()-t0)/1000};
  const rh=await react('hard'),re=await react('easy');chips[1].click();
  check(b0.state==='engage','a drone that sees you engages');
  check(rh<re&&re>=.9&&rh>=.25,'hard drones shoot sooner after spotting you ('+rh.toFixed(2)+' s) than easy ones ('+re.toFixed(2)+' s)');
  // magazine and reload
  b0.ammo=1;b0.nextShot=0;await sleep(800);
  check(b0.reloadAt>0&&b0.ammo===0,'an empty drone reloads instead of firing');
  {const t1=Date.now();while(b0.reloadAt&&Date.now()-t1<4000)await sleep(10)}check(b0.ammo>=23,'after reloading it has a full magazine again');
  // a drone facing away does not notice you at range, but hears your shot
  placeP(lane[0],lane[1],Math.PI/2);park(b0,lane[0]+15,lane[1]);b0.yaw=-Math.PI/2;b0.know=null;b0.knowAt=-99;b0.path=[];b0.pi=0;b0.pathAt=1e12;await sleep(400);
  check(b0.state==='patrol'&&b0.ammo===24,'a drone facing away does not see you at 15 m');
  b0.pathAt=-9;v.botsHear(v.P.pos.clone(),42);await sleep(100);
  check(b0.state==='hunt'||b0.state==='engage','hearing a shot sends it hunting ('+b0.state+')');
  // gunfire from the player is heard
  park(b0,lane[0]+15,lane[1]);b0.yaw=-Math.PI/2;b0.path=[];b0.pi=0;b0.pathAt=1e12;v.P.yaw=0;await sleep(100);
  const can=D.d.querySelector('#game canvas');can.dispatchEvent(new D.w.MouseEvent('mousedown',{button:0,bubbles:true}));await sleep(120);D.w.dispatchEvent(new D.w.MouseEvent('mouseup',{button:0,bubbles:true}));can.dispatchEvent(new D.w.MouseEvent('mouseup',{button:0,bubbles:true}));await sleep(100);
  check(b0.knowAt>0&&b0.state!=='patrol','your own gunfire alerts a nearby drone ('+b0.state+')');
  // hunting walks it toward where it heard you
  placeP(lane[0],lane[1],Math.PI/2);park(b0,30,30);b0.yaw=0;v.botsHear(V(-25,0,-25),99);v.P.pos.set(-25,0,-25);v.P.dead=false;v.P.stance=2;
  const d0=Math.hypot(b0.pos.x+25,b0.pos.z+25);let maxStuck=0;for(let i=0;i<40;i++){await sleep(100);maxStuck=Math.max(maxStuck,b0.stuck)}
  const d1=Math.hypot(b0.pos.x+25,b0.pos.z+25);v.P.stance=0;
  check(d0-d1>10,'a hunting drone follows its path toward the sound ('+d0.toFixed(0)+' m to '+d1.toFixed(0)+' m in 4 s)');
  // walk animation
  check(Math.abs(b0.av.hipL.rotation.x)>.05||Math.abs(b0.av.hipR.rotation.x)>.05,'its legs swing while it walks');
  b0.dead=true;b0.respawnAt=1e12;await sleep(50);
  // cover: hurt it and make it take cover
  // find a spot where the drone stands in the open, in your sight, with cover a few metres away
  let sc=null;for(const kk of navCov){if(sc)break;const x=Math.floor(kk/NN)-NO,z=kk%NN-NO,y=navH[kk];if(y>.1)continue;
    for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]])for(const sd of[1,-1]){const T=V(x+dx*12,1.62,z+dz*12),B=V(x-dz*4*sd,0,z+dx*4*sd); // the drone stands in the open a few metres to the side of the coverif(Math.abs(T.x)>HF-4||Math.abs(T.z)>HF-4||Math.abs(B.x)>HF-4||Math.abs(B.z)>HF-4)continue;
      if(!v.los(T,V(x,1,z))&&v.los(T,V(B.x,1.6,B.z))&&v.standY(B.x,B.z)===0&&v.standY(T.x,T.z)===0&&!v.blocked(V(T.x,.5,T.z),.42,1.2)&&!v.blocked(V(B.x,.5,B.z),.42,1.2)){sc={T,B};break}}}
  check(!!sc,'found a test spot with nearby cover');
  const T0=sc.T;placeP(T0.x,T0.z,0);park(b0,sc.B.x,sc.B.z);
  const c=v.findCover(b0,T0);
  check(c&&!v.los(T0,V(c.x,c.y+1,c.z)),'cover spot chosen is hidden from you when crouched ('+(c?c.distanceTo(b0.pos).toFixed(1)+' m away':'none')+')');
  b0.wantCover=true;let reached=false,crouched=false;for(let i=0;i<60;i++){await sleep(100);if(b0.state==='cover'&&(!b0.path||b0.pi>=b0.path.length))reached=true;if(b0.stance===1&&b0.av.stance===1)crouched=true;if(crouched)break}
  check(reached&&crouched,'a hurt drone runs to cover and crouches there');
  if(crouched){const h=V(b0.pos.x,b0.pos.y+1,b0.pos.z);check(!v.los(T0,h),'in cover its head is hidden from you')}
  await sleep(4500);check(b0.state!=='cover'&&b0.stance===0,'it comes back out of cover after a few seconds ('+b0.state+')');
  // damage reaction
  park(b0,30,-30);b0.yaw=0;v.damageBot(b0,10,'carbine');check(b0.hp===90&&b0.knowAt>0&&b0.state==='hunt','being shot makes it come for you');
  // flanking picks a point off to the side
  park(b0,0,30);b0.know=V(0,0,0);b0.knowAt=1e9;let side=0;for(let i=0;i<10;i++){const f=v.flankPoint(b0);if(f)side=Math.max(side,Math.abs(f.x))}
  check(side>5,'flanking routes go around to the side ('+side.toFixed(0)+' m off the direct line)');
  // free roam: no drone gets stuck in geometry
  for(const b of v.bots){b.dead=true;b.respawnAt=0}v.P.pos.set(-58,0,-61);v.P.stance=2; // you lie hidden in a glass cabin, so they roam instead of fightingv.P.dead=false;
  const start=v.bots.map(b=>({p:b.pos.clone(),d:0})),prev=v.bots.map(b=>b.pos.clone());
  await sleep(300);for(let i=0;i<v.bots.length;i++)prev[i].copy(v.bots[i].pos);
  for(let t=0;t<150;t++){await sleep(100);v.bots.forEach((b,i)=>{start[i].d+=Math.hypot(b.pos.x-prev[i].x,b.pos.z-prev[i].z);prev[i].copy(b.pos)})}
  check(start.every(s=>s.d>20),'drones keep moving around the map for 15 s ('+start.map(s=>s.d.toFixed(0)).join(', ')+' m)');
  check(v.bots.every(b=>Math.abs(b.pos.x)<HF-1.3&&Math.abs(b.pos.z)<HF-1.3&&b.pos.y>=0),'drones stay inside the deck');
  check(D.errs.length===0,'no script errors'+(D.errs.length?': '+D.errs.join(' | '):''));
  console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
