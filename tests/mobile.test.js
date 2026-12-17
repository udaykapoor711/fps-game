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
async function open(label,url='https://example.test/',ios=false){
  const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(label+' jsdomError '+(e.stack||e.message)));vc.on('error',e=>errs.push(label+' console.error '+e));
  const dom=new JSDOM(html,{runScripts:'dangerously',resources:new L(),pretendToBeVisual:true,virtualConsole:vc,url,beforeParse(w){
    w.HTMLCanvasElement.prototype.requestPointerLock=function(){w.__pl=(w.__pl||0)+1};if(ios){Object.defineProperty(w.navigator,'userAgent',{value:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',configurable:true});w.Element.prototype.requestFullscreen=undefined}else w.Element.prototype.requestFullscreen=function(){w.__fs=(w.__fs||0)+1;return Promise.resolve()};
    Object.defineProperty(w.screen,'orientation',{value:{lock(o){w.__or=o;return Promise.resolve()}},configurable:true});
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
const view=(p,W,H)=>{Object.defineProperty(p.w,'innerWidth',{value:W,configurable:true});Object.defineProperty(p.w,'innerHeight',{value:H,configurable:true});p.w.dispatchEvent(new p.w.Event('resize'))};
const touch=(p,type,el,id,x,y)=>{const ev=new p.w.Event(type,{bubbles:true,cancelable:true});Object.defineProperty(ev,'changedTouches',{value:[{identifier:id,clientX:x,clientY:y,target:el}]});el.dispatchEvent(ev);return ev};
(async()=>{
  // desktop page is unchanged
  const K=await open('K');
  check(!K.w.__vl.TOUCH&&!/Phone detected/.test($(K,'needs').textContent)&&!K.d.body.classList.contains('touch')&&K.w.__vl.cfg.gfx==='medium'&&$(K,'pauseH').textContent.includes('Click'),'on a computer nothing changes: mouse and keyboard, Medium graphics');
  K.w.close();
  const D=await open('D','https://example.test/?touch=1');const v=D.w.__vl;view(D,844,390);
  const L=$(D,'touch'),btn=k=>L.querySelector('[data-t="'+k+'"]');
  check(v.TOUCH&&D.d.body.classList.contains('touch'),'a touch screen turns on touch mode');
  check(v.cfg.gfx==='low','phones start on Low graphics');
  check($(D,'pauseH').textContent==='Tap to play'&&$(D,'keysHelp').textContent.includes('Left thumb'),'menus talk about thumbs and taps, not keys');
  check(/Phone detected/.test($(D,'needs').textContent)&&/landscape/.test($(D,'needs').textContent),'the start menu tells a phone player to play in landscape mode');
  check(L.querySelectorAll('[data-t]').length===14,'fourteen touch controls: two fire buttons, aim, reload, jump, crouch, prone, frag, smoke, pause, score and three weapon tabs');
  check($(D,'fullRow').classList.contains('on')&&!$(D,'iosTip').classList.contains('on'),'on a phone whose browser can go full screen, the menu offers Play full screen');
  // tap outside a match does nothing to the game, but the first tap asks for full screen
  touch(D,'touchstart',L,9,600,150);touch(D,'touchmove',L,9,700,150);touch(D,'touchend',L,9,700,150);await sleep(20);
  check(D.w.__fs===1&&D.w.__or==='landscape','the first tap anywhere goes full screen and holds landscape');
  const fy=v.P.yaw;touch(D,'touchend',L,9,700,150);check(D.w.__fs===1&&v.P.yaw===fy,'later taps on the menu do not ask again or move the view');
  $(D,'soloBtn').click();await sleep(1200);
  v.P.inv=1e12;v.bots.forEach(b=>{b.dead=true;b.respawnAt=1e12;b.av.group.visible=false});
  check(!D.w.__pl,'no mouse capture is asked for on a phone');
  check(D.w.__fs===2&&D.w.__or==='landscape','starting a match asks for full screen again and holds landscape');
  check(v.touchPlay&&D.d.body.classList.contains('tplay')&&!$(D,'pause').classList.contains('on'),'the touch controls show and the game takes input');
  // move stick
  const fwd=()=>({x:-Math.sin(v.P.yaw),z:-Math.cos(v.P.yaw)});
  v.P.pos.set(0,0,30);v.P.vel.set(0,0,0);v.P.yaw=Math.PI;v.P.stance=0;await sleep(200);
  const spd=()=>Math.hypot(v.P.vel.x,v.P.vel.z);
  touch(D,'touchstart',L,1,150,300);touch(D,'touchmove',L,1,150,277);await sleep(500);const half=spd();
  const p0=v.P.pos.clone();touch(D,'touchmove',L,1,150,240);await sleep(500);const full=spd(),f=fwd(),moved=(v.P.pos.x-p0.x)*f.x+(v.P.pos.z-p0.z)*f.z;
  check(moved>1&&v.T_.sprint,'pushing the stick fully forward runs forward ('+moved.toFixed(2)+' m in half a second)');
  check(half>1&&half<full*.55,'a half push walks slower than a full push ('+half.toFixed(2)+' vs '+full.toFixed(2)+' m/s)');
  touch(D,'touchend',L,1,150,240);await sleep(400);
  check(spd()<.2&&v.T_.mx===0&&v.T_.my===0,'letting go of the stick stops');
  // look
  v.P.pitch=0;const y0=v.P.yaw;touch(D,'touchstart',L,2,600,150);touch(D,'touchmove',L,2,700,150);touch(D,'touchmove',L,2,700,190);touch(D,'touchend',L,2,700,190);
  check(Math.abs((y0-v.P.yaw)-100*.0048*v.cfg.sens)<.02&&v.P.pitch<-.1,'dragging on the right turns and tilts the view ('+(y0-v.P.yaw).toFixed(2)+' rad)');
  // fire, and aim with the firing thumb
  v.P.pitch=0;v.inv.carbine.ammo=30;const a0=v.inv.carbine.ammo,y1=v.P.yaw;touch(D,'touchstart',btn('fire'),3,780,300);await sleep(350);touch(D,'touchmove',btn('fire'),3,760,300);
  check(v.firing&&v.inv.carbine.ammo<a0&&v.P.yaw>y1,'holding Fire shoots, and dragging it aims ('+(a0-v.inv.carbine.ammo)+' rounds)');
  touch(D,'touchend',btn('fire'),3,760,300);check(!v.firing,'lifting the thumb stops firing');
  // aim toggle
  touch(D,'touchstart',btn('aim'),4,700,330);touch(D,'touchend',btn('aim'),4,700,330);const on=v.scoped;await sleep(50);
  touch(D,'touchstart',btn('aim'),4,700,330);touch(D,'touchend',btn('aim'),4,700,330);
  check(on&&!v.scoped,'Aim taps in and out of the sights');
  v.switchTo(1);await sleep(450);touch(D,'touchstart',btn('aim'),5,700,330);touch(D,'touchend',btn('aim'),5,700,330);await sleep(600);
  touch(D,'touchstart',btn('aim'),5,700,330);await sleep(400);const held=v.T_.breath,hint=$(D,'scopeHint').textContent;touch(D,'touchend',btn('aim'),5,700,330);
  check(held&&v.scoped&&!v.T_.breath&&hint==='Holding breath','holding Aim with the sniper steadies the shot and keeps the scope up');
  touch(D,'touchstart',btn('aim'),5,700,330);touch(D,'touchend',btn('aim'),5,700,330);v.switchTo(0);await sleep(450);
  // stances and jump
  const press=async(k,id)=>{touch(D,'touchstart',btn(k),id,700,200);await sleep(30);touch(D,'touchend',btn(k),id,700,200);await sleep(60)};
  await press('crouch',6);const s1=v.P.stance;await press('prone',7);const s2=v.P.stance;await press('jump',8);const s3=v.P.stance;await sleep(300);await press('jump',8);const vy=v.P.vel.y;
  check(s1===1&&s2===2&&s3===0&&vy>0,'Crouch, Prone and Jump work (stand up first, then jump)');
  await sleep(900);
  v.inv.carbine.ammo=5;await press('reload',9);check(v.reloadUntil>0,'Reload starts a reload');await sleep(2600);
  await press('w1',10);await sleep(60);const c1=v.cur,t1=btn('w1').classList.contains('cur');await press('w2',10);await sleep(60);const c2=v.cur,t2=btn('w2').classList.contains('cur')&&!btn('w1').classList.contains('cur');
  check(c1===1&&c2===2&&t1&&t2,'the weapon tabs along the bottom switch weapons and light up the one in hand');
  v.switchTo(0);await sleep(450);const fr=v.inv.frag.count;await press('nade',11);await sleep(900);const fr2=v.inv.frag.count;await sleep(900);
  check(fr2===fr-1&&v.cur===0,'Frag throws a grenade and goes back to the rifle');
  const sm=v.inv.smoke.count;await press('smoke',11);await sleep(900);const sm2=v.inv.smoke.count;await sleep(900);
  check(sm2===sm-1&&v.cur===0,'Smoke throws a smoke canister and goes back to the rifle');
  // the left fire button, alone and together with the right one
  v.inv.carbine.ammo=30;const la=v.inv.carbine.ammo;touch(D,'touchstart',btn('lfire'),16,60,220);await sleep(300);const lf=v.firing&&v.inv.carbine.ammo<la;
  touch(D,'touchstart',btn('fire'),17,780,280);touch(D,'touchend',btn('lfire'),16,60,220);const still=v.firing;touch(D,'touchend',btn('fire'),17,780,280);
  check(lf&&still&&!v.firing,'the left Fire button shoots too, and firing stops only when both thumbs lift');
  const ly=v.P.yaw;touch(D,'touchstart',btn('lfire'),18,60,220);touch(D,'touchmove',btn('lfire'),18,90,220);touch(D,'touchend',btn('lfire'),18,90,220);
  check(v.P.yaw<ly,'dragging the left Fire button aims as well');
  // aiming look speed
  v.P.pitch=0;v.cfg.tads=.5;v.switchTo(0);await sleep(450);touch(D,'touchstart',btn('aim'),19,700,330);touch(D,'touchend',btn('aim'),19,700,330);await sleep(50);
  const ya=v.P.yaw,fr0=v.camera.fov/v.cfg.fov;touch(D,'touchstart',L,20,600,150);touch(D,'touchmove',L,20,700,150);touch(D,'touchend',L,20,700,150);const turned=ya-v.P.yaw;
  touch(D,'touchstart',btn('aim'),19,700,330);touch(D,'touchend',btn('aim'),19,700,330);v.cfg.tads=1;
  check(Math.abs(turned-100*.0048*v.cfg.sens*.5*fr0)<.03,'the look speed when aiming setting slows turning while aimed ('+turned.toFixed(3)+' rad)');
  // scoreboard
  touch(D,'touchstart',btn('score'),12,600,20);await sleep(80);const bd=$(D,'board').style.display;touch(D,'touchend',btn('score'),12,600,20);await sleep(80);
  check(bd==='block'&&$(D,'board').style.display==='none','holding Score shows the scoreboard');
  // two thumbs at once
  const yb=v.P.yaw;touch(D,'touchstart',L,13,150,300);touch(D,'touchstart',L,14,600,150);touch(D,'touchmove',L,13,150,250);touch(D,'touchmove',L,14,650,150);await sleep(300);
  check(v.T_.my<-.9&&v.P.yaw<yb,'moving and looking work at the same time');
  touch(D,'touchend',L,13,150,250);touch(D,'touchend',L,14,650,150);
  // pause and resume
  await press('pause',15);
  check(!v.touchPlay&&$(D,'pause').classList.contains('on')&&!D.d.body.classList.contains('tplay'),'Pause stops input and shows the pause menu');
  $(D,'pause').click();await sleep(50);check(v.touchPlay&&!$(D,'pause').classList.contains('on'),'tapping the pause menu goes back to play');
  // portrait
  view(D,390,844);await sleep(50);
  check(!v.touchPlay&&$(D,'pause').classList.contains('on'),'turning the phone upright pauses the game');
  const css=[...D.d.querySelectorAll('style')].map(s=>s.textContent).join('');
  check(/@media\(orientation:portrait\)\{body\.touch #rotate\{display:flex\}\}/.test(css)&&/Phone detected/.test($(D,'rotate').textContent)&&/landscape mode/.test($(D,'rotate').textContent),'upright, a message says a phone was detected and asks to turn it to landscape mode');
  $(D,'pause').click();await sleep(50);check(!v.touchPlay,'tapping while upright does not start play');
  view(D,844,390);$(D,'pause').click();await sleep(50);check(v.touchPlay,'turned sideways again, a tap resumes');
  // layout for common landscape sizes and both ends of the button size setting (positions as placed; jsdom does not render)
  const bad=[],round=k=>!/^(pause|score|w\d)$/.test(k);let sizes=0;
  for(const tbs of[.9,1,1.3])for(const[Wd,Ht]of[[568,320],[640,360],[667,375],[740,360],[780,360],[844,390],[915,412],[932,430],[1024,768],[1180,820]]){
    v.cfg.tbs=tbs;view(D,Wd,Ht);sizes++;const R=v.T_.rects,c=Object.keys(R).map(k=>Object.assign({k},R[k])),tag=Wd+'x'+Ht+'@'+tbs+' ';
    if(c.length!==14)bad.push(tag+c.length+' controls placed');
    for(const b of c){if(b.x<0||b.y<0||b.x+b.w>Wd||b.y+b.h>Ht)bad.push(tag+b.k+' off screen');
      if(b.k==='pause'||b.k==='score'){if(b.x<Wd/2+70)bad.push(tag+b.k+' under the clock')}
      else if(/^w\d$/.test(b.k)){if(b.x<144)bad.push(tag+b.k+' on the stick');if(b.w<40||b.h<30)bad.push(tag+b.k+' too small')}
      else if(b.k==='lfire'){if(b.y<100)bad.push(tag+'left fire reaches the top bar');if(b.x+b.w>Wd*.3)bad.push(tag+'left fire too far in')}
      else{if(b.y<100)bad.push(tag+b.k+' reaches the top bar');if(b.x<Wd*.42)bad.push(tag+b.k+' in the move area');if(b.w<36)bad.push(tag+b.k+' too small')}}
    for(let i=0;i<c.length;i++)for(let j=i+1;j<c.length;j++){const a=c[i],b=c[j];const near=!(a.x+a.w+4<=b.x||b.x+b.w+4<=a.x||a.y+a.h+4<=b.y||b.y+b.h+4<=a.y);
      if(near){if(round(a.k)&&round(b.k)){const d=Math.hypot(a.x+a.w/2-b.x-b.w/2,a.y+a.h/2-b.y-b.h/2);if(d<(a.w+b.w)/2+4)bad.push(tag+a.k+' touches '+b.k)}else bad.push(tag+a.k+' touches '+b.k)}}}
  v.cfg.tbs=1;view(D,844,390);
  check(!bad.length,'controls fit and do not overlap from 568x320 up to tablet size, at small, normal and large button size ('+(bad.slice(0,3).join('; ')||sizes+' layouts')+')');
  // settings: button size, left fire, reset
  const s1x=v.T_.sc;$(D,'sTbs').value='1.3';$(D,'sTbs').dispatchEvent(new D.w.Event('input'));const s2x=v.T_.sc;
  $(D,'sLfire').checked=false;$(D,'sLfire').dispatchEvent(new D.w.Event('change'));const hid=btn('lfire').style.display==='none';
  $(D,'touchReset').click();
  check(s2x>s1x&&hid&&v.cfg.tbs===1&&v.cfg.lfire&&btn('lfire').style.display!=='none','Button size makes the buttons bigger, the left Fire button can be turned off, and Reset puts both back');
  check(/body\.touch input\{-webkit-user-select:text;user-select:text\}/.test(css),'names and room codes can be typed on iPhone (text inputs stay selectable)');
  check(/rel="manifest" href="manifest.webmanifest"/.test(D.d.documentElement.innerHTML)&&/apple-touch-icon/.test(D.d.documentElement.innerHTML),'the page links its app manifest and home screen icon');
  const man=JSON.parse(fs.readFileSync(__dirname+'/../manifest.webmanifest','utf8'));
  check(man.display==='fullscreen'&&man.orientation==='landscape'&&man.icons.every(i=>fs.existsSync(__dirname+'/../'+i.src)),'the manifest opens full screen in landscape and its icons exist');
  check(D.errs.length===0,'no script errors ('+D.errs.slice(0,2).join(' | ')+')');
  // iPhone Safari: no full screen API, so the menu explains the home screen icon and play still starts
  const I=await open('I','https://example.test/?touch=1',true);view(I,844,390);const iv=I.w.__vl;
  check(iv.IOS&&$(I,'iosTip').classList.contains('on')&&!$(I,'fullRow').classList.contains('on')&&/Add to Home Screen/.test($(I,'iosTip').textContent),'on iPhone the menu explains how to get full screen with Add to Home Screen');
  check($(I,'fsTip').classList.contains('on')&&$(I,'fsBtn').style.display==='none','iPhone settings show the same tip in place of a Full screen button that would not work');
  touch(I,'touchend',$(I,'touch'),1,500,200);$(I,'soloBtn').click();await sleep(1200);
  check(iv.touchPlay&&I.d.body.classList.contains('tplay')&&!I.w.__fs,'on iPhone a match starts and the controls work without full screen');
  check(I.errs.length===0,'no script errors on iPhone ('+I.errs.slice(0,2).join(' | ')+')');
  console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0);
})();
