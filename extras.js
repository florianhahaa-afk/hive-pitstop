// Flickering lamps, idle gestures, speech bubbles and an optional YouTube player.
// Decoration only: no agent data is read here. app.js supplies positions and sentences.
'use strict';
const Extras = (() => {
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const pick=list=>list[Math.floor(Math.random()*list.length)];
  const el=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
  const bubbles=new Map();
  let o, box, stage;
  const still=()=>document.hidden||o.quiet();
  // x, y, width, height in percent of the lounge image
  const LAMPS=[[7.5,45,7,22,'#36d9ff'],[93,45,7,22,'#36d9ff'],[17,36,6,26,'#b26bff'],[82,36,6,26,'#b26bff'],[50,26,34,13,'#ffb066'],[50,10,50,20,'#ffc68a'],[50,55,58,14,'#ff9440'],[50,73,12,12,'#ffb45e']];
  const FLICKER=[{opacity:0},{opacity:.75,offset:.08},{opacity:.05,offset:.16},{opacity:.6,offset:.24},{opacity:.12,offset:.4},{opacity:.5,offset:.5},{opacity:0}];
  const GLOW=[{opacity:0},{opacity:.42,offset:.5},{opacity:0}];
  const GESTURES=[
    n=>n.animate([{rotate:'0deg'},{rotate:'5deg'},{rotate:'0deg'},{rotate:'5deg'},{rotate:'0deg'}],{duration:1300,easing:'ease-in-out'}),
    n=>n.animate([{translate:'0 0'},{translate:'0 -10%'},{translate:'0 0'},{translate:'0 -5%'},{translate:'0 0'}],{duration:850,easing:'ease-out'}),
    n=>n.animate([{scale:'1 1'},{scale:'.95 1.08',offset:.4},{scale:'1.04 .97',offset:.75},{scale:'1 1'}],{duration:1500,easing:'ease-in-out'}),
    n=>n.animate([{translate:'0 0'},{translate:'6% 0',offset:.2},{translate:'6% 0',offset:.45},{translate:'-6% 0',offset:.65},{translate:'0 0'}],{duration:2400,easing:'ease-in-out'}),
    n=>{const cup=el('i','cup');n.append(cup);const a=cup.animate([{opacity:0,translate:'0 40%'},{opacity:1,translate:'0 0',offset:.15},{translate:'-45% -70%',offset:.4},{translate:'-45% -70%',offset:.6},{opacity:1,translate:'0 0',offset:.85},{opacity:0}],{duration:4200,easing:'ease-in-out'});a.onfinish=a.oncancel=()=>cup.remove();return a}
  ];
  function lights() {
    if(!still()&&!calm.matches) {
      const soft=Math.random()>.45;
      pick([...o.lamps.children]).animate(soft?GLOW:FLICKER,{duration:soft?2600:800,easing:'steps(14)'});
      pick(o.crew().filter(c=>!c.idle))?.node.querySelector('.glow')?.animate([{opacity:0},{opacity:.3,offset:.2},{opacity:.1,offset:.45},{opacity:.26,offset:.7},{opacity:0}],{duration:1500,easing:'steps(9)'});
    }
    setTimeout(lights,1500+Math.random()*2600);
  }
  function gestures() {
    const who=!still()&&!calm.matches&&pick(o.crew().filter(c=>c.idle));
    if(who&&!who.node.getAnimations({subtree:true}).length)pick(GESTURES)(who.node);
    setTimeout(gestures,2600+Math.random()*3400);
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
  // Accepts YouTube links only and returns a checked video or playlist id.
  function parse(text) {
    try {
      const u=new URL(/^https?:/.test(text.trim())?text.trim():'https://'+text.trim()), host=u.hostname.replace(/^(www|m|music)\./,'');
      if(!['youtube.com','youtu.be'].includes(host))return null;
      const video=host==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1];
      if(/^[\w-]{11}$/.test(video||''))return video+'?';
      const list=u.searchParams.get('list');
      return /^[\w-]{12,64}$/.test(list||'')?'videoseries?list='+list+'&':null;
    } catch {return null}
  }
  function player() {
    if(box) {box.remove();box=null;return}  // removing the frame also stops the music
    const {t}=o;
    box=el('section');box.id='player';box.setAttribute('aria-label',t('Music','Musik'));
    const row=el('div','row'), close=el('button','',t('Stop & close','Stopp & schließen')), form=el('form'), input=el('input'), go=el('button','',t('Play','Abspielen'));
    const note=el('p','',t('Connects to YouTube only after you press Play.','Verbindet sich erst beim Abspielen mit YouTube.'));
    stage=el('div','stage',t('Paste a YouTube link','YouTube-Link einfügen'));
    input.placeholder='https://youtu.be/…';input.setAttribute('aria-label',t('YouTube link','YouTube-Link'));
    close.onclick=player;row.append(el('b','',t('Pit Stop music','Musik im Pit Stop')),close);form.append(input,go);
    form.onsubmit=e=>{
      e.preventDefault();const id=parse(input.value);
      if(!id){note.textContent=t('That is not a YouTube link.','Das ist kein YouTube-Link.');return}
      const frame=el('iframe');frame.title='YouTube';frame.allow='autoplay; encrypted-media; picture-in-picture';frame.allowFullscreen=true;
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.src='https://www.youtube-nocookie.com/embed/'+id+'autoplay=1&rel=0&playsinline=1';stage.replaceChildren(frame);
    };
    box.append(row,stage,form,note);document.body.append(box);input.focus();
  }
  function start(options) {
    o=options;
    for(const [x,y,w,h,color] of LAMPS) {
      const lamp=el('i');Object.assign(lamp.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});lamp.style.setProperty('--lamp',color);o.lamps.append(lamp);
    }
    setTimeout(lights,1200);setTimeout(gestures,2500);setTimeout(talk,3000);
  }
  return {start,clear,player,parse};
})();
