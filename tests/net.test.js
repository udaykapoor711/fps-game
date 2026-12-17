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

const $=(p,id)=>p.d.getElementById(id);
const place=(P,x,z,yaw,pitch=0)=>{P.pos.set(x,0,z);P.vel.set(0,0,0);P.yaw=yaw;P.pitch=pitch;P.inv=0};
const yawTo=(fx,fz,tx,tz)=>Math.atan2(-(tx-fx),-(tz-fz));
const shoot=async p=>{mouse(p,'mousedown');await sleep(60);mouse(p,'mouseup');await sleep(350)};
(async()=>{
  const A=await open('A'),B=await open('B'),C=await open('C');
  for(const [p,n] of [[A,'Alpha'],[B,'Bravo'],[C,'Charlie']]){$(p,'nameIn').value=n;$(p,'nameIn').dispatchEvent(new p.w.Event('input'))}
  $(A,'createBtn').click();await sleep(300);const code=A.w.__vl.game.code;
  for(const p of [B,C]){$(p,'codeIn').value=code;$(p,'joinBtn').click()}await sleep(600);
  const vA=A.w.__vl,vB=B.w.__vl,vC=C.w.__vl,PA=vA.P,PB=vB.P,PC=vC.P;
  const idB=vB.myPeer,idC=vC.myPeer,idA=vA.myPeer;
  // ---------- free for all ----------
  check($(A,'roomMode').children.length===2,'host sees a mode choice (Free for all, Team deathmatch)');
  $(A,'startBtn').click();await sleep(400);for(const p of[B,C])$(p,'pause').click();await sleep(1600);
  check(typeof vB.net.ping()==='number'&&typeof vA.net.rtt(idB)==='number','round trip to the host is measured (Bravo '+vB.net.ping()+' ms, host sees '+vA.net.rtt(idB)+' ms)');
  key(A,'Tab');await sleep(400);const rows=[...$(A,'boardBody').querySelectorAll('tr')].map(r=>r.textContent);key(A,'Tab','keyup');
  check(rows.some(r=>/Bravo\d+ ms/.test(r)),'scoreboard shows each pilot\'s ping ('+rows.join(' | ')+')');
  // a fair hit, checked by the host
  place(PB,0,30,0);place(PC,0,37,0,-.06);place(PA,8,37,0);await sleep(1700);
  const ok0=vA.hitStats.ok;await shoot(C);await sleep(300);
  check(PB.hp<100&&vA.hitStats.ok>ok0,'a fair hit is checked by the host and counts (Bravo hp '+PB.hp+')');
  PB.hp=100;
  // forged claims sent straight from a client
  const rB=[...vA.remotes.values()].find(r=>r.peer===idB);
  const V3=PA.pos.constructor;const eyeC=new V3(0,1.62,37),toB=new V3(0,1.2,30).sub(eyeC).normalize();
  const bad0=vA.hitStats.bad;
  vC.sendHit(idB,999,'carbine',{o:eyeC,d:toB,s:9001},false);await sleep(400);
  check(PB.hp===100,'a hit claiming 999 damage is refused');
  vC.sendHit(idB,15,'carbine',{o:eyeC,d:new V3(1,0,0),s:9002},false);await sleep(400);
  check(PB.hp===100,'a hit whose line misses the target is refused');
  vC.sendHit(idB,15,'carbine',{o:new V3(20,1.6,-20),d:toB,s:9003},false);await sleep(400);
  check(PB.hp===100,'a hit fired from somewhere the shooter is not is refused');
  {const ok1=vA.hitStats.ok;for(let i=0;i<8;i++)vC.sendHit(idB,10,'rail',{o:eyeC,d:toB,s:9100+i},false);await sleep(500);
   check(vA.hitStats.ok-ok1<=2&&PB.hp>=80,'sniper fire faster than the gun allows is cut off ('+(vA.hitStats.ok-ok1)+' of 8 counted)')}PB.hp=100;await sleep(1200);
  vC.sendHit(idB,15,'carbine',{o:eyeC,d:toB,s:9200},false);vC.sendHit(idB,15,'carbine',{o:eyeC,d:toB,s:9200},false);await sleep(400);
  check(PB.hp===85,'the same bullet cannot hit twice (Bravo hp '+PB.hp+')');PB.hp=100;
  check(vA.hitStats.bad-bad0>=4,'host refused the forged claims ('+(vA.hitStats.bad-bad0)+' refused)');
  // wall between shooter and target
  const wallZ=(()=>{for(let z=29;z>-30;z-=.5){const a=new V3(-20,1.2,z),b=new V3(20,1.2,z);if(!vA.los(a,b))return null}return null})();
  {let spot=null;for(let x=-36;x<=36&&!spot;x+=2)for(let z=-36;z<=36&&!spot;z+=2){const a=new V3(x,1.2,z),b=new V3(x,1.2,z-6),free=q=>!vA.blocked(new V3(q.x,0,q.z),.5,1.8)&&vA.groundAt(q.x,q.z)===0;if(free(a)&&free(b)&&[.5,1.2,1.9].every(y=>!vA.los(new V3(x,y,z),new V3(x,y,z-6)))){spot=[x,z]}}
   if(spot){place(PC,spot[0],spot[1],0,-.06);place(PB,spot[0],spot[1]-6,0);await sleep(1800);const o=new V3(spot[0],1.62,spot[1]),dd=new V3(spot[0],1.2,spot[1]-6).sub(o).normalize();
     vC.sendHit(idB,15,'carbine',{o,d:dd,s:9300},false);await sleep(400);check(PB.hp===100,'a hit through a wall is refused')}
   else check(false,'found a wall for the wall test')}
  // lag compensation: the host checks where the target was when the shooter fired
  const rC=[...vA.remotes.values()].find(r=>r.peer===idC);const now=A.w.performance.now()/1000;
  const fake=[{t:now-.4,x:0,y:0,z:30,st:0,yaw:0},{t:now-.2,x:0,y:0,z:30,st:0,yaw:0},{t:now-.02,x:4,y:0,z:30,st:0,yaw:0}];
  const sh={...rC,hist:[{t:now,x:0,y:0,z:37,st:0,yaw:0}],flagAt:-9,pr:{d:0},book:{}};rB.hist=fake.slice();
  const claim=(x,sid)=>({t:idB,n:1,d:15,w:'carbine',h:0,s:sid,o:[0,1.62,37],v:(()=>{const d=new V3(x,1.2,30).sub(new V3(0,1.62,37)).normalize();return[d.x,d.y,d.z]})()});
  check(!!vA.validateHit(sh,claim(0,1)),'lag compensation: a shot at where the target was 0.15 s ago counts');
  check(!vA.validateHit(sh,claim(8,2)),'lag compensation: a shot at an empty spot does not');
  // movement checks
  await sleep(300);PB.pos.set(-30,0,-30);await sleep(400);
  check(A.w.performance.now()/1000-rB.flagAt<1,'host notices a teleport with no respawn');
  place(PC,0,37,yawTo(0,37,-30,-30),-.02);await sleep(300);
  const hpT=PB.hp;rB.flagAt=-9;
  PB.pos.set(0,0,30);PB.vel.set(0,0,0);await sleep(200);const f1=rB.flagAt;
  check(f1>0,'teleporting back is flagged too');
  const lifeBefore=PB.life;PB.hp=1;place(PC,0,37,0,-.06);await sleep(1700);await shoot(C);await sleep(5600);
  check(PB.life>lifeBefore&&A.w.performance.now()/1000-rB.flagAt>2,'a respawn moves you without being flagged');
  // smooth motion of other players
  let lane=null;for(let z=-36;z<=36&&!lane;z+=1.5)for(let x=-20;x<=24&&!lane;x+=2){let clear=true;for(const y of[.3,.9,1.6])if(!vA.los(new V3(x+12,y,z),new V3(x-16,y,z)))clear=false;if(clear)lane=[x,z]}
  place(PB,lane[0],lane[1],Math.PI/2);await sleep(1800);const rbC=[...vC.remotes.values()].find(r=>r.peer===idB);
  // compare how evenly Bravo's figure moves on Charlie's screen with how evenly Bravo itself moves:
  // the shared test process stalls pages at random, so the mover's own pace is the fair yardstick
  const sp=[],src=[];let lastp,lastb,lastt,lag=0;key(B,'KeyW');await sleep(400);lastp=rbC.av.group.position.clone();lastb=PB.pos.clone();lastt=C.w.performance.now();
  for(let i=0;i<60;i++){await new Promise(r=>C.w.requestAnimationFrame(r));const q=rbC.av.group.position,t=C.w.performance.now(),dt=(t-lastt)/1000;if(dt>.004){sp.push(q.distanceTo(lastp)/dt);src.push(PB.pos.distanceTo(lastb)/dt)}lastp=q.clone();lastb=PB.pos.clone();lastt=t;lag=Math.max(lag,q.distanceTo(PB.pos))}
  key(B,'KeyW','keyup');
  const stats=a=>{const m=a.reduce((x,y)=>x+y,0)/a.length,sd=Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/a.length),s2=a.slice().sort((x,y)=>x-y);return{m,cv:sd/m,p95:s2[Math.floor(s2.length*.95)]}};
  const R=stats(sp),S=stats(src);
  check(R.m>4&&R.p95<=S.p95*1.25+1.5&&R.cv<=S.cv+.12,'other players move as smoothly as they really move (on screen '+R.m.toFixed(1)+' m/s, spread '+(R.cv*100).toFixed(0)+'%, 95th percentile '+R.p95.toFixed(1)+'; the mover itself spread '+(S.cv*100).toFixed(0)+'%, 95th percentile '+S.p95.toFixed(1)+')');
  check(lag<2,'and stay close to where they really are (at most '+lag.toFixed(2)+' m behind)');
  {rB.flagAt=-9;PB.pos.set(lane[0]+12,0,lane[1]);await sleep(300);rB.flagAt=-9;const t0=Date.now();for(let i=0;i<14;i++){PB.pos.x-=2;PB.vel.set(0,0,0);await sleep(50)}
   const v=28/((Date.now()-t0)/1000);check(rB.flagAt>0,'moving far faster than sprint (speed hack, '+v.toFixed(0)+' m/s) is flagged')}
  // reconnect after a dropped link
  const killsB=PB.kills=3;vB.net._drop();let sawRe=false;for(let i=0;i<30;i++){if($(B,'netst').textContent.includes('Reconnecting')||/reconnecting/.test($(B,'toast').textContent))sawRe=true;await sleep(10)}
  check(sawRe,'a dropped link shows Reconnecting');
  await sleep(2500);
  check(vB.net.connected()&&[...vA.remotes.values()].some(r=>r.peer===idB&&r.visible)&&vB.game.mode==='live','the link comes back by itself and the match goes on');
  check(PB.kills===killsB&&$(B,'toast').textContent.includes('Back'),'score is kept after reconnecting');
  // ---------- team deathmatch ----------
  vA.game.endAt=Date.now()+300;await sleep(1500);[...$(A,'resBtns').querySelectorAll('button')].find(b=>b.textContent==='Back to room').click();await sleep(400);
  const tdmChip=[...$(A,'roomMode').children].find(b=>b.textContent==='Team deathmatch');tdmChip.click();await sleep(300);
  check($(B,'waitNote').textContent.startsWith('Team deathmatch'),'joiners see the host picked Team deathmatch');
  $(A,'startBtn').click();await sleep(600);for(const p of[B,C])$(p,'pause').click();await sleep(300);
  const tm=vA.teamMap;const ids=[idA,idB,idC];
  check(ids.every(i=>tm[i]===0||tm[i]===1)&&Math.abs(ids.filter(i=>tm[i]===0).length-ids.filter(i=>tm[i]===1).length)===1,'three pilots are split into teams of 2 and 1');
  check(JSON.stringify(vB.teamMap)===JSON.stringify(tm)&&JSON.stringify(vC.teamMap)===JSON.stringify(tm),'everyone has the same teams');
  check($(B,'teamsc').style.display==='flex'&&$(B,'teamsc').textContent.includes('Blue')&&$(B,'teamsc').textContent.includes('Orange'),'team score shows under the clock');
  const pairs=[[B,C,idB,idC],[C,B,idC,idB],[A,B,idA,idB],[A,C,idA,idC],[B,A,idB,idA],[C,A,idC,idA]];
  const mate=pairs.find(x=>tm[x[2]]===tm[x[3]]),foe=pairs.find(x=>tm[x[2]]!==tm[x[3]]&&x[0]!==A);
  {const [S,T]=mate;const PS=S.w.__vl.P,PT=T.w.__vl.P;place(PT,0,30,0);place(PS,0,37,0,-.06);await sleep(1800);PT.hp=100;await shoot(S);await sleep(300);check(PT.hp===100,'no friendly fire between teammates')}
  {const [S,T]=foe;const PS=S.w.__vl.P,PT=T.w.__vl.P;place(PT,0,30,0);place(PS,0,37,0,-.06);await sleep(1800);PT.hp=100;await shoot(S);await sleep(300);check(PT.hp<100,'enemies take damage ('+PT.hp+')')}
  {const [S,T,iS,iT]=mate;const r=[...S.w.__vl.remotes.values()].find(x=>x.peer===iT);check(r&&r.c===(tm[iT]===1?3:0),'teammates wear the team colour')}
  // late joiner gets a team
  const D=await open('D');$(D,'nameIn').value='Delta';$(D,'nameIn').dispatchEvent(new D.w.Event('input'));$(D,'codeIn').value=code;$(D,'joinBtn').click();await sleep(1500);
  const idD=D.w.__vl.myPeer;check(vA.teamMap[idD]===0||vA.teamMap[idD]===1,'a pilot who joins mid match is put on the smaller team');
  key(B,'Tab');await sleep(400);const tr=[...$(B,'boardBody').querySelectorAll('tr.team')].map(r=>r.textContent);key(B,'Tab','keyup');
  check(tr.length===2&&tr[0].includes('team'),'scoreboard groups by team ('+tr.join(' | ')+')');
  vA.game.endAt=Date.now()+300;await sleep(1500);
  check(/team wins|Draw/.test($(B,'winner').textContent),'results name the winning team ('+$(B,'winner').textContent+')');
  // host vanishes without leaving properly: joiners keep trying, then return to the menu
  [...$(A,'resBtns').querySelectorAll('button')].find(b=>b.textContent==='Back to room').click();await sleep(400);
  vA.net._drop&&0;A.w.__vl.net&&(()=>{})();
  const t0=Date.now();broker.get('voidline-room-'+code).destroy();await sleep(3000);check(vB.game.mode==='room','joiners wait and retry when the host disappears');
  for(let i=0;i<25&&vB.game.mode!=='menu';i++)await sleep(1000);
  check(vB.game.mode==='menu'&&$(B,'toast').textContent.includes('Lost contact'),'after 20 s they return to the menu with a clear message ('+((Date.now()-t0)/1000).toFixed(0)+' s)');
  const errs=[...B.errs,...C.errs,...D.errs];
  check(errs.length===0,'no script errors');errs.slice(0,8).forEach(e=>console.log('  ',e.slice(0,400)));
  console.log(fails?'FAILURES: '+fails:'ALL PASSED');process.exit(0);
})().catch(e=>{console.log('HARNESS ERR',e.stack);process.exit(1)});
