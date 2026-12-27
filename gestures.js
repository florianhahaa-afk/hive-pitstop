'use strict';
var Gestures=(()=>{
 // Short, finite gestures. Every prop removes itself on finish and on cancel.
 const all={};
 function gesture(name,when,ms,play){
  all[name]={when,ms,run({node,bot,c}){
   const list=[];
   function move(e,frames,time=ms,start=0){
    const a=e.animate(frames,{duration:time,delay:start,easing:'ease-in-out'});
    list.push(a);return a;
   }
   function prop(text,x,y,size,path,time=ms,start=0,color=c||'#fff'){
    const e=document.createElement('span');
    e.textContent=text;e.setAttribute('aria-hidden','true');
    const top=bot?y+'%':`calc(${y}% - 44px * ${y/100})`;
    Object.assign(e.style,{position:'absolute',pointerEvents:'none',left:x+'%',top:top,
     transform:'translate(-50%,-50%)',opacity:0,zIndex:5,color:color,whiteSpace:'nowrap',
     font:'bold '+size+'px/1 sans-serif',textShadow:'0 2px 3px #100923,0 0 6px #08051f'});
    node.append(e);
    const a=move(e,path.map(([x,y,r=0,s=1],i)=>({translate:x+'px '+y+'px',rotate:r+'deg',scale:s,opacity:i&&i<path.length-1?1:0})),time,start);
    a.onfinish=a.oncancel=()=>e.remove();
   }
   play(frames=>move(bot,frames),prop);return list;
  }};
 }
 const tilt=(...angles)=>angles.map(r=>({rotate:r+'deg'}));
 const rise=x=>[[0,0,0,.5],[x,-10,-12],[0,-26,12],[2*x,-44,0,1.2]];
 gesture('coffee','idle',4000,(bot,show)=>{
  bot(tilt(0,0,-8,-8,0,0));
  show('☕',70,62,32,[[0,10],[0,0],[-13,-16,-15],[-13,-16,-24],[0,0],[0,10]]);
  for(let i=0;i<2;i++)show('∿',54,34,23,[[0,0,90],[3,-5,75],[-2,-14,105],[3,-24,90]],1100,1250+i*520,'#fff');
 });
 gesture('wave','idle',2300,(bot,show)=>{
  bot(tilt(0,-7,-4,-7,0));
  show('👋',85,32,34,[[0,12],[0,0,-25],[1,-3,25],[0,0,-25],[1,-3,25],[0,0,-25],[0,12]]);
 });
 gesture('look','idle',2800,bot=>bot([0,-1,-1,1,1,0].map(x=>({translate:8*x+'% 0',rotate:9*x+'deg',scale:(1-.14*Math.abs(x))+' 1'}))));
 gesture('stretch','idle',2100,bot=>bot([{scale:1},{scale:'1.1 .86',translate:'0 7%'},{scale:'.9 1.24',translate:'0 -12%'},{scale:'.9 1.24',translate:'0 -12%'},{scale:1}] ));
 gesture('doze','idle',4600,(bot,show)=>{
  bot(tilt(0,14,18,14,18,0));
  for(let i=0;i<3;i++)show('z',70,24,21+6*i,rise(7),2100,500+850*i,'#caf6ff');
 });
 gesture('read','idle',3900,(bot,show)=>{
  bot(tilt(0,6,-5,6,0));
  show('📰',50,66,42,[[0,14,0,.4],[0,0,-5],[0,-4,5],[0,0,-5],[0,14,0,.4]]);
 });
 gesture('nod','idle',1400,bot=>bot([0,8,0,8,0].map(y=>({translate:'0 '+y+'%',scale:'1 '+(1-y/80)}))));
 gesture('dance','music',2600,bot=>bot([0,-1,1,-1,1,-1,1,0].map(x=>({rotate:x*15+'deg',translate:x*10+'% '+(x<0?-14:0)+'%'}))));
 gesture('notes','music',3200,(_,show)=>{
  for(let i=0;i<4;i++)show(i%2?'♫':'♪',i%2?78:22,26,34,rise(i%2?9:-9),1700,i*500,i%2?'#ffdf67':'#67faff');
 });
 gesture('type','work',2000,(_,show)=>{
  for(let i=0;i<5;i++){
   const x=i%2?15:-13;
   show('✦',57,44,26,[[0,0,0,.2],[x/2,-5,25],[x,-9,50],[x*1.5,-16,90,.3]],600,i*350,'#fff49a');
  }
 });
 gesture('think','work',3000,(_,show)=>{
  for(let i=0;i<3;i++)show('●',40+5*i,31-4*i,15+4*i,[[0,5,0,.2],[0,0],[0,-3],[0,-9,0,.6]],2000,i*450,'#edfbff');
 });
 gesture('done','work',2200,(_,show)=>show('✓',58,42,40,[[0,6,-25,.2],[0,-4,8,1.3],[0,-7],[0,-9],[0,-24]],2200,0,'#66ffad'));
 gesture('question','blocked',2900,(_,show)=>show('?',43,29,39,[[0,8,0,.3],[0,0,-12],[0,-5,12],[0,0,-12],[0,-10]],2900,0,'#ffce56'));
 return all;
})();
if(typeof module!=='undefined')module.exports=Gestures;
