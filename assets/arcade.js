import {Flight, HEIGHT, GAP, GATE_WIDTH} from './flight.mjs';

const canvas = document.getElementById('arena');
const ctx = canvas.getContext('2d');
const screen = document.getElementById('screen');
const jump = document.getElementById('jump');
const pause = document.getElementById('pause');
const overlay = document.getElementById('game-overlay');
const eyebrow = document.getElementById('game-eyebrow');
const title = document.getElementById('game-title');
const help = document.getElementById('game-help');
const status = document.getElementById('game-status');
const gateScore = document.getElementById('gates');
const bananaScore = document.getElementById('bananas');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const jungle = new Image(), rider = new Image();
jungle.src = new URL('./jungle.webp',import.meta.url);
rider.src = new URL('./gorilla.webp',import.meta.url);
let phase = 'ready', flight, width = 420, activeFrame = 0, previous = 0;
let visible = true, collectedAt = -10, time = 0, endedAt = -1000;

const bananaPixels = [
  '.........dd.', '.........yg.', '.........yy.', '........lyy.',
  'dd.....lyyg.', '.ly..llyyyd.', '.lyllyyyyg..', '..lyyyygd...',
  '...dggdd....',
];
function banana(x,y) {
  const palette = {d:'#613b32',g:'#e39a26',y:'#ffdb36',l:'#fff7a4'};
  bananaPixels.forEach((line,row) => [...line].forEach((color,column) => {
    if (color === '.') return;
    ctx.fillStyle=palette[color];
    ctx.fillRect(Math.round(x)+column-6,Math.round(y)+row-5,1,1);
  }));
}
function bamboo(x, start, end, upper) {
  if (end < start) return;
  const left = Math.round(x), top = Math.round(start), height=Math.max(1,Math.round(end)-top);
  ctx.fillStyle='#242039';ctx.fillRect(left,top,GATE_WIDTH,height);
  ctx.fillStyle='#39765b';ctx.fillRect(left+2,top,GATE_WIDTH-4,height);
  ctx.fillStyle='#72a95e';ctx.fillRect(left+4,top,10,height);
  ctx.fillStyle='#a4cc67';ctx.fillRect(left+5,top,3,height);
  for(let y=top+14;y<top+height-4;y+=20){
    ctx.fillStyle='#274a4c';ctx.fillRect(left+2,y,GATE_WIDTH-4,2);
    ctx.fillStyle='#b7cb75';ctx.fillRect(left+3,y+2,GATE_WIDTH-6,1);
  }
  const lipY=upper?top+height-5:top;
  ctx.fillStyle='#242039';ctx.fillRect(left-2,lipY,GATE_WIDTH+4,5);
  ctx.fillStyle='#9bca70';ctx.fillRect(left,lipY+1,GATE_WIDTH,2);
}
function paintRider(x,y,size,angle) {
  if (!rider.naturalWidth) return;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(angle);
  ctx.drawImage(rider,-size/2,-size*.375,size,size*.75);ctx.restore();
}
function paint() {
  ctx.imageSmoothingEnabled=false;
  ctx.clearRect(0,0,width,HEIGHT);
  if (jungle.naturalWidth) {
    const scale=Math.max((width+18)/jungle.naturalWidth,HEIGHT/jungle.naturalHeight);
    const dw=jungle.naturalWidth*scale,dh=jungle.naturalHeight*scale;
    const shift=reduced.matches?0:Math.sin((flight?.distance??0)/260)*6;
    ctx.drawImage(jungle,(width-dw)/2+shift,(HEIGHT-dh)/2,dw,dh);
  }
  if (phase==='ready') {
    const bob=reduced.matches?0:Math.sin(time*2)*3;
    paintRider(width*.765,HEIGHT*.57+bob,Math.min(184,width*.40),-.055);
    return;
  }
  for (const gate of flight.gates) {
    if(gate.x+GATE_WIDTH < -4 || gate.x > width+4) continue;
    bamboo(gate.x,0,gate.center-GAP/2,true);
    bamboo(gate.x,gate.center+GAP/2,HEIGHT,false);
    if (!gate.collected) banana(gate.x+GATE_WIDTH/2,gate.center+(reduced.matches?0:Math.sin(time*4)*1.4));
  }
  const pitch = Math.max(-.33,Math.min(.74,flight.velocity/280));
  if (flight.sinceFlap < .14 && !reduced.matches) {
    const fade = 1-flight.sinceFlap/.14;
    ctx.fillStyle='#fff2b5';ctx.fillRect(flight.x-23,Math.round(flight.y+3),Math.ceil(fade*9),1);
    ctx.fillStyle='#f2b895';ctx.fillRect(flight.x-19,Math.round(flight.y+7),Math.ceil(fade*5),1);
  }
  paintRider(flight.x,flight.y,39,pitch);
  const elapsed=time-collectedAt;
  if (elapsed>=0 && elapsed<.55 && !reduced.matches) {
    ctx.font='bold 10px monospace';ctx.strokeStyle='#33203e';ctx.lineWidth=3;
    ctx.fillStyle='#fffb73';const y=Math.round(flight.y-17-elapsed*17);
    ctx.strokeText('+1',flight.x+10,y);ctx.fillText('+1',flight.x+10,y);
  }
}
function score() {
  gateScore.textContent=String(flight?.cleared??0).padStart(2,'0');
  bananaScore.textContent=String(flight?.bananas??0).padStart(2,'0');
}
function message(kicker,heading,body) {
  eyebrow.textContent=kicker;title.textContent=heading;help.textContent=body;
  overlay.hidden=false;
}
function finish() {
  phase=flight.result;
  endedAt=performance.now();
  jump.textContent='Fly again';
  pause.disabled=true;
  const summary=flight.cleared+'/10 gates · '+flight.bananas+'/10 bananas';
  message(phase==='win'?'Birthday mission complete':'Touchdown',phase==='win'?'Level clear!':'Try again?',summary);
  status.textContent=title.textContent+' '+summary+'. Select Fly again to restart.';
}
function advanceTo(now) {
  const dt=previous?Math.max(0,Math.min((now-previous)/1000,.1)):0;
  previous=Math.max(previous,now);time+=dt;
  if (phase==='playing') {
    const before=flight.bananas, passed=flight.cleared;
    flight.advance(dt);
    if (before!==flight.bananas) collectedAt=time;
    if (before!==flight.bananas || passed!==flight.cleared) {
      score();status.textContent=flight.cleared+' gates. '+flight.bananas+' bananas.';
    }
    if (flight.result) finish();
  }
}
function frame(now) {
  activeFrame=0;
  advanceTo(now);
  paint();
  if (visible && (phase==='playing'||phase==='ready'&&!reduced.matches)) activeFrame=requestAnimationFrame(frame);
}
function refresh() {
  if (activeFrame) cancelAnimationFrame(activeFrame);
  previous=0;activeFrame=requestAnimationFrame(frame);
}
function play() {
  if (phase==='playing') {
    advanceTo(performance.now());
    if (phase!=='playing') return;
  }
  if (phase==='paused') {resume();return;}
  if (phase!=='playing') {
    if (performance.now()-endedAt<250) return;
    flight=new Flight(width);score();collectedAt=-10;
    jump.textContent='Flap!';pause.disabled=false;pause.textContent='Pause';
    phase='playing';overlay.hidden=true;previous=performance.now();
    status.textContent='Flight started. Tap the jungle or press Space to flap.';
  }
  flight.flap();
  paint();
  if (!activeFrame) refresh();
}
function suspend() {
  if (phase!=='playing') return;
  phase='paused';pause.textContent='Resume';jump.textContent='Resume flight';
  message('Gorilla Flight','Paused','Resume when you’re ready.');
  status.textContent='Flight paused.';refresh();
}
function resume() {
  if (phase!=='paused') return;
  phase='playing';overlay.hidden=true;jump.textContent='Flap!';pause.textContent='Pause';
  flight.flap();refresh();
}
// Press-down input avoids a tap-release delay. Keyboard and assistive clicks
// still work without replaying a touch as a second flap.
for (const control of [jump, screen]) {
  control.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button===0) play();
  });
  control.addEventListener('click', event => { if (event.detail===0) play(); });
}
pause.addEventListener('click',()=>phase==='paused'?resume():suspend());
window.addEventListener('keydown',e=>{
  if(e.code!=='Space' || !visible || e.target.closest('a, input, dialog, button:not(#jump)')) return;
  e.preventDefault();if(!e.repeat)play();
});
function resize() {
  const newWidth=Math.max(210,Math.round(HEIGHT*screen.clientWidth/screen.clientHeight));
  if (flight && newWidth!==width) {
    const newX=Math.min(118,Math.round(newWidth*.235)),dx=newX-flight.x;
    flight.x=newX;flight.gates.forEach(gate=>gate.x+=dx);
    if(phase==='playing')suspend();
  }
  width=newWidth;canvas.width=width;canvas.height=HEIGHT;refresh();
}
new ResizeObserver(resize).observe(screen);
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  if(!visible)suspend();refresh();
}).observe(screen);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
reduced.addEventListener('change',refresh);
jungle.addEventListener('load',refresh);rider.addEventListener('load',refresh);
resize();
