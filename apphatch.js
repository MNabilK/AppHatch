const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fine = matchMedia('(pointer:fine)').matches;

/* ---------- HERO CANVAS: connected systems ---------- */
(function(){
  const cv=document.getElementById('heroCanvas');
  if(!cv) return;
  const ctx=cv.getContext('2d');
  let W,H,DPR,nodes=[],t=0,mouse={x:.5,y:.5},mt={x:.5,y:.5},raf,assemble=0;
  const TEAL=[20,157,149], RED=[230,59,46], LIGHT=[200,220,225];
  function size(){
    DPR=Math.min(devicePixelRatio||1,2);
    W=cv.clientWidth;H=cv.clientHeight;
    cv.width=W*DPR;cv.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0);
  }
  function build(){
    const count = W<700?26:46;
    nodes=[];
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2, r=Math.random();
      // home position: a loose orbital mesh skewed to the right
      const hx=0.5+Math.cos(a)*r*0.42+0.06, hy=0.5+Math.sin(a)*r*0.42;
      nodes.push({
        hx,hy,
        // start scattered (the "fragments")
        sx:Math.random(), sy:Math.random(),
        x:0,y:0, z:Math.random(),
        ph:Math.random()*Math.PI*2,
        col: i%7===0?RED : (i%3===0?LIGHT:TEAL),
        rad: 1.4+Math.random()*2.2
      });
    }
  }
  function lerp(a,b,m){return a+(b-a)*m}
  function draw(){
    t+=0.005;
    assemble=Math.min(1,assemble+0.012);
    mt.x=lerp(mt.x,mouse.x,0.06); mt.y=lerp(mt.y,mouse.y,0.06);
    ctx.clearRect(0,0,W,H);
    const ease=assemble<1?(1-Math.pow(1-assemble,3)):1;
    const px=(mt.x-0.5), py=(mt.y-0.5);
    // compute positions
    for(const n of nodes){
      const breathe=Math.sin(t+n.ph)*0.012;
      const depth=0.5+n.z*0.9; // parallax weight
      const hx=n.hx+breathe*Math.cos(n.ph)+px*0.05*depth;
      const hy=n.hy+breathe*Math.sin(n.ph)+py*0.05*depth;
      n.x=lerp(n.sx,hx,ease)*W;
      n.y=lerp(n.sy,hy,ease)*H;
      n.r=n.rad*(0.7+n.z*0.8);
    }
    // links
    const maxd=W<700?120:160;
    for(let i=0;i<nodes.length;i++){
      for(let j=i+1;j<nodes.length;j++){
        const a=nodes[i],b=nodes[j];
        const dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy);
        if(d<maxd){
          const o=(1-d/maxd)*0.5*ease;
          ctx.strokeStyle=`rgba(${TEAL[0]},${TEAL[1]},${TEAL[2]},${o})`;
          ctx.lineWidth=0.6;
          ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
        }
      }
    }
    // nodes
    for(const n of nodes){
      const glow=0.5+Math.sin(t*2+n.ph)*0.25;
      ctx.fillStyle=`rgba(${n.col[0]},${n.col[1]},${n.col[2]},${(0.55+0.4*n.z)*ease})`;
      ctx.beginPath();ctx.arc(n.x,n.y,n.r,0,Math.PI*2);ctx.fill();
      if(n.col===RED){
        ctx.fillStyle=`rgba(${RED[0]},${RED[1]},${RED[2]},${0.12*glow*ease})`;
        ctx.beginPath();ctx.arc(n.x,n.y,n.r*4,0,Math.PI*2);ctx.fill();
      }
    }
    raf=requestAnimationFrame(draw);
  }
  function start(){ size();build();
    if(reduce){ assemble=1; // settle instantly, single frame
      // draw one static frame
      let f=0; const once=()=>{draw(); if(f++<2) requestAnimationFrame(once); else cancelAnimationFrame(raf)};
      cancelAnimationFrame(raf); assemble=1; draw(); cancelAnimationFrame(raf); draw();
      return;
    }
    cancelAnimationFrame(raf); draw();
  }
  addEventListener('resize',()=>{size();build()});
  if(fine && !reduce){
    addEventListener('mousemove',e=>{mouse.x=e.clientX/innerWidth;mouse.y=e.clientY/innerHeight});
  }
  // lazy init
  if('requestIdleCallback' in window) requestIdleCallback(start); else setTimeout(start,60);
})();

/* ---------- NAV colour flip based on section under header ---------- */
(function(){
  const hdr=document.getElementById('hdr');
  // sections that are dark (nav should be light text); everything else is light (nav dark text)
  const darkSections=[...document.querySelectorAll('.hero, .anchor')];
  function update(){
    const probe=64; // header band height to test against
    let dark=false;
    for(const s of darkSections){
      const r=s.getBoundingClientRect();
      if(r.top<=probe && r.bottom>=probe){dark=true;break;}
    }
    hdr.classList.toggle('on-dark',dark);
    hdr.classList.toggle('on-light',!dark);
  }
  update();
  addEventListener('scroll',update,{passive:true});
  addEventListener('resize',update);
})();

/* ---------- scroll progress ---------- */
const prog=document.getElementById('scrollProg');
addEventListener('scroll',()=>{
  const h=document.documentElement;
  const sc=h.scrollTop/(h.scrollHeight-h.clientHeight);
  prog.style.width=(sc*100)+'%';
},{passive:true});

/* ---------- reveal ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

/* ---------- counters ---------- */
const cio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){
  const el=e.target,target=+el.dataset.count,suf=el.dataset.suffix||'';
  let n=0;const step=Math.max(1,Math.ceil(target/45));
  const tick=()=>{n+=step;if(n>=target){el.textContent=target+suf}else{el.textContent=n+suf;requestAnimationFrame(tick)}};
  tick();cio.unobserve(el);
}}),{threshold:.5});
document.querySelectorAll('[data-count]').forEach(c=>cio.observe(c));

/* ---------- problem stage ---------- */
const pv=document.getElementById('pvStage');
if(pv){const pio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){setTimeout(()=>pv.classList.add('solved'),300);pio.unobserve(e.target)}}),{threshold:.4});pio.observe(pv);}

/* ---------- method line fill ---------- */
const mFill=document.getElementById('methodFill'),methodSec=document.querySelector('.method');
if(mFill&&methodSec){
  addEventListener('scroll',()=>{
    const r=methodSec.getBoundingClientRect();
    const vh=innerHeight;
    const p=Math.max(0,Math.min(1,(vh-r.top)/(vh*0.6+r.height*0.4)));
    mFill.style.width=(p*100)+'%';
  },{passive:true});
}

/* ---------- mobile menu ---------- */
const burger=document.getElementById('burger'),mm=document.getElementById('mobileMenu');
burger.addEventListener('click',()=>{const o=mm.classList.toggle('open');burger.classList.toggle('open',o);burger.setAttribute('aria-expanded',o)});
mm.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{mm.classList.remove('open');burger.classList.remove('open');burger.setAttribute('aria-expanded',false)}));


/* ---------- magnetic buttons ---------- */
if(fine && !reduce){
  document.querySelectorAll('.mag').forEach(el=>{
    el.addEventListener('mousemove',e=>{
      const r=el.getBoundingClientRect();
      const x=e.clientX-r.left-r.width/2, y=e.clientY-r.top-r.height/2;
      el.style.transform=`translate(${x*0.25}px,${y*0.35}px)`;
    });
    el.addEventListener('mouseleave',()=>{el.style.transform=''});
  });
}

/* ---------- card tilt + light follow ---------- */
if(fine && !reduce){
  document.querySelectorAll('.tilt').forEach(card=>{
    card.addEventListener('mousemove',e=>{
      const r=card.getBoundingClientRect();
      const px=(e.clientX-r.left)/r.width-.5, py=(e.clientY-r.top)/r.height-.5;
      card.style.transform=`perspective(900px) rotateY(${px*6}deg) rotateX(${-py*6}deg) translateY(-4px)`;
      const glow=card.querySelector('.p-glow');
      if(glow){glow.style.left=(e.clientX-r.left)+'px';glow.style.top=(e.clientY-r.top)+'px'}
    });
    card.addEventListener('mouseleave',()=>{card.style.transform=''});
  });
}
