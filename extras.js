// Flickering lamps, idle gestures, and speech bubbles.
// Decoration only: no agent data is read here. app.js supplies positions and sentences.
'use strict';
const Extras = (() => {
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const pick=list=>list[Math.floor(Math.random()*list.length)];
  const el=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
  const bubbles=new Map();
  let o;
  const still=()=>document.hidden||o.quiet();
  // x, y, width, height in percent of the lounge image
  const LAMPS=[[7.5,45,7,22,'#36d9ff'],[93,45,7,22,'#36d9ff'],[17,36,6,26,'#b26bff'],[82,36,6,26,'#b26bff'],[50,26,34,13,'#ffb066'],[50,10,50,20,'#ffc68a'],[50,55,58,14,'#ff9440'],[50,73,12,12,'#ffb45e']];
  const FLICKER=[{opacity:0},{opacity:.75,offset:.08},{opacity:.05,offset:.16},{opacity:.6,offset:.24},{opacity:.12,offset:.4},{opacity:.5,offset:.5},{opacity:0}];
  const GLOW=[{opacity:0},{opacity:.42,offset:.5},{opacity:0}];
  const acting=new Set(), previous=new Map();
  function lights() {
    if(!still()&&!calm.matches) {
      const soft=Math.random()>.45;
      pick([...o.lamps.children]).animate(soft?GLOW:FLICKER,{duration:soft?2600:800,easing:'steps(14)'});
      pick(o.crew().filter(c=>!c.idle))?.node.querySelector('.glow')?.animate([{opacity:0},{opacity:.3,offset:.2},{opacity:.1,offset:.45},{opacity:.26,offset:.7},{opacity:0}],{duration:1500,easing:'steps(9)'});
    }
    setTimeout(lights,1500+Math.random()*2600);
  }
  function act(who) {
    if(!who||acting.has(who.name)||still()||calm.matches)return;
    const kind=who.blocked?'blocked':who.idle?(Bar.playing()&&Math.random()<.7?'music':'idle'):'work';
    const name=pick(Object.keys(Gestures).filter(k=>Gestures[k].when===kind&&(previous.get(who.name)!==k||kind==='blocked')));
    previous.set(who.name,name);acting.add(who.name);
    const runs=Gestures[name].run({node:who.node,bot:kind==='blocked'||kind==='work'?null:who.node.querySelector('.bot'),c:who.ink});
    Promise.allSettled(runs.map(a=>a.finished)).then(()=>acting.delete(who.name));
  }
  function gestures() {
    if(!still()){const crew=o.crew();act(pick(crew.filter(c=>c.idle)));if(Math.random()<.7)act(pick(crew.filter(c=>!c.idle)))}
    setTimeout(gestures,2100+Math.random()*2600);
  }
  function drop(name) {const b=bubbles.get(name);if(b){clearTimeout(b.timer);b.node.remove();bubbles.delete(name)}}
  const clear=()=>{for(const name of [...bubbles.keys()])drop(name)};
  function say(who,text) {
    if(!who)return;
    drop(who.name);
    const node=el('div','speech',text);
    node.style.setProperty('--ink',who.ink);o.map.append(node);
    const half=node.offsetWidth/2+8, w=o.map.clientWidth;
    node.style.left=Math.max(half,Math.min(w-half,who.xy[0]))+'px';
    node.style.top=Math.max(node.offsetHeight+6,who.xy[1]-who.node.offsetHeight*(who.idle?.5:.3))+'px';
    bubbles.set(who.name,{node,timer:setTimeout(()=>drop(who.name),4600)});
  }
  let turn=0;
  function talk() {
    let wait=5200;
    if(!still()) {
      const lines=turn++%2?o.chat():null;
      if(lines) {
        lines.forEach(([name,text],i)=>setTimeout(()=>{if(!still())say(o.crew().find(c=>c.name===name),text)},i*2700));
        wait=9000;
      } else {
        const crew=o.crew(), busy=crew.filter(c=>!c.idle), who=pick(busy.length?busy:crew);
        if(who)say(who,who.text);
      }
    }
    setTimeout(talk,wait+Math.random()*2500);
  }
  function start(options) {
    o=options;
    for(const [x,y,w,h,color] of LAMPS) {
      const lamp=el('i');Object.assign(lamp.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});lamp.style.setProperty('--lamp',color);o.lamps.append(lamp);
    }
    setTimeout(lights,1200);setTimeout(gestures,2500);setTimeout(talk,3000);
  }
  return {start,clear};
})();
