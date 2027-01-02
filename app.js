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
  blocked:['Blocked','Blockiert'],
  waiting:['Waiting for the next task','Wartet auf die nächste Aktion'],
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
let de=false, count=2, helper=false, paused=false, team=[], selected='', previous='', expiry;
const log = new Map(), positions = new Map();
const t = (en,ger) => de ? ger : en;
// A room with blocked work stays open. Only a fresh report without the blocker may close it.
// A room with a day plan (info) stays open too, but says that it is waiting.
const active = row => row.step !== 'idle' || row.blocked > 0 || !!row.info;
const stepOf = row => row.step!=='idle' ? row.step : row.blocked>0 ? 'blocked' : row.info ? 'waiting' : 'idle';
const planWords = {done:['done','erledigt'],running:['running','läuft'],next:['next','als Nächstes'],open:['later','später'],missed:['did not run','nicht gelaufen'],failed:['failed','fehlgeschlagen']};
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
  b.title=r.name+(r.parent?' ('+t('subagent of ','Unteragent von ')+r.parent+')':'')+' · '+(active(r) ? r.project : 'Pit Stop');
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
  $('step').textContent='› '+words[stepOf(row)][+de]+(row.blocked?' · '+row.blocked+' '+t('blocked','blockiert'):'');
  showInfo(row.info);
  $('history').replaceChildren();
  for(const entry of log.get(row.name)||[]) {
    $('history').append(make('li','',entry.time+'  ·  '+words[entry.step][+de]));
  }
  $('hint').textContent=live?t('Changes seen in this tab. No raw commands.','Änderungen in diesem Tab. Keine Rohbefehle.'):
    t('Sample activity only. No agents are running.','Beispieldaten. Es laufen keine Agenten.');
  $('close').textContent='← '+t('Back to Hive','Zurück zur Übersicht');
}
function showInfo(info) {
  const box=$('info');box.replaceChildren();box.hidden=!info;modal.classList.toggle('wide',!!info);
  if(!info)return;
  if(info.note)box.append(make('p','note',info.note));
  const part=(title,rows,draw)=>{
    if(!rows?.length)return;
    const section=make('section',''), list=make('ul','');
    section.append(make('h3','',title),list);rows.forEach(r=>list.append(draw(r)));box.append(section);
  };
  const pair=r=>{const li=make('li','pair');li.append(make('span','',r.label),make('b','',r.value));return li};
  part(t('Day plan','Tagesplan'),info.plan,r=>{
    const li=make('li','plan '+r.state);li.append(make('time','',r.time),make('span','',r.text),make('em','',planWords[r.state][+de]));return li;
  });
  part(t('Channel','Kanal'),info.stats,pair);
  part(t('Most watched','Meistgesehen'),info.top,pair);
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
    size=Math.min(w*(n<3?.46:n<5?.4:n<8?.34:.32),h*(n<3?.94:n<8?.87:.72));
    const side=(w-size)/2;
    for(let i=0;i<n;i++) {
      const right=i%2===0, rows=right?Math.ceil(n/2):Math.floor(n/2);
      const k=Math.floor(i/2), columns=rows>3?2:1, lines=Math.ceil(rows/columns);
      const bh=h/lines, cw=side/columns, edge=cw*(columns===1?.5:k%columns?1.5:.5);
      const cy=lines===1 ? h*.41 : bh*(Math.floor(k/columns)+.5);
      boxes.push([right?w-edge:edge,cy,cw-8,Math.min(h*.78,bh-6)]);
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
  // An idle subagent has gone home: it has no seat of its own.
  const shown=team.filter(r=>active(r)||!r.parent);
  const n=shown.filter(active).length, {x,y,size,boxes}=layout(n);
  const focus=document.activeElement, key=focus?.dataset.name, inFooter=focus?.closest('footer');
  const old=new Map(positions);positions.clear();
  for(const item of map.querySelectorAll(':scope > :not(#pit,#lamps,#bar)'))item.remove();
  $('crew').replaceChildren();
  $('source').textContent=live?(team.length?'LIVE':t('NO DATA','KEINE DATEN')):'DEMO';
  $('source').classList.toggle('live',live&&team.length>0);
  $('summary').textContent=team.length ? `${n} ${n===1?t('office','Büro'):t('offices','Büros')}  ·  ${shown.length-n} ${t('at the bar','im Pit Stop')}` : t('Waiting for a fresh snapshot','Warte auf aktuelle Daten');
  $('rest').textContent=t('All back','Zurück');
  $('more').setAttribute('aria-label',t('Add office','Büro hinzufügen'));
  $('less').setAttribute('aria-label',t('Remove office','Büro entfernen'));
  $('more').disabled=count>=sample.length;
  $('less').disabled=$('rest').disabled=!count;
  for(const id of ['pit','lamps','bar'])locate($(id),x,y,size,size*.84);
  $('helper').textContent=t('Subagent','Unteragent');$('helper').setAttribute('aria-pressed',helper);
  $('music').textContent=t('Music','Musik');$('pause').textContent=paused?t('Resume','Weiter'):'Pause';
  let i=0, seat=0;
  const regular=team.filter(r=>!r.parent);
  shown.forEach(r=>{
    const busy=active(r), was=old.get(r.name)||(r.parent&&animate?{xy:old.get(r.parent)?.xy||[x,y],busy:false}:undefined);
    const travel=animate && was && was.busy!==busy && !reduce.matches;
    const b=station(r,busy?'office':'seat','');
    let cx,cy;
    if(busy) {
      if(r.info)b.classList.add('info');
      const box=boxes[i++];[cx,cy]=box;
      const link=make('div','bridge');
      const angle=Math.atan2(cy-y,cx-x);
      locate(link,x,y,Math.hypot(cx-x,cy-y),Math.max(9,size*.065));
      link.style.transform=`translateY(-50%) rotate(${angle}rad)`;
      map.append(link);
      const art=make('img','');art.alt='';art.src='art/'+r.room+'.webp';
      const caption=make('span','tag');
      caption.append(make('b','',r.name),make('small','',r.blocked?r.blocked+' '+t('blocked','blockiert'):r.parent?t('for ','für ')+r.parent:r.project));
      if(r.info?.line)caption.append(make('small','',r.info.line));
      b.classList.toggle('blocked',r.blocked>0);b.classList.toggle('sub',!!r.parent);
      b.append(art,make('i','glow'),caption);locate(b,...box);
      if(travel)b.classList.add('enter');
    } else {
      const [u,v]=seats[regular.indexOf(r)];
      cx=x+(u-.5)*size;cy=y+(v-.5)*size*.84;
      b.append(make('i','bot'));locate(b,cx,cy,size*.106,size*.147);
    }
    positions.set(r.name,{xy:[cx,cy],busy,node:b,size});map.append(b);
    if(travel)move(r,was.xy,[cx,cy],b);
    const button=station(r,busy?'busy':'',r.name);$('crew').append(button);
    if(key===r.name&&!modal.open)(inFooter?button:b).focus({preventScroll:true});
  });
  // Subagents that finished walk back to their parent and leave.
  if(animate && !reduce.matches)for(const [name,was] of old)if(was.sub&&!positions.has(name)) {
    const home=positions.get(was.sub)?.xy||[x,y], ghost=make('i','');
    move({room:was.room,step:'build'},was.xy,home,ghost);
  }
  for(const r of shown)Object.assign(positions.get(r.name),{sub:r.parent,room:r.room});
  Extras.clear();Bar.draw();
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
    if(events[0]?.step!==stepOf(row))events.unshift({step:stepOf(row),time});
    log.set(row.name,events.slice(0,5));
  }
  team=rows;render(true);
}
function demo(n) {
  count=Math.min(sample.length,Math.max(0,n));
  const rows=sample.map((row,i)=>({...row,step:i<count?examples[i]:'idle'}));
  if(helper)rows.push({name:'Helper 1',room:'code',project:rows[0].project,step:'read',parent:rows[0].name});
  update(rows);
}
async function refresh() {
  if(paused){setTimeout(refresh,2000);return}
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
$('rest').hidden=$('less').hidden=$('more').hidden=$('helper').hidden=live;
if(live&&navigator.language.startsWith('de'))$('language').click();
if(live){update([]);refresh()}
else {
  $('rest').onclick=()=>demo(0);$('less').onclick=()=>demo(count-1);$('more').onclick=()=>demo(count+1);
  $('helper').onclick=()=>{helper=!helper;demo(count)};
  demo(2);
}
// Speech uses only the public display labels: name, project, step and the blocked count.
function sentence(r) {
  if(r.blocked)return t(`${r.blocked} blocked. I keep this room open.`,`${r.blocked} blockiert. Ich lasse den Raum offen.`);
  if(r.step==='idle'&&r.info)return r.info.line||words.waiting[+de];
  if(!active(r))return t('Ready for the next task','Bereit für die nächste Aufgabe');
  return words[r.step][+de]+' · '+r.project;
}
function chat() {
  const waiting=team.filter(r=>!active(r)&&!r.parent), busy=team.filter(active);
  if(waiting.length<2)return null;
  const a=Math.floor(Math.random()*waiting.length), b=(a+1)%waiting.length, r=busy[Math.floor(Math.random()*busy.length)];
  return [[waiting[a].name,r?t(`What is ${r.name} doing?`,`Was macht ${r.name}?`):t('Anyone working?','Arbeitet gerade jemand?')],
    [waiting[b].name,r?words[stepOf(r)][+de]+' · '+(r.blocked||r.project):t('No active task reported','Keine laufende Aufgabe gemeldet')]];
}
$('music').onclick=()=>Bar.toggle();
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?t('Resume','Weiter'):'Pause';if(paused)Extras.clear()};
new ResizeObserver(()=>render()).observe(map);
Bar.start($('bar'),t);
Extras.start({map,lamps:$('lamps'),t,quiet:()=>paused||modal.open||!team.length,
  crew:()=>team.filter(r=>positions.has(r.name)).map(r=>({...positions.get(r.name),name:r.name,ink:palette[r.room],idle:!active(r),blocked:r.blocked>0,text:(live?'':'Demo · ')+sentence(r)})),
  chat:()=>chat()?.map(([who,text])=>[who,(live?'':'Demo · ')+text])});
