// The monitor hanging in the bar: an optional YouTube player that shrinks onto the wall and keeps playing.
// Nothing connects to YouTube before the user switches it on.
'use strict';
const Bar = (() => {
  const HOST='https://www.youtube-nocookie.com';
  const el=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
  const read=(k,other)=>{try{return JSON.parse(localStorage.getItem('hive-'+k))??other}catch{return other}};
  const keep=(k,v)=>{try{localStorage.setItem('hive-'+k,JSON.stringify(v))}catch{}};
  let t, monitor, glass, label, panel, slot, screen, title, note, power, sound, level, list, input, go, shrink, next;
  let frame=null, open=false, muted=read('muted',false), volume=read('volume',70), songs=[], now=null, state=-1, until=0;
  // Accepts YouTube links only and returns a checked video or playlist id.
  function parse(text) {
    try {
      const u=new URL(/^https?:/.test(text.trim())?text.trim():'https://'+text.trim()), host=u.hostname.replace(/^(www|m|music)\./,'');
      if(!['youtube.com','youtu.be'].includes(host))return null;
      const video=host==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1];
      if(/^[\w-]{11}$/.test(video||''))return {id:video};
      const many=u.searchParams.get('list');
      return /^[\w-]{12,64}$/.test(many||'')?{id:many,many:true}:null;
    } catch {return null}
  }
  const valid=s=>s&&typeof s.name==='string'&&/^[\w-]{11,64}$/.test(s.id);
  const send=(func,...args)=>frame?.contentWindow?.postMessage(JSON.stringify({event:'command',func,args}),HOST);
  const tune=()=>{send(muted?'mute':'unMute');send('setVolume',volume)};
  function play(song) {
    now=song;state=-1;
    const f=el('iframe');f.title='YouTube';f.allow='autoplay; encrypted-media; picture-in-picture';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
    f.src=HOST+'/embed/'+(song.many?'videoseries?list='+song.id+'&':song.id+'?')+'autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin='+encodeURIComponent(location.origin)+(muted?'&mute=1':'');
    f.onload=()=>{for(const ms of [0,600,2000])setTimeout(()=>{if(frame===f){f.contentWindow.postMessage(JSON.stringify({event:'listening',id:1}),HOST);tune()}},ms)};
    frame=f;screen.replaceChildren(f);draw();
  }
  const skip=()=>{if(songs.length)play(songs[(songs.findIndex(s=>s.id===now?.id)+1)%songs.length])};
  addEventListener('message',e=>{
    if(e.origin!==HOST||!frame||e.source!==frame.contentWindow)return;
    let d;try{d=JSON.parse(e.data)}catch{return}
    if(d?.event==='onError'){note.textContent=t('YouTube cannot play this here.','YouTube kann das hier nicht abspielen.');return}
    const i=d?.info, before=state;if(!i||typeof i!=='object')return;
    if(Number.isInteger(i.playerState))state=i.playerState;
    const name=i.videoData?.title;
    if(now&&!now.many&&typeof name==='string'&&name&&now.name!==name.slice(0,80)){now.name=name.slice(0,80);keep('songs',songs);chips()}
    if(state===0&&before!==0&&!now?.many)skip();else draw();
  });
  function chips() {
    list.replaceChildren(...songs.flatMap(s=>{
      const b=el('button','',s.name), x=el('button','drop','×');b.dataset.id=s.id;b.onclick=()=>play(s);
      x.setAttribute('aria-label',t('Remove ','Entfernen: ')+s.name);x.onclick=()=>{songs=songs.filter(z=>z!==s);keep('songs',songs);chips()};return [b,x]}));
    draw();
  }
  function draw() {
    if(!monitor)return;
    const on=!!frame;
    monitor.classList.toggle('on',on);monitor.setAttribute('aria-expanded',String(open));
    monitor.setAttribute('aria-label',open?t('Shrink player','Player verkleinern'):t('Open YouTube player','YouTube-Player öffnen'));
    label.textContent=open?t('Shrink','Verkleinern'):t('Music','Musik');shrink.textContent=t('Shrink','Verkleinern');next.textContent=t('Next song','Nächstes Lied');go.textContent=t('Play','Abspielen');
    title.textContent=on?now.name:t('Monitor off','Monitor aus');
    note.textContent=on?({1:muted?t('Playing without sound','Läuft ohne Ton'):t('Playing','Läuft'),2:t('Paused','Angehalten')})[state]||t('Starting','Startet'):t('Connects to YouTube only when you switch it on.','Verbindet sich erst beim Einschalten mit YouTube.');
    power.textContent=on?t('Switch off','Ausschalten'):t('Switch on','Einschalten');sound.textContent=muted?t('Sound on','Ton einschalten'):t('Sound off','Ton ausschalten');level.disabled=muted;
    input.placeholder=t('Paste a YouTube link','YouTube-Link einfügen');input.setAttribute('aria-label',input.placeholder);level.setAttribute('aria-label',t('Volume','Lautstärke'));
    for(const b of list.children)b.classList.toggle('on',on&&b.dataset.id===now.id);
    panel.hidden=!open;screen.hidden=!on;screen.inert=!open;screen.classList.toggle('small',!open);place();
  }
  // The frame never moves in the document (that would restart the song); it is only scaled onto the wall monitor.
  function place() {
    if(open){const m=monitor.getBoundingClientRect(),w=panel.offsetWidth;panel.style.left=(m.left>w+20?m.left-w-20:(innerWidth-w)/2)+'px'}
    if(screen.hidden)return;
    const a=(open?slot:glass).getBoundingClientRect(), p=panel.getBoundingClientRect(), cut=x=>Math.max(0,Math.min(100,100*x/a.height));
    screen.style.transform=`translate(${a.left}px,${a.top}px) scale(${a.width/screen.offsetWidth},${a.height/screen.offsetHeight})`;
    screen.style.clipPath=open?`inset(${cut(p.top-a.top)}% 0 ${cut(a.bottom-p.bottom)}% 0)`:'';
  }
  function follow() {const idle=performance.now()>until;until=performance.now()+900;if(!idle)return;const step=()=>{place();if(performance.now()<until)requestAnimationFrame(step)};step()}
  function toggle(value=!open) {open=value;draw();if(open)power.focus({preventScroll:true});else monitor.focus({preventScroll:true})}
  function start(bar,translate) {
    t=translate;
    monitor=el('button');monitor.id='monitor';glass=el('span','glass');label=el('b');glass.append(el('i'),label);monitor.append(glass);monitor.onclick=()=>toggle();bar.append(monitor);
    panel=el('section');panel.id='player';title=el('b');shrink=el('button');shrink.onclick=()=>toggle(false);
    const head=el('div','row'), keys=el('div','row'), form=el('form');head.append(title,shrink);slot=el('div','stage');
    power=el('button');power.onclick=()=>{if(frame){frame=null;state=-1;screen.replaceChildren();draw()}else if(now||songs[0])play(now||songs[0]);else{note.textContent=t('Paste a YouTube link first.','Füge zuerst einen YouTube-Link ein.');input.focus()}};
    sound=el('button');sound.onclick=()=>{muted=!muted;keep('muted',muted);tune();draw()};
    level=el('input');level.type='range';level.min=0;level.max=100;level.value=volume;level.oninput=()=>{volume=+level.value;keep('volume',volume);tune()};
    next=el('button');next.onclick=skip;keys.append(power,sound,level,next);list=el('div','songs');input=el('input');go=el('button');form.append(input,go);note=el('p');note.setAttribute('role','status');
    form.onsubmit=e=>{
      e.preventDefault();const found=parse(input.value);
      if(!found){note.textContent=t('That is not a YouTube link.','Das ist kein YouTube-Link.');return}
      let song=songs.find(s=>s.id===found.id);
      if(!song){song={...found,name:found.many?'Playlist':'YouTube'};songs=[...songs,song].slice(-12);keep('songs',songs);chips()}
      input.value='';play(song);
    };
    panel.append(head,slot,keys,list,form,note);panel.onscroll=place;panel.onkeydown=e=>{if(e.key==='Escape')toggle(false)};
    screen=el('div');screen.id='screen';document.body.append(panel,screen);
    const saved=read('songs',[]);songs=Array.isArray(saved)?saved.filter(valid).slice(-12):[];chips();
    new ResizeObserver(follow).observe(bar);bar.addEventListener('transitionrun',follow);addEventListener('resize',follow);
  }
  return {start,toggle,draw,parse,playing:()=>!!frame&&state===1};
})();
