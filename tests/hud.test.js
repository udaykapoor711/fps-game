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
const spd=v=>Math.hypot(v.P.vel.x,v.P.vel.z);
const move=(p,dx,dy)=>{const e=new p.w.MouseEvent('mousemove',{bubbles:true});Object.defineProperty(e,'movementX',{value:dx});Object.defineProperty(e,'movementY',{value:dy});p.d.dispatchEvent(e)};

const $=(p,id)=>p.d.getElementById(id);
const setRange=(p,id,v)=>{const e=$(p,id);e.value=v;e.dispatchEvent(new p.w.Event(id==='sInv'||id==='sPerf'?'change':'input',{bubbles:true}))};
(async()=>{
  const D=await open('D');const v=D.w.__vl,st=k=>JSON.parse(D.w.localStorage.getItem('voidline.'+k)||'null');
  // settings panel from the menu
  $(D,'menuSet').click();check($(D,'setPanel').classList.contains('on'),'Settings opens from the main menu');
  setRange(D,'sSens',2.5);check(v.cfg.sens===2.5&&st('cfg').sens===2.5&&$(D,'oSens').textContent==='2.50','sensitivity slider changes and saves the setting');
  setRange(D,'sFov',90);check(v.cfg.fov===90&&st('cfg').fov===90,'field of view slider saves');
  $(D,'sInv').checked=true;setRange(D,'sInv');check(v.cfg.invert===true,'invert checkbox saves');
  // graphics presets really change the renderer
  const chip=k=>[...$(D,'gfxRow').children].find(b=>b.dataset.k===k);
  chip('low').click();check(v.renderer.shadowMap.enabled===false&&v.sun.castShadow===false&&v.renderer.pr<=.75,'Low preset turns shadows off and renders at 75% ('+v.renderer.pr+')');
  chip('high').click();check(v.renderer.shadowMap.enabled===true&&v.sun.castShadow&&v.sun.shadow.mapSize.x===2048,'High preset turns 2048 shadows back on');
  chip('medium').click();check(v.sun.shadow.mapSize.x===1024&&st('cfg').gfx==='medium'&&chip('medium').getAttribute('aria-pressed')==='true','Medium preset uses 1024 shadows and is saved');
  // key rebinding
  const kbBtn=i=>$(D,'kbList').querySelectorAll('button')[i];
  kbBtn(0).click();check(kbBtn(0).textContent==='Press a key','clicking a control waits for a key');
  key(D,'KeyI');check(v.KB.fwd==='KeyI'&&st('keys').fwd==='KeyI'&&kbBtn(0).textContent==='I','forward rebinds to I and is saved');
  kbBtn(1).click();key(D,'KeyI');check(v.KB.back==='KeyI'&&v.KB.fwd==='KeyS','binding a key that is taken swaps the two');
  kbBtn(1).click();key(D,'Digit2');check(v.KB.back==='KeyI','weapon number keys cannot be taken');key(D,'Escape');
  check(!$(D,'kbList').querySelector('.wait')&&$(D,'setPanel').classList.contains('on'),'Esc cancels waiting without closing Settings');
  check($(D,'keysHelp').textContent.includes('SAID'),'menu help shows the new keys ('+$(D,'keysHelp').textContent.slice(0,8)+')');
  $(D,'kbReset').click();check(v.KB.fwd==='KeyW'&&v.KB.back==='KeyS'&&JSON.stringify(st('keys'))==='{}','Reset controls restores WASD');
  key(D,'Escape');check(!$(D,'setPanel').classList.contains('on'),'Esc closes Settings');
  $(D,'menuSet').click();$(D,'allReset').click();check(v.cfg.sens===1&&v.cfg.fov===75&&v.cfg.invert===false,'Reset all restores the defaults');$(D,'setClose').click();
  // play: rebind forward to I and walk with it
  $(D,'menuSet').click();kbBtn(0).click();key(D,'KeyI');$(D,'setClose').click();
  $(D,'soloBtn').click();await sleep(1500);v.P.inv=1e12;v.bots.forEach(b=>{b.nextShot=1e12;b.dead=true;b.respawnAt=1e12;b.av.group.visible=false});
  $(D,'pause').click();await sleep(200);
  v.P.pos.set(0,0,30);v.P.vel.set(0,0,0);v.P.yaw=0;await sleep(200);
  key(D,'KeyW');await sleep(400);key(D,'KeyW','keyup');check(Math.abs(v.P.pos.z-30)<.05,'old W key no longer moves');
  key(D,'KeyI');await sleep(400);key(D,'KeyI','keyup');check(v.P.pos.z<29,'new I key moves forward ('+(30-v.P.pos.z).toFixed(2)+' m)');
  await sleep(500);
  // FOV applies in play
  v.cfg.fov=90;await sleep(300);check(Math.abs(v.camera.fov-90)<.5,'field of view applies in play ('+v.camera.fov.toFixed(1)+')');v.cfg.fov=75;
  // volume goes through one master gain
  v.initAudio();const m=v.master;setRange(D,'sVol',.3);
  check(m&&Math.abs(m.gain.value-.3)<1e-9&&v.cfg.vol===.3,'volume slider sets the master gain');
  const before=D.w.__gains.length;v.sfx('carbine');const g=D.w.__gains.slice(before);check(g.length>0&&g.every(x=>x.to===m),'every sound goes through the master volume ('+g.length+' nodes)');
  setRange(D,'sVol',.8);
  // ammo colour
  v.inv.carbine.ammo=5;await sleep(120);check($(D,'ammoNum').className==='low','low ammo turns amber');
  v.inv.carbine.ammo=0;await sleep(120);check($(D,'ammoNum').className==='out','empty magazine turns red');v.inv.carbine.ammo=30;await sleep(120);
  check($(D,'ammoNum').className==='','full magazine is plain again');
  // mini map projection: ahead is up, right is right, turning rotates the map
  v.P.pos.set(0,0,30);v.P.yaw=0;let a=v.miniProj(0,20),r=v.miniProj(10,30);
  check(Math.abs(a[0]-164)<.01&&a[1]<164&&Math.abs(r[1]-164)<.01&&r[0]>164,'mini map: ahead is up and right is right');
  v.P.yaw=Math.PI/2;a=v.miniProj(-10,30);check(Math.abs(a[0]-164)<.01&&a[1]<164,'mini map turns with you (facing west, west is up)');v.P.yaw=0;
  // enemies show on the map only while firing
  const b=v.bots[0];b.dead=false;b.respawnAt=0;b.hp=100;b.av.group.visible=true;b.pos.set(0,0,22);b.shotAt=0;
  D.w.__dots.length=0;v.drawMini();check(!D.w.__dots.some(d=>d.c==='#e2543f'),'a quiet enemy stays off the map');
  b.shotAt=v.P.pos&&D.w.performance.now()/1000;D.w.__dots.length=0;v.drawMini();const red=D.w.__dots.find(d=>d.c==='#e2543f');
  check(red&&red.y<164&&Math.abs(red.x-164)<1,'a firing enemy shows ahead on the map');
  b.dead=true;b.respawnAt=1e12;b.av.group.visible=false;
  // the drones mark themselves when they shoot: find a spot with a clear line of sight
  const V3=v.P.pos.constructor;let spot=null;
  for(let z=29;z>=14&&!spot;z-=.5)for(const x of[0,3,-3,6,-6]){const e=new V3(x,1.6,z),pe=new V3(0,1.62,30);if(v.los(e,pe)&&e.distanceTo(pe)>4){spot=[x,z];break}}
  const b2=v.bots[1];b2.dead=false;b2.respawnAt=0;b2.hp=100;b2.av.group.visible=true;b2.pos.set(spot[0],0,spot[1]);b2.yaw=0;b2.nextShot=0;b2.shotAt=0;v.P.pos.set(0,0,30);v.P.vel.set(0,0,0);
  for(let i=0;i<30&&!b2.shotAt;i++){v.P.pos.set(0,0,30);await sleep(100)}
  check(b2.shotAt>0,'a drone that fires is marked for the map');b2.nextShot=1e12;b2.dead=true;b2.respawnAt=1e12;b2.av.group.visible=false;
  // damage direction: a hit from the left
  v.P.inv=0;v.P.hp=100;v.P.yaw=0;v.P.pos.set(0,0,30);
  v.hurt(5,{bot:{pos:new V3(-10,0,30),kills:0},name:'Drone',c:1,w:'carbine'});v.P.inv=1e12;await sleep(100);
  const dd=$(D,'dmgdir');check(+dd.style.opacity>0&&/rotate\(-1\.5[0-9]+rad\)/.test(dd.style.transform),'hit from the left shows a marker on the left ('+dd.style.transform+')');
  v.P.yaw=Math.PI/2;await sleep(100);check(/rotate\(-?0(\.0[0-9]*)?rad\)/.test(dd.style.transform),'marker turns to the front when you face the shooter ('+dd.style.transform+')');v.P.yaw=0;
  await sleep(1300);check(dd.style.opacity==='0','damage marker fades out');
  // performance readout
  $(D,'sPerf').checked=true;setRange(D,'sPerf');await sleep(700);const pt=$(D,'perf').textContent;
  check($(D,'perf').style.display==='block'&&/\d+ FPS/.test(pt)&&pt.includes('draws'),'performance readout shows ('+pt+')');
  $(D,'sPerf').checked=false;setRange(D,'sPerf');check($(D,'perf').style.display==='none','performance readout hides');
  // pause menu
  check(!!$(D,'pauseSet')&&!!$(D,'pauseLeave'),'pause screen has Settings and Leave match');
  $(D,'pauseSet').click();check($(D,'setPanel').classList.contains('on'),'Settings opens from the pause screen');
  mouseDown:{const f=v.inv.carbine.ammo;mouse(D,'mousedown');await sleep(200);mouse(D,'mouseup');check(v.inv.carbine.ammo===f,'no shooting while Settings is open')}
  $(D,'setClose').click();
  $(D,'pauseLeave').click();await sleep(200);check(v.game.mode==='menu'&&$(D,'menu').classList.contains('on'),'Leave match returns to the menu');
  // connection indicator in a room
  const H=await open('H');$(H,'createBtn').click();await sleep(1200);const ns=$(H,'netst');
  check(ns.querySelector('i')&&/Room [A-Z0-9]{5}/.test(ns.textContent),'room status shows a connection dot ('+ns.textContent+')');
  // health and ammo stay readable on a white wall and on dark carpet: a dark backing under light text
  {const W=D.w,cs=e=>W.getComputedStyle($(D,e)),parse=c=>{const m=/rgba?\(([^)]+)\)/.exec(c||'');if(m){const p=m[1].split(',').map(Number);return[p[0],p[1],p[2],p.length>3?p[3]:1]}const h=/#([0-9a-f]{6})/i.exec(c||'');return h?[parseInt(h[1].slice(0,2),16),parseInt(h[1].slice(2,4),16),parseInt(h[1].slice(4,6),16),1]:null};
   const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])},ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
   const over=(bg,under)=>bg.slice(0,3).map((v,i)=>v*bg[3]+under[i]*(1-bg[3]));let worst=99,ok=true;
   for(const [box,texts] of[['hpbox',['hpnum','stance']],['ammo',['ammoNum','wname']]]){const bg=parse(cs(box).backgroundColor);if(!bg||bg[3]<.5){ok=false;continue}
     for(const t of texts){const tc=parse(cs(t).color)||[236,238,241,1];for(const under of[[255,255,255],[30,30,30]])worst=Math.min(worst,ratio(tc,over(bg,under)))}}
   check(ok&&worst>=4.5,'health, stance, ammo and weapon name sit on a dark backing and read on a white wall or dark carpet (worst contrast '+worst.toFixed(1)+':1, 4.5 needed)')}
  check(D.errs.length===0&&H.errs.length===0,'no script errors');[...D.errs,...H.errs].slice(0,5).forEach(e=>console.log('  ',e.slice(0,400)));
  console.log(fails?'FAILURES: '+fails:'ALL PASSED');process.exit(0);
})().catch(e=>{console.log('HARNESS ERR',e.stack);process.exit(1)});
