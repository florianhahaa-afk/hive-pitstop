// Local demo or a read-only loopback feed. No state persists across reloads.
'use strict';
const sample = [
  {"name":"daf_tools", "room":"code", "project":"Lunar Atlas", "step":"test"},
  {"name":"Pico", "room":"research", "project":"Tide Tables", "step":"read"},
  {"name":"Echo", "room":"lead", "project":"Orbit", "step":"idle"},
  {"name":"Sage", "room":"write", "project":"Field Guide", "step":"idle"},
  {"name":"Iris", "room":"qa", "project":"Star Map", "step":"idle"},
  {"name":"Kite", "room":"kanban", "project":"Mission Board", "step":"idle"},
  {"name":"Luma", "room":"vault", "project":"Sky Notes", "step":"idle"}
];
const palette = {
  code:'#ffad72', research:'#6acbff', lead:'#ce9aff', write:'#ffda7c',
  qa:'#80eaba', kanban:'#86a5ff', vault:'#ff97d2'
};
const words = {
  idle:['Pit Stop','Pit Stop'], read:['Reading sources','Quellen lesen'],
  plan:['Planning','Planen'], build:['Building','Umsetzen'], write:['Writing','Schreiben'],
  test:['Running tests','Tests ausführen'], review:['Reviewing','Prüfen'],
  sort:['Sorting cards','Karten ordnen'], link:['Linking notes','Notizen verknüpfen']
};
const examples = ['test','read','plan','write','review','sort','link'];
const $ = id => document.getElementById(id);
const map = $('map'), modal = $('detail');
const live = location.origin === 'http://127.0.0.1:8765' && location.hash === '#live';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let de=false, count=2, team=[], selected='', previous='', expiry;
const log = new Map(), positions = new Map();
const t = (en,ger) => de ? ger : en;
const active = row => row.step !== 'idle';
function make(tag, cls, text='') {
  const node=document.createElement(tag);
  node.className=cls;
  node.textContent=text;
  return node;
}
function locate(node, x, y, width, height) {
  Object.assign(node.style, {left:x+'px', top:y+'px', width:width+'px', height:height+'px'});
}
function station(r, cls, text) {
  const b=make('button',cls,text);
  b.dataset.name=r.name;
  b.style.setProperty('--ink',palette[r.room]);
  b.title=r.name+' · '+(active(r) ? r.project : 'Pit Stop');
  b.setAttribute('aria-label',b.title);
  b.onclick=()=>{ selected=r.name; describe(); modal.showModal(); };
  return b;
}
function describe() {
  const row=team.find(r=>r.name===selected);
  if(!row) {modal.close(); return;}
  modal.style.setProperty('--ink',palette[row.room]);
  $('art').src='art/'+(active(row)?row.room:'pit')+'.webp';
  $('kind').textContent=$('source').textContent+'   /   '+row.room.toUpperCase();
  $('title').textContent=row.name;
  $('project').textContent=active(row)?row.project:'Pit Stop';
  $('step').textContent='› '+words[row.step][+de];
  $('history').replaceChildren();
  for(const entry of log.get(row.name)||[]) {
    $('history').append(make('li','',entry.time+'  ·  '+words[entry.step][+de]));
  }
  $('hint').textContent=live?t('Changes seen in this tab. No raw commands.','Änderungen in diesem Tab. Keine Rohbefehle.'):
    t('Sample activity only. No agents are running.','Beispieldaten. Es laufen keine Agenten.');
  $('close').textContent='← '+t('Back to Hive','Zurück zur Übersicht');
}
$('close').onclick=()=>modal.close();
modal.onclose=()=>{selected=''};

// Offices flank the central lounge; on portrait displays they sit above and below it.
function layout(n) {
  const w=map.clientWidth, h=map.clientHeight, portrait=w<h;
  const x=w/2, y=h/2;
  let size=Math.min(.97*w,1.15*h), boxes=[];
  if(n && portrait) {
    const upper=Math.ceil(n/2), lower=n-upper;
    const rows=2*Math.ceil(upper/2);
    size=Math.min(w*.92,h*(n>4?.37:.5));
    const band=(h-size*.87)/rows;
    for(let i=0;i<n;i++) {
      const top=i<upper, j=top?i:i-upper, total=top?upper:lower;
      const single=j===total-1 && total%2;
      const cy=top ? y-size*.435-band*(.5+Math.floor(j/2)) : y+size*.435+band*(.5+Math.floor(j/2));
      boxes.push([single?x:w*(j%2?.75:.25),cy,w*(single?.8:.48),band-5]);
    }
  } else if(n) {
    size=Math.min(w*(n<3?.46:n<5?.4:.34),h*(n<3?.94:.87));
    const side=(w-size)/2;
    for(let i=0;i<n;i++) {
      const right=i%2===0, rows=right?Math.ceil(n/2):Math.floor(n/2);
      const bh=h/rows;
      const cy=rows===1 ? h*.41 : bh*(Math.floor(i/2)+.5);
      boxes.push([right?w-side/2:side/2,cy,side-8,Math.min(h*.78,bh-6)]);
    }
  }
  return {x,y,size,boxes};
}
const seats=[[.30,.495],[.44,.52],[.58,.52],[.715,.49],[.28,.68],[.49,.815],[.695,.68]];
function move(r, start, end, node) {
  const bot=make('div','walker');
  bot.style.setProperty('--ink',palette[r.room]);
  bot.append(make('i','bot'));
  locate(bot,0,0,36,49);map.append(bot);
  const frame=([x,y])=>({left:x+'px',top:y+'px'});
  const a=bot.animate([frame(start),frame(end)],{duration:940,easing:'ease-in-out'});
  if(!active(r))node.style.visibility='hidden';
  a.onfinish=()=>{bot.remove();node.style.visibility=''};
}
function render(animate=false) {
  const n=team.filter(active).length, {x,y,size,boxes}=layout(n);
  const focus=document.activeElement, key=focus?.dataset.name, inFooter=focus?.closest('footer');
  const old=new Map(positions);positions.clear();
  for(const item of map.querySelectorAll(':scope > :not(#pit)'))item.remove();
  $('crew').replaceChildren();
  $('source').textContent=live?(team.length?'LIVE':t('NO DATA','KEINE DATEN')):'DEMO';
  $('source').classList.toggle('live',live&&team.length>0);
  $('summary').textContent=team.length ? `${n} ${n===1?t('office','Büro'):t('offices','Büros')}  ·  ${team.length-n} ${t('at the bar','im Pit Stop')}` : t('Waiting for a fresh snapshot','Warte auf aktuelle Daten');
  $('rest').textContent=t('All back','Zurück');
  $('more').setAttribute('aria-label',t('Add office','Büro hinzufügen'));
  $('less').setAttribute('aria-label',t('Remove office','Büro entfernen'));
  $('more').disabled=count>=sample.length;
  $('less').disabled=$('rest').disabled=!count;
  locate($('pit'),x,y,size,size*.84);
  let i=0;
  team.forEach((r,j)=>{
    const busy=active(r), was=old.get(r.name);
    const travel=animate && was && was.busy!==busy && !reduce.matches;
    const b=station(r,busy?'office':'seat','');
    let cx,cy;
    if(busy) {
      const box=boxes[i++];[cx,cy]=box;
      const link=make('div','bridge');
      const angle=Math.atan2(cy-y,cx-x);
      locate(link,x,y,Math.hypot(cx-x,cy-y),Math.max(9,size*.065));
      link.style.transform=`translateY(-50%) rotate(${angle}rad)`;
      map.append(link);
      const art=make('img','');art.alt='';art.src='art/'+r.room+'.webp';
      const caption=make('span','tag');
      caption.append(make('b','',r.name),make('small','',r.project));
      b.append(art,caption);locate(b,...box);
      if(travel)b.classList.add('enter');
    } else {
      const [u,v]=seats[j];
      cx=x+(u-.5)*size;cy=y+(v-.5)*size*.84;
      b.append(make('i','bot'));locate(b,cx,cy,size*.106,size*.147);
    }
    positions.set(r.name,{xy:[cx,cy],busy});map.append(b);
    if(travel)move(r,was.xy,[cx,cy],b);
    const button=station(r,busy?'busy':'',r.name);$('crew').append(button);
    if(key===r.name&&!modal.open)(inFooter?button:b).focus({preventScroll:true});
  });
  if(modal.open)describe();
}
function update(rows) {
  const key=JSON.stringify(rows);
  if(key===previous)return;
  previous=key;
  const time=new Date().toTimeString().slice(0,8);
  for(const name of log.keys())if(!rows.some(r=>r.name===name))log.delete(name);
  for(const row of rows) {
    const last=team.find(r=>r.name===row.name);
    const events=last?.project===row.project ? log.get(row.name)||[] : [];
    if(events[0]?.step!==row.step)events.unshift({step:row.step,time});
    log.set(row.name,events.slice(0,5));
  }
  team=rows;render(true);
}
function demo(n) {
  count=Math.min(sample.length,Math.max(0,n));
  update(sample.map((row,i)=>({...row,step:i<count?examples[i]:'idle'})));
}
async function refresh() {
  const start=Date.now();
  try {
    const res=await fetch('/state',{headers:{'X-Board':'1'}, cache:'no-store',redirect:'error',signal:AbortSignal.timeout(2500)});
    if(!res.ok)throw Error();
    const {team:rows,ttl}=await res.json();
    const left=ttl-(Date.now()-start);
    if(!(left>0 && left<=30000))throw Error();
    clearTimeout(expiry);expiry=setTimeout(()=>update([]),left);
    update(rows);
  } catch {clearTimeout(expiry); update([])}
  setTimeout(refresh,2000);
}
$('language').onclick=()=>{
  de=!de;document.documentElement.lang=de?'de':'en';$('language').textContent=de?'EN':'DE';render();
};
$('controls').hidden=live;
if(live){update([]);refresh()}
else {
  $('rest').onclick=()=>demo(0);$('less').onclick=()=>demo(count-1);$('more').onclick=()=>demo(count+1);
  demo(2);
}
new ResizeObserver(()=>render()).observe(map);
