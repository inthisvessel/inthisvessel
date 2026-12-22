{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
/* what the visitor does, read back at the base; lives only in this page */
const V={stir:0,drops:0,lifted:0,owner:false,t1:0,t2:0,m1:0,m2:0,toys:[]};

/* run fn(dt, now) each frame while el is on screen */
function whileSeen(el,fn){
  let on=false,last=0;
  const loop=t=>{if(!on)return;const dt=Math.min(40,t-last||16);last=t;fn(dt,t);requestAnimationFrame(loop)};
  new IntersectionObserver(([e])=>{const was=on;on=e.isIntersecting;if(on&&!was)requestAnimationFrame(loop)}).observe(el);
}
function fit(cv,after){
  const c=cv.getContext('2d'),s={c,w:0,h:0};
  const size=()=>{const d=Math.min(devicePixelRatio||1,2);s.w=cv.clientWidth;s.h=cv.clientHeight;cv.width=s.w*d;cv.height=s.h*d;c.setTransform(d,0,0,d,0,0);after&&after(s)};
  const ro=new ResizeObserver(size);ro.observe(cv);size();return s;
}

/* ---------- rim: a real water surface the headline floats on ---------- */
{
  const hero=$('#hero'),N=180,y=new Float32Array(N),v=new Float32Array(N);
  let level=0,words=[],bits=[],falling=[],px=0,py=0,pt=0;
  const S=fit($('#water'),place);
  function place(){
    const b=hero.getBoundingClientRect();
    $$('h1 .w').forEach(w=>w.style.transform='');
    words=$$('h1 .w').map(w=>{const r=w.getBoundingClientRect();return{w,x:r.left-b.left+r.width/2,r:r.width/2,bot:r.bottom-b.top,h:r.height}});
    const low=Math.max(...words.map(o=>o.bot));level=low-words[0].h*.38;
    words.forEach(o=>o.k=o.bot>low-8?1:.22);
  }
  document.fonts&&document.fonts.ready.then(place);
  const ix=x=>clamp(Math.round(x/S.w*(N-1)),1,N-2);
  const push=(x,f,r=5)=>{const c=ix(x);for(let i=-r;i<=r;i++){const j=c+i;if(j>0&&j<N-1)v[j]+=f*Math.cos(i/r*Math.PI/2)}};
  hero.addEventListener('pointermove',e=>{
    const b=hero.getBoundingClientRect(),x=e.clientX-b.left,yy=e.clientY-b.top,dt=e.timeStamp-pt;
    if(dt<120){
      const d=Math.hypot(x-px,yy-py),near=1-Math.abs(yy-level)/170;
      if(near>0){V.stir+=d;push(x,clamp((yy-py)*.07+Math.sign(yy-level||1)*d*.022,-2.4,2.4)*near)}
      else if(yy>level&&d>6&&bits.length<90)bits.push({x,y:yy,vx:0,vy:-.6-Math.random(),r:1.5+Math.random()*4,up:1});
    }
    px=x;py=yy;pt=e.timeStamp;
  });
  hero.addEventListener('click',e=>{if(e.target.closest('a'))return;const b=hero.getBoundingClientRect();V.drops++;falling.push({x:e.clientX-b.left,y:Math.min(e.clientY-b.top,level-30),vy:0})});
  let sy=scrollY;addEventListener('scroll',()=>{const d=clamp(scrollY-sy,-40,40);sy=scrollY;if(scrollY<innerHeight)push(S.w*(.2+Math.random()*.6),d*.03,14)},{passive:true});
  whileSeen(hero,(dt,t)=>{
    const {c,w,h}=S;
    for(let k=0;k<2;k++){
      for(let i=1;i<N-1;i++)v[i]=(v[i]+(y[i-1]+y[i+1]-2*y[i])*.2-y[i]*.0035)*.988;
      for(let i=1;i<N-1;i++)y[i]=clamp(y[i]+v[i],-70,70);
      y[0]=y[1];y[N-1]=y[N-2];
    }
    const swell=calm?()=>0:x=>Math.sin(x/170+t/1300)*4+Math.sin(x/71-t/900)*2;
    const at=x=>{const f=clamp(x/w,0,1)*(N-1),i=Math.min(N-2,f|0);return y[i]+(y[i+1]-y[i])*(f-i)+swell(x)};
    c.clearRect(0,0,w,h);
    const poly=(lift,amp,off)=>{c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+8;x+=8)c.lineTo(x,level-lift+at(x+off)*amp);c.lineTo(w,h);c.closePath()};
    poly(13,.55,90);c.fillStyle='#b4c7e4';c.fill();
    const g=c.createLinearGradient(0,level,0,h);g.addColorStop(0,'#8ba9d0');g.addColorStop(.28,'#53749f');g.addColorStop(.6,'#3d5a80');g.addColorStop(1,'#3d5a80');
    poly(0,1,0);c.fillStyle=g;c.fill();
    c.save();c.clip();
    for(let i=0;i<6;i++){const x=w*(i+.3)/6+(calm?0:Math.sin(t/2600+i*2)*50),s=40+i%3*34;
      const l=c.createLinearGradient(0,level,0,level+(h-level)*.95);l.addColorStop(0,'rgba(225,237,255,.24)');l.addColorStop(1,'rgba(225,237,255,0)');
      c.fillStyle=l;c.beginPath();c.moveTo(x,level-60);c.lineTo(x+s,level-60);c.lineTo(x+s*2.4-140,h);c.lineTo(x-180,h);c.fill()}
    c.restore();
    c.beginPath();for(let x=0;x<=w+8;x+=8)c.lineTo(x,level+at(x));c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=2.5;c.stroke();
    falling=falling.filter(d=>{
      d.vy+=.5;d.y+=d.vy;c.fillStyle='#3d5a80';c.beginPath();c.arc(d.x,d.y,8,0,TAU);c.moveTo(d.x-7,d.y-4);c.lineTo(d.x,d.y-21);c.lineTo(d.x+7,d.y-4);c.fill();
      if(d.y<level+at(d.x))return true;
      push(d.x,3+d.vy*.12,13);for(let i=0;i<16;i++)bits.push({x:d.x,y:level-6,vx:(Math.random()-.5)*6,vy:-3-Math.random()*6,r:1.5+Math.random()*3});return false});
    bits=bits.filter(b=>{b.x+=b.vx;b.y+=b.vy;if(!b.up)b.vy+=.32;c.beginPath();c.arc(b.x,b.y,b.r,0,TAU);
      if(b.up){c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=1.2;c.stroke();return b.y>level+at(b.x)}
      c.fillStyle='#6f8fbb';c.fill();return b.y<level+at(b.x)+6});
    if(!calm)for(const o of words){const a=at(o.x-o.r*.6),b=at(o.x+o.r*.6);o.w.style.transform=`translateY(${((a+b)/2*o.k).toFixed(2)}px) rotate(${(Math.atan2(b-a,o.r*1.2)*o.k*.7).toFixed(4)}rad)`}
  });
  if(!calm)setTimeout(()=>falling.push({x:S.w*.5,y:S.h*.14,vy:0}),700);
}

/* ---------- drawer: 214 slips that only move while someone holds them ---------- */
{
  const TOTAL=214,OPEN=22,HANDS=7,sec=$('#care'),cv=$('#slips'),field=$('#field'),own=$('#own'),lineL=$('#lineL');
  let R={x:0,y:0,w:1,h:1},pitch=20,line=0,seen=0,auto=false,t0=0,P=null,slips=[];
  const S=fit(cv,()=>{
    const a=cv.getBoundingClientRect(),b=field.getBoundingClientRect(),old=R;
    R={x:b.left-a.left,y:b.top-a.top,w:b.width,h:b.height};pitch=R.w/24;line=R.y+pitch*8+22;lineL.style.top=line-R.y+8+'px';
    if(!slips.length)slips=Array.from({length:TOTAL},(_,i)=>({i,x:R.x+Math.random()*R.w,y:line+60+Math.random()*(R.h-(line-R.y)-60),vx:0,vy:0,r:Math.random()*TAU,rest:Math.random()**2.2,ph:Math.random()*TAU,slot:-1}));
    else slips.forEach(s=>{s.x=R.x+(s.x-old.x)/old.w*R.w;s.y=R.y+(s.y-old.y)/old.h*R.h});
  });
  const cell=n=>({x:R.x+(n%24+.5)*pitch,y:R.y+((n/24|0)+.5)*pitch});
  const move=e=>{const b=cv.getBoundingClientRect();P={x:e.clientX-b.left,y:e.clientY-b.top}};
  sec.addEventListener('pointermove',move);sec.addEventListener('pointerdown',move);sec.addEventListener('pointerleave',()=>P=null);
  cv.addEventListener('keydown',e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();
    P=P||{x:R.x+R.w/2,y:R.y+R.h*.85};P={x:clamp(P.x+d[0]*24,R.x,R.x+R.w),y:clamp(P.y+d[1]*24,R.y,R.y+R.h)}});
  cv.addEventListener('blur',()=>P=null);
  const arrive=s=>{s.slot=seen++;$('#seen').textContent=seen};
  const H=$('#careH'),Pt=$('#careP'),h0=H.textContent,p0=Pt.textContent;
  own.addEventListener('click',()=>{
    if(auto){auto=false;seen=0;slips.forEach(s=>{s.slot=-1;s.q=null});$('#seen').textContent=0;$('#heldL').textContent='In your hands';H.textContent=h0;Pt.textContent=p0;own.textContent='Give every referral an owner';lineL.textContent='Lift them past here';return}
    auto=true;V.owner=true;t0=performance.now();P=null;
    const left=slips.filter(s=>s.slot<0),keep=Math.min(OPEN,left.length);
    left.sort((a,b)=>a.y-b.y).forEach((s,k)=>{s.q=k<left.length-keep?{at:calm?0:300+k*24}:{open:k-(left.length-keep)}});
    H.textContent='Now they move without you.';Pt.textContent='One accountable owner, a next action on every row, and “patient seen” as the finish line. Referral time went from 12+ months to about 2 weeks.';
    $('#heldL').textContent='Still open, all moving';own.textContent='Take the owner away';lineL.textContent='Next in line';
  });
  whileSeen(sec,(dt,t)=>{
    const {c,w,h}=S;c.clearRect(0,0,w,h);
    let mine=new Set();
    if(P&&!auto)mine=new Set(slips.filter(s=>s.slot<0).map(s=>[Math.hypot(s.x-P.x,s.y-P.y),s]).filter(a=>a[0]<pitch*5.5).sort((a,b)=>a[0]-b[0]).slice(0,HANDS).map(a=>a[1]));
    if(P&&!auto){const g=c.createRadialGradient(P.x,P.y,0,P.x,P.y,pitch*7);g.addColorStop(0,'rgba(199,218,250,.3)');g.addColorStop(1,'rgba(199,218,250,0)');c.fillStyle=g;c.fillRect(0,0,w,h)}
    c.setLineDash([6,7]);c.strokeStyle='rgba(219,229,245,.55)';c.lineWidth=1.5;c.beginPath();c.moveTo(R.x,line);c.lineTo(R.x+R.w,line);c.stroke();c.setLineDash([]);
    let k=0;const sw=pitch*.78,sh=pitch*.58;
    for(const s of slips){
      let hot=0,turn=0;
      if(s.slot>=0||(s.q&&(s.q.open!=null))){
        const g=s.slot>=0?cell(s.slot):{x:R.x+(s.q.open+1.5)*pitch,y:line+58+(calm?0:Math.sin(t/500+s.q.open*.5)*7)},e=calm?1:.09;
        s.x+=(g.x-s.x)*e;s.y+=(g.y-s.y)*e;s.vx=s.vy=0;hot=s.slot>=0?1:2;
      }else if(s.q){hot=1;if(t-t0>s.q.at)arrive(s)}
      else if(mine.has(s)){
        const a=k++/HANDS*TAU+t/900;s.vx+=(P.x+Math.cos(a)*pitch*1.5-s.x)*.02;s.vy+=(P.y+Math.sin(a)*pitch*1.1-s.y)*.02;s.vx*=.82;s.vy*=.82;s.x+=s.vx;s.y+=s.vy;hot=1;
        if(s.y<line-4){V.lifted++;arrive(s)}
      }else{
        const floor=R.y+R.h-sh-s.rest*R.h*.3;
        s.vy+=s.y<floor?.018:-(s.y-floor)*.01;s.vx+=calm?0:Math.sin(t/800+s.ph)*.006;s.vx*=.97;s.vy*=.965;
        s.x=clamp(s.x+s.vx,R.x+sw/2,R.x+R.w-sw/2);s.y+=s.vy;turn=s.r+(calm||s.y>floor-4?0:Math.sin(t/900+s.ph)*.25);
      }
      s.a=(s.a??s.r)+((hot?0:turn)-(s.a??s.r))*.1;
      c.save();c.translate(s.x,s.y);c.rotate(s.a);c.fillStyle=hot==2?'#ffd2af':hot?'#ffffff':'#8fa5c8';c.fillRect(-sw/2,-sh/2,sw,sh);
      c.fillStyle=hot?'rgba(61,90,128,.65)':'rgba(22,35,58,.5)';c.fillRect(-sw*.34,-sh*.22,sw*.68,1.4);c.fillRect(-sw*.34,sh*.12,sw*.42,1.4);c.restore();
    }
    const n=auto?TOTAL-seen:mine.size,d=$('#held');if(+d.textContent!==n)d.textContent=n;
  });
}

/* ---------- booth: two cues on the original remote, two on the redesign ---------- */
{
  const icon={present:'<path d="M3 4h18v12H3zM12 16v5M8 21h8"/>',timers:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',macros:'<path d="M8 8h8v8H8zM8 8V5.5A2.5 2.5 0 1 0 5.5 8zM16 8V5.500A2.5 2.5 0 1 1 18.5 8zM8 16v2.500A2.5 2.5 0 1 1 5.5 16zM16 16v2.500A2.5 2.5 0 1 0 18.5 16z"/>',messages:'<path d="M3 5h18v11H12l-5 4v-4H3z"/>'};
  const name={present:'Present',timers:'Timers',macros:'Macros',messages:'Messages',prev:'Previous',next:'Next slide'};
  const slides=['Good morning','Please find a seat','Let’s begin','Thank you for coming'];
  const rounds=[[['macros','“Run the walk-in macro.”'],['next','“Next slide.”']],[['messages','“Tell the stage they have five minutes.”'],['next','“Next slide.”']]];
  const ph=$('#phone'),big=$('#big'),cue=$('#cue'),go=$('#go'),note=$('#phNote'),clock=$('#clock'),rail=$('#rail');
  rail.innerHTML=Object.keys(icon).map(k=>`<button type="button" data-k="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${icon[k]}</svg><span>${name[k]}</span></button>`).join('');
  let round=0,step=0,start=0,miss=0,live=false,slide=0,timer;
  const show=()=>{$('#cur span').textContent=big.firstElementChild.textContent=slides[slide];$('#nxt span').textContent=slides[slide+1]||'End of service'};
  function begin(){
    if(round>1){round=0;V.t1=V.t2=V.m1=V.m2=0;$('#times').hidden=true;slide=0;big.classList.remove('warm');$('#foot').textContent='';show()}
    ph.className='phone '+(round?'after':'before');$('#skin').textContent=round?'Redesigned remote':'Original remote';
    step=0;miss=0;live=true;go.hidden=true;if(innerWidth<=900)$('.stage').scrollIntoView();note.textContent='';cue.textContent=rounds[round][0][1];start=performance.now();
    clearInterval(timer);timer=setInterval(()=>clock.textContent=((performance.now()-start)/1000).toFixed(1)+' s',100);
  }
  go.addEventListener('click',begin);
  ph.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;
    if(k==='next')slide=Math.min(slide+1,3);if(k==='prev')slide=Math.max(slide-1,0);
    if(k==='macros')big.classList.toggle('warm',live?true:undefined);if(k==='messages')$('#foot').textContent='5 minutes left';
    show();
    if(!live){note.textContent=`That was ${name[k]}.`;return}
    const want=rounds[round][step][0];
    if(k!==want){miss++;note.textContent=`That was ${name[k]}. Try another.`;ph.classList.remove('miss');void ph.offsetWidth;ph.classList.add('miss');return}
    note.textContent='';
    if(++step<rounds[round].length){cue.textContent=rounds[round][step][1];return}
    live=false;clearInterval(timer);const s=(performance.now()-start)/1000;clock.textContent=s.toFixed(1)+' s';
    if(round){V.t2=s;V.m2=miss}else{V.t1=s;V.m1=miss}
    cue.textContent=round?(V.t2<V.t1?'Same look, less hunting.':'Quick either way. Now picture forty cues in a night.'):'That was the original. Now the redesign.';
    $('#boothP').textContent=round?'The redesign keeps the orange. It adds names to the icons and takes button contrast from 2.7:1 to 7.8:1. You’d also had practice by then, so call this a demo and not a study.':'White on orange measures 2.7:1, and none of the icons in that row had a name.';
    const m=Math.max(V.t1,V.t2);$('#times').hidden=false;
    $('#times').innerHTML=[['Original',V.t1],['Redesign',V.t2]].filter(r=>r[1]).map(r=>`<div class="t"><span>${r[0]}</span><i style="width:${r[1]/m*100}%"></i><b>${r[1].toFixed(1)} s</b></div>`).join('');
    go.hidden=false;go.textContent=round?'Run it again':'Take the next cue';round++;report();
  });
  $('#booth').addEventListener('pointermove',e=>{const s=e.currentTarget,b=s.getBoundingClientRect();s.style.setProperty('--mx',e.clientX-b.left+'px');s.style.setProperty('--my',e.clientY-b.top+'px')});
  let heads='';for(let i=0;i<34;i++){const x=i*48+(i%3)*9,y=78+(i*37%28),r=19+i%4*2;heads+=`<circle cx="${x}" cy="${y}" r="${r}"/><path d="M${x-40} 160c0-44 18-58 40-58s40 14 40 58z"/>`}
  $('#crowd').setAttribute('viewBox','20 0 1540 150');$('#crowd').innerHTML=heads;
}

/* ---------- still water: things to push around and hand over ---------- */
{
  const toys=[
    ['Bunny, a novel','Now reading Bunny by Mona Awad.','handed me a novel','<g transform="rotate(-8 60 60)"><path d="M28 14h62v92H28z" fill="#d98a9b"/><path d="M28 14h9v92h-9z" fill="#b9687b"/><path d="M90 18h4v90H34v-2h56z" fill="#f8f3ea"/><path d="M52 62c-7-20-4-34 1-34s6 16 6 28c2-13 5-28 11-27s3 18-3 32c8 4 10 24-6 25s-20-17-9-24z" fill="#fff"/><circle cx="58" cy="72" r="2" fill="#1b232e"/><circle cx="67" cy="72" r="2" fill="#1b232e"/><text x="63" y="100" text-anchor="middle" font-size="13" font-weight="600" fill="#fff">Bunny</text></g>'],
    ['Apple kombucha','Drinking apple kombucha.','handed me a kombucha','<path d="M50 8h20v9H50z" fill="#1b232e"/><path d="M51 17h18v14c0 8 13 12 13 26v48a7 7 0 0 1-7 7H45a7 7 0 0 1-7-7V57c0-14 13-18 13-26z" fill="#c98a3c"/><path d="M38 60h44v32H38z" fill="#f8f3ea"/><path d="M60 69c-9-6-15 2-12 10s8 9 12 7c4 2 9 1 12-7s-3-16-12-10z" fill="#b8433a"/><path d="M60 69c0-4 2-6 5-7" stroke="#3f5a35" stroke-width="2.5" fill="none"/><path d="M45 56c1-8 9-12 11-20" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/>'],
    ['Salmon pasta','Can’t resist a good salmon pasta.','handed me salmon pasta','<ellipse cx="60" cy="68" rx="54" ry="36" fill="#f6f8fb"/><ellipse cx="60" cy="65" rx="39" ry="24" fill="#dfe6f0"/><g fill="none" stroke="#efc56b" stroke-width="5" stroke-linecap="round"><path d="M30 66c8-20 50-22 60-2s-46 22-50 6 34-18 38-4-24 12-22 3"/><path d="M36 76c14 12 40 10 50-2M38 56c12-10 32-10 44-2"/></g><path d="M44 56l22-8 8 9-20 11z" fill="#ef8f72"/><path d="M50 58l8 6M57 54l8 6" stroke="#fbd0c0" stroke-width="2"/><circle cx="78" cy="72" r="3" fill="#5c8a52"/><circle cx="44" cy="74" r="3" fill="#5c8a52"/><circle cx="66" cy="78" r="2.5" fill="#5c8a52"/>'],
    ['A mixtape','I make oddly specific playlists, one for every mood.','handed me a mixtape','<g transform="rotate(7 60 60)"><rect x="8" y="26" width="104" height="68" rx="8" fill="#2c435f"/><path d="M18 35h84v38H18z" fill="#eadfdd"/><path d="M26 44h68" stroke="#3d5a80" stroke-width="2"/><rect x="32" y="50" width="56" height="18" rx="9" fill="#1b232e"/><circle cx="43" cy="59" r="6" fill="#f6f8fb"/><circle cx="77" cy="59" r="6" fill="#f6f8fb"/><path d="M30 94l5-14h50l5 14z" fill="#1f3047"/></g>'],
    ['A television','Watching Dawson’s Creek.','handed me a television','<path d="M44 8l16 20L78 6" stroke="#1b232e" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="10" y="26" width="100" height="76" rx="12" fill="#8b5e45"/><rect x="18" y="34" width="66" height="60" rx="8" fill="#f3b48a"/><circle cx="52" cy="58" r="10" fill="#fff0d6"/><path d="M18 66h66v20a8 8 0 0 1-8 8H26a8 8 0 0 1-8-8z" fill="#4f7a86"/><path d="M44 94l5-26h8l5 26z" fill="#6d4732"/><circle cx="97" cy="46" r="6" fill="#eadfdd"/><circle cx="97" cy="64" r="6" fill="#eadfdd"/><path d="M91 80h12M91 86h12" stroke="#5f3e2c" stroke-width="2"/><path d="M26 102l-4 10M94 102l4 10" stroke="#1b232e" stroke-width="4"/>'],
    ['A trinket','Collecting trinkets.','handed me a trinket','<path d="M60 104C30 92 12 62 20 42c8-12 18-4 20-4 0-14 14-20 20-10 6-10 20-4 20 10 2 0 12-8 20 4 8 20-10 50-40 62z" fill="#f0d3c8"/><path d="M60 100V34M60 100L40 42M60 100L80 42M60 100L24 48M60 100L96 48" stroke="#d39d8e" stroke-width="2.5" fill="none"/><path d="M48 100h24l-4 10H52z" fill="#e3b8aa"/>'],
    ['A bank’s phone','I worked the fraud lines at a bank, another place where systems meet real people.','handed me the fraud line','<path d="M26 58h68l12 44a6 6 0 0 1-6 8H20a6 6 0 0 1-6-8z" fill="#a5533a"/><path d="M10 50c0-34 100-34 100 0v8H82V46H38v12H10z" fill="#c0694d"/><circle cx="60" cy="82" r="19" fill="#f6efe9"/><circle cx="60" cy="82" r="7" fill="#a5533a"/><g fill="#1b232e"><circle cx="60" cy="69" r="2.5"/><circle cx="69" cy="73" r="2.5"/><circle cx="73" cy="82" r="2.5"/><circle cx="51" cy="73" r="2.5"/><circle cx="47" cy="82" r="2.5"/><circle cx="51" cy="91" r="2.5"/><circle cx="60" cy="95" r="2.5"/></g>']
  ];
  const pool=$('#pool'),jen=$('#jen'),say=$('#say');let W=0,H=0,hold=null,P={x:-999,y:-999,vx:0,vy:0};
  const it=toys.map((d,i)=>{const b=document.createElement('button');b.type='button';b.className='toy';b.setAttribute('aria-label','Hand over: '+d[0]);b.innerHTML=`<svg viewBox="0 0 120 120" aria-hidden="true">${d[3]}</svg>`;pool.append(b);return{b,d,i,x:0,y:0,vx:0,vy:0,a:0,ph:i*1.7}});
  const homes=[[.11,.24],[.27,.6],[.1,.84],[.89,.22],[.74,.58],[.9,.82],[.31,.13]],small=[[.17,.12],[.82,.13],[.14,.86],[.5,.94],[.85,.86],[.1,.34],[.9,.36]];
  const ro=new ResizeObserver(()=>{W=pool.clientWidth;H=pool.clientHeight;it.forEach((o,i)=>{const h=(W<760?small:homes)[i];o.hx=h[0]*W;o.hy=h[1]*H;if(!o.set){o.x=o.hx;o.y=o.hy;o.set=1}})});ro.observe(pool);
  let back;
  function give(o){
    say.textContent=o.d[1];jen.classList.add('happy');if(!V.toys.includes(o.d[2]))V.toys.push(o.d[2]);
    clearTimeout(back);back=setTimeout(()=>jen.classList.remove('happy'),4500);report();
    const a=Math.atan2(o.hy-H*.52,o.hx-W/2);o.vx=Math.cos(a)*11;o.vy=Math.sin(a)*11;
  }
  const pos=e=>{const b=pool.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
  addEventListener('pointermove',e=>{const [x,y]=pos(e);P.vx=x-P.x;P.vy=y-P.y;P.x=x;P.y=y;if(hold)hold.far+=Math.abs(P.vx)+Math.abs(P.vy)},{passive:true});
  const over=o=>Math.hypot(o.x-W/2,o.y-H*.5)<jen.clientWidth*.62;
  it.forEach(o=>{
    o.b.addEventListener('pointerdown',e=>{const [x,y]=pos(e);hold={o,dx:o.x-x,dy:o.y-y,far:0};P.x=x;P.y=y;o.b.setPointerCapture(e.pointerId)});
    const drop=()=>{if(!hold||hold.o!==o)return;const f=hold.far;hold=null;o.skip=f>8;if(f>8){if(over(o))give(o);else{o.vx=clamp(P.vx,-24,24);o.vy=clamp(P.vy,-24,24)}}};
    o.b.addEventListener('pointerup',drop);o.b.addEventListener('pointercancel',drop);
    o.b.addEventListener('click',()=>{if(o.skip){o.skip=false;return}give(o)});
  });
  whileSeen(pool,(dt,t)=>{
    const s=it[0].b.offsetWidth,R=s*.46,J=jen.clientWidth*.56;
    for(const o of it){
      if(hold&&hold.o===o){o.x+=(P.x+hold.dx-o.x)*.5;o.y+=(P.y+hold.dy-o.y)*.5;o.a+=(clamp(P.vx*.02,-.4,.4)-o.a)*.1}
      else{
        o.vx+=(o.hx-o.x)*.0007;o.vy+=(o.hy-o.y)*.0007+(calm?0:Math.sin(t/950+o.ph)*.022);
        const d=Math.hypot(o.x-P.x,o.y-P.y);if(!hold&&d<110&&d>R*.9){o.vx+=clamp(P.vx,-12,12)*.03;o.vy+=clamp(P.vy,-12,12)*.03}
        const jx=o.x-W/2,jy=o.y-H*.5,jd=Math.hypot(jx,jy)||1;if(jd<J+R){o.vx+=jx/jd*.35;o.vy+=jy/jd*.35}
        for(const q of it)if(q!==o){const x=o.x-q.x,y=o.y-q.y,l=Math.hypot(x,y)||1;if(l<2*R){o.vx+=x/l*(2*R-l)*.03;o.vy+=y/l*(2*R-l)*.03}}
        o.vx*=.975;o.vy*=.975;o.x=clamp(o.x+o.vx,s*.54,W-s*.54);o.y=clamp(o.y+o.vy,R,H-R);o.a+=((calm?0:Math.sin(t/1300+o.ph)*.1)+o.vx*.05-o.a)*.06;
      }
      o.b.style.transform=`translate(${(o.x-s/2).toFixed(1)}px,${(o.y-s/2).toFixed(1)}px) rotate(${o.a.toFixed(3)}rad)`;
    }
    P.vx*=.8;P.vy*=.8;
  });
}

/* ---------- base: observe, then invite ---------- */
const tint=['#8ba9d0','#c89f94','#6e9ba6','#3d5a80','#d3b5ac'];
const stone=i=>`<svg viewBox="0 0 100 62"><path d="${['M6 40C4 18 28 4 54 5s42 18 40 36-24 18-48 18S8 58 6 40z','M5 36C8 12 34 6 58 8s38 14 36 32-20 18-46 18S2 56 5 36z','M8 44C2 22 24 8 46 5s46 10 48 32-22 22-44 22S12 60 8 44z'][i%3]}" fill="${tint[i%5]}"/><path d="M24 24c10-9 26-11 40-9" stroke="#fff" stroke-opacity=".5" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
function seenList(){
  const o=[],s=n=>n===1?'':'s';
  if(V.stir>400||V.drops)o.push(V.drops?`You let ${V.drops} drop${s(V.drops)} fall into the water before reading on.`:'You stirred the water before reading on.');
  if(V.lifted)o.push(`You lifted ${V.lifted} referral${s(V.lifted)} by hand${V.owner?', then gave them all an owner.':' and didn’t hand them over.'}`);
  else if(V.owner)o.push('You went straight to giving every referral an owner.');
  if(V.t1)o.push(`The original remote took you ${V.t1.toFixed(1)} seconds and ${V.m1} wrong tap${s(V.m1)}.${V.t2?` The redesign took ${V.t2.toFixed(1)}, with ${V.m2||'none'}.`:''}`);
  if(V.toys.length)o.push(`You ${V.toys[0]}${V.toys.length>1?` first, then ${V.toys.length-1} more thing${s(V.toys.length-1)}`:''}.`);
  return o;
}
function report(){
  const o=seenList();
  $('#lead').textContent=!o.length?'You came straight down without touching much. That’s behavior too: you probably know what you’re looking for.':V.lifted&&V.owner?'You tried it by hand before you changed the system. That’s how I work as well.':V.t1?'You’ll run something to understand it. We’d get along.':'You poke at things to see how they work. We’d get along.';
  $('#obs').innerHTML=o.map((x,i)=>`<li>${stone(i)}<span>${x}</span></li>`).join('');
  $('#stones').innerHTML=(o.length?o:[0]).map((_,i)=>stone(i)).join('').replace(/<svg/g,()=>`<svg style="animation-delay:${(Math.random()*.5).toFixed(2)}s"`);
}
new IntersectionObserver(([e])=>{if(e.isIntersecting)report()},{threshold:.05}).observe($('#base'));
new IntersectionObserver(([e])=>$('#stones').classList.toggle('in',e.isIntersecting),{threshold:.3}).observe($('.floor'));
report();

const why=['Product design role','UX research role','Internship or new grad','Coffee chat','Just saying hi'];let reason=why[0];
$('#pick').innerHTML=why.map((x,i)=>`<button type="button" aria-pressed="${!i}">${x}</button>`).join('');
$('#pick').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;reason=b.textContent;$$('#pick button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
$('#note').addEventListener('submit',e=>{
  e.preventDefault();const n=$('#cname').value.trim(),m=$('#cmsg').value.trim(),st=$('#cstat');
  const text=`Hi Jenny, I’m reaching out about: ${reason.toLowerCase()}.${m?'\n\n'+m:''}${n?'\n\n'+n:''}`;
  const fail=()=>{st.textContent='Your browser blocked copying. Here’s your note to select: '+text};
  navigator.clipboard?navigator.clipboard.writeText(text).then(()=>{st.textContent='Note copied. Paste it into a LinkedIn message.'},fail):fail();
});

/* jar in the nav fills as you go down */
const links=$$('.nav nav a');
const depth=()=>{const p=clamp(scrollY/(document.documentElement.scrollHeight-innerHeight),0,1);$('#fill').setAttribute('y',28-26*p);
  let on=null;links.forEach(a=>{if($(a.hash).getBoundingClientRect().top<innerHeight*.45)on=a});links.forEach(a=>a.classList.toggle('on',a===on))};
addEventListener('scroll',depth,{passive:true});depth();
}
