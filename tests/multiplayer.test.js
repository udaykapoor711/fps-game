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
(async()=>{
  const A=await open('A'),B=await open('B'),C=await open('C');
  for(const [p,n] of [[A,'Alpha'],[B,'Bravo'],[C,'Charlie']]){p.d.getElementById('nameIn').value=n;p.d.getElementById('nameIn').dispatchEvent(new p.w.Event('input'))}
  await sleep(100);
  check(!A.d.getElementById('createBtn').disabled,'rooms available, create enabled');
  A.d.getElementById('createBtn').click();await sleep(300);
  const code=A.w.__vl.game.code;check(/^[a-z0-9]{5}$/.test(code),'room code made: '+code.toUpperCase());
  check(A.d.getElementById('codeShow').textContent===code.toUpperCase(),'code shown');
  for(const p of [B,C]){p.d.getElementById('codeIn').value=code.toUpperCase();p.d.getElementById('joinBtn').click()}
  await sleep(500);
  check(A.d.querySelectorAll('#plist li').length===3,'host sees 3 pilots');
  check(B.d.querySelectorAll('#plist li').length===3,'joiner sees 3 pilots');
  check(A.d.getElementById('hostBox').style.display==='block'&&B.d.getElementById('hostBox').style.display==='none','only host has match settings');
  check(B.d.getElementById('plist').textContent.includes('Alpha'),'joiner list shows host name');
  // custom time 7 min
  const chips=A.d.querySelectorAll('#roomTime .chip');chips[3].click();const ci=A.d.querySelector('#roomTime input');ci.value='7';ci.dispatchEvent(new A.w.Event('input'));await sleep(200);
  check(B.d.getElementById('waitNote').textContent.includes('7 min'),'joiner sees custom 7 min');
  A.d.getElementById('startBtn').click();await sleep(400);
  check(A.w.__vl.game.mode==='live'&&B.w.__vl.game.mode==='live'&&C.w.__vl.game.mode==='live','all three in live match');
  check(B.d.getElementById('pause').classList.contains('on'),'joiner gets click-to-enter screen');B.d.getElementById('pause').click();C.d.getElementById('pause').click();await sleep(100);
  const left=(B.w.__vl.game.endAt-Date.now())/1000;check(left>410&&left<=420,'joiner clock synced ~7:00 ('+left.toFixed(1)+'s)');
  // movement
  const PA=A.w.__vl.P,PB=B.w.__vl.P,PC=C.w.__vl.P;
  const z0=PA.pos.clone();key(A,'KeyW');await sleep(500);key(A,'KeyW','keyup');check(PA.pos.distanceTo(z0)>1,'W moves player ('+PA.pos.distanceTo(z0).toFixed(2)+'m)');
  // double jump up onto a chair: stand beside the seat, jump, jump again in the air
  const sol=A.w.__vl.solids,OF=A.w.__vl.OF,seat=sol.find(o=>Math.abs(o.y1-OF.SEAT)<.01&&o.x1-o.x0>4&&o.x0>15&&o.z0>0),scz=(seat.z0+seat.z1)/2,scx=(seat.x0+seat.x1)/2;
  PA.pos.set(seat.x1+1,0,scz);PA.vel.set(0,0,0);PA.yaw=Math.PI/2;PA.stance=0;await sleep(150);
  key(A,'KeyW');key(A,'Space');await sleep(120);key(A,'Space','keyup');await sleep(120);key(A,'Space');await sleep(60);key(A,'Space','keyup');await sleep(700);key(A,'KeyW','keyup');await sleep(400);
  check(Math.abs(PA.pos.y-OF.SEAT)<.05,'a double jump from beside a chair lands you on its seat (y='+PA.pos.y.toFixed(2)+')');
  // and from the seat onto the desk it is pulled up to
  const chairBack=sol.find(o=>o.y0>OF.SEAT&&o.z1-o.z0<1&&o.x0<scx&&o.x1>scx&&Math.abs((o.z0+o.z1)/2-scz)<3),dir=Math.sign(scz-(chairBack.z0+chairBack.z1)/2);
  PA.pos.set(scx,OF.SEAT,scz+dir*1.6);PA.vel.set(0,0,0);PA.yaw=dir>0?Math.PI:0;await sleep(150);
  key(A,'KeyW');key(A,'Space');await sleep(120);key(A,'Space','keyup');await sleep(120);key(A,'Space');await sleep(60);key(A,'Space','keyup');await sleep(700);key(A,'KeyW','keyup');await sleep(400);
  check(PA.pos.y>OF.DESK-.05&&PA.pos.y<OF.DESK+.4,'a double jump from the seat lands you on the desk or its keyboard (y='+PA.pos.y.toFixed(2)+')');
  // a single jump from the floor does not reach a seat
  PA.pos.set(seat.x1+1,0,scz);PA.vel.set(0,0,0);PA.yaw=Math.PI/2;await sleep(150);key(A,'KeyW');key(A,'Space');await sleep(100);key(A,'Space','keyup');await sleep(900);key(A,'KeyW','keyup');await sleep(300);
  check(PA.pos.y<1,'one jump alone does not reach a seat (y='+PA.pos.y.toFixed(2)+')');
  // stances
  await tap(B,'KeyC');check(PB.stance===1,'C crouches');await tap(B,'KeyZ');check(PB.stance===2,'Z goes prone');await sleep(200);
  const rb=[...A.w.__vl.remotes.values()].find(r=>r.name==='Bravo');check(rb&&rb.pr.st===2,'others see prone stance');
  await tap(B,'Space');check(PB.stance===0,'Space stands up');
  // set positions: B at (0,0,30), A at (0,0,37) facing -z, C at (3,0,37)
  const place=(P,x,z,yaw)=>{P.pos.set(x,0,z);P.vel.set(0,0,0);P.yaw=yaw;P.pitch=0;P.inv=0};
  place(PB,0,30,0);place(PA,0,37,0);place(PC,3,37,Math.atan2(3,7));await sleep(1700); // the host ignores hits for 1.5 s after a teleport
  // C hits B once
  mouse(C,'mousedown');await sleep(60);mouse(C,'mouseup');await sleep(400);
  check(PB.hp<100,'rifle hit lands on another player (B hp '+PB.hp+')');
  const hpAfterC=PB.hp;
  // A fires until B is down
  mouse(A,'mousedown');for(let i=0;i<40&&!PB.dead;i++)await sleep(100);mouse(A,'mouseup');await sleep(400);
  check(PB.dead,'B goes down');check(A.w.__vl.P.kills===1,'A credited 1 kill');check(PB.deaths===1,'B has 1 death');
  check(PC.assists===1,'C credited 1 assist');
  check(B.d.getElementById('dead').style.display==='flex','B sees respawn screen');
  check(A.d.getElementById('feed').textContent.includes('Alpha')&&A.d.getElementById('feed').textContent.includes('Bravo'),'kill feed shows Alpha and Bravo');
  await sleep(5300);check(!PB.dead&&PB.hp===100,'B respawned after 5 s');
  // scoreboard via Tab
  key(A,'Tab');await sleep(400);const rows=[...A.d.querySelectorAll('#boardBody tr')].map(r=>r.textContent);key(A,'Tab','keyup');
  console.log('  scoreboard:',JSON.stringify(rows));check(rows.length===3&&rows[0].startsWith('Alpha'),'scoreboard lists 3 with leader first');
  // grenades: A frag
  place(PA,0,37,0);await tap(A,'Digit4');await sleep(400);check(A.w.__vl.cur===3,'4 selects frag');
  mouse(A,'mousedown');await sleep(60);mouse(A,'mouseup');await sleep(300);
  check(A.w.__vl.nades.length===1&&B.w.__vl.nades.length===1,'frag flies on both screens');
  await sleep(2200);check(B.w.__vl.nades.length===0,'frag exploded');
  await tap(A,'Digit5');await sleep(400);mouse(A,'mousedown');await sleep(60);mouse(A,'mouseup');await sleep(2200);
  check(B.w.__vl.smokes.length===1&&A.w.__vl.smokes.length===1,'smoke cloud on both screens');
  // sniper scope
  await tap(A,'Digit2');await sleep(400);mouse(A,'mousedown',2);await sleep(500);check(A.w.__vl.scoped&&A.d.getElementById('scope').style.display==='block','right button scopes sniper');
  mouse(A,'mouseup',2);
  await tap(A,'Digit3');check(A.w.__vl.cur===2,'3 selects blade');
  // end match early
  A.w.__vl.game.endAt=Date.now()+800;await sleep(1800);
  check(A.w.__vl.game.mode==='over'&&B.w.__vl.game.mode==='over','match ends for everyone at time limit');
  console.log('  results:',A.d.getElementById('winner').textContent,'|',[...B.d.querySelectorAll('#resBody tr')].map(r=>r.textContent).join(' ; '));
  const back=[...A.d.querySelectorAll('#resBtns button')].find(b=>b.textContent==='Back to room');back.click();await sleep(400);
  check(B.w.__vl.game.mode==='room','host returns everyone to the room');
  A.d.getElementById('startBtn').click();await sleep(400);check(B.w.__vl.game.mode==='live'&&B.w.__vl.P.kills===0&&B.w.__vl.game.matchId===2,'second match starts fresh');
  // invite link + wrong code + host leaving
  const E=await open('E');E.d.getElementById('codeIn').value='ZZZZZ';E.d.getElementById('joinBtn').click();await sleep(12800);
  check(E.w.__vl.game.mode==='menu'&&E.d.getElementById('toast').textContent.includes('No room'),'wrong code gives a clear message: '+E.d.getElementById('toast').textContent);
  [...A.d.querySelectorAll('#resBtns button, #leaveBtn')];A.w.__vl.game.mode='room';A.d.getElementById('leaveBtn').click();await sleep(600);
  check(B.w.__vl.game.mode==='menu'&&B.d.getElementById('toast').textContent.includes('host left'),'joiners return to menu when the host leaves');
  // solo practice
  const D=await open('D');D.d.getElementById('soloBtn').click();await sleep(3000);
  check(D.w.__vl.game.mode==='live'&&D.w.__vl.bots.every(b=>!b.dead),'practice starts with 3 drones');
  await sleep(4000);console.log('  practice hp after 4s:',D.w.__vl.P.hp,'bots at',D.w.__vl.bots.map(b=>b.pos.toArray().map(v=>v.toFixed(1)).join(',')).join(' | '));
  const errs=[...A.errs,...B.errs,...C.errs,...D.errs];
  check(errs.length===0,'no script errors');errs.slice(0,8).forEach(e=>console.log('  ',e.slice(0,400)));
  console.log(fails?'FAILURES: '+fails:'ALL PASSED');process.exit(0);
})().catch(e=>{console.log('HARNESS ERR',e.stack);process.exit(1)});
