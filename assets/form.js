'use strict';
// Parametric studies rendered locally, with no animation library or tracking.
(() => {
  const el = id => document.getElementById(id);
  const canvas = el('form'), ctx = canvas.getContext('2d');
  if (!ctx) return;
  const PI = Math.PI, tau = 2 * PI, {cos, sin, hypot} = Math;
  const normalize = v => v.map(x => x / (hypot(...v) || 1));
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const labels = ['Trefoil knot','Wave field','Lorenz attractor'];
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const art = [], palette = [];
  const color = (t,a,b) => a.map((v,i)=>Math.round(v+(b[i]-v)*t));
  for(let i=0;i<80;i++) {
    const t = i/79;
    const rgb = t<.47 ? color(t/.47,[164,187,250],[58,91,252]) : color((t-.47)/.53,[58,91,252],[8,25,136]);
    palette[i]='rgb('+rgb.join(',')+')';
  }
  function knot() {
    const points=[];
    const curve = t => [sin(t)+2*sin(2*t), cos(t)-2*cos(2*t), -1.05*sin(3*t)];
    for(let i=0;i<580;i++){
      const t=tau*i/580, c=curve(t), prev=curve(t-.001);
      const tangent=normalize(curve(t+.001).map((v,k)=>v-prev[k]));
      const a=normalize(cross(tangent,[0,0,1])), b=cross(tangent,a);
      const radius=.73+.105*cos(3*t+.9);
      for(let j=0;j<76;j++){
        const angle=tau*j/76+2*t+.3*sin(3*t);
        const u=radius*cos(angle),v=radius*sin(angle);
        points.push([c[0]+u*a[0]+v*b[0], c[1]+u*a[1]+v*b[1], c[2]+u*a[2]+v*b[2],j%6===0?1.19:1]);
      }
    }
    return points;
  }
  function field() {
    const points=[];
    for(let y=0;y<150;y++)for(let x=0;x<230;x++){
      const u=(x/229-.5)*6.5,v=(y/149-.5)*4.8;
      points.push([u,1.4*sin(u*1.14+v*.7)+.43*cos(u*1.7-v*1.4),v,y%7===0?1.28:1]);
    }
    return points;
  }
  function lorenz() {
    const points=[];
    let x=.2,y=1,z=2;
    for(let i=0;i<50000;i++){
      const h=.003;
      [x,y,z]=[x+h*10*(y-x),y+h*(x*(28-z)-y),z+h*(x*y-8*z/3)];
      if(i>1400) points.push([x/6,(z-25)/6,y/8,.9]);
    }
    return points;
  }
  const builders=[knot,field,lorenz], orientations=[[.33,-.36,-.36],[.52,.33,-.07],[.04,-.35,-.08]];
  let index=0, pitch=0, yaw=0, roll=0, phase=0, visible=true, last=0, paused=mq.matches, request=0, drag;
  let width,height,dpr,frame;
  const layers=Array.from({length:80},()=>[]);
  function paint(){
    const pts=art[index];
    if(!pts || !width || !height) return;
    const cp=cos(pitch+.15*sin(phase)),sp=sin(pitch+.15*sin(phase));
    const cy=cos(yaw+.35*sin(phase*.83)),sy=sin(yaw+.35*sin(phase*.83));
    const cr=cos(roll+.105*sin(phase*.54)),sr=sin(roll+.105*sin(phase*.54));
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for (const a of layers) a.length=0;
    for(let i=0,k=0;i<pts.length;i++,k+=3){
      const p=pts[i],X=p[0]*cy+p[2]*sy,z=p[2]*cy-p[0]*sy;
      const Y=p[1]*cp-z*sp,Z=p[1]*sp+z*cp;
      const f=13/(13-Z);
      const x=f*(X*cr-Y*sr),y=f*(Y*cr+X*sr);
      if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      const shade=Math.max(0,Math.min(79,Math.round(39+Z*(index===0?14:9)+x*2)));
      frame[k]=x;frame[k+1]=y;frame[k+2]=f*p[3];
      layers[shade].push(k);
    }
    ctx.clearRect(0,0,width,height);
    const sc=Math.min(width*.92/(x1-x0),height*.965/(y1-y0));
    const dx=(width-sc*(x0+x1))/2,dy=(height-sc*(y0+y1))/2;
    const r=Math.max(.55,Math.min(width/670,height/540))*(index===0?.77:.85);
    for(let i=0;i<80;i++){
      ctx.fillStyle=palette[i];
      ctx.globalAlpha=.62+i/215;
      const layer=layers[i];
      for(let j=0;j<layer.length;j++){
        const k=layer[j],w=r*frame[k+2]*2;
        ctx.fillRect(dx+sc*frame[k]-w/2,dy+sc*frame[k+1]-w/2,w,w);
      }
    }
    ctx.globalAlpha=1;
  }
  function resize(){
    const rect=canvas.getBoundingClientRect();
    width=rect.width;height=rect.height;
    dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);paint();
  }
  function tick(now) {
    if(now-last>45) {
      phase+=Math.min(now-last,90)*.00035;last=now;paint();
    }
    request=requestAnimationFrame(tick);
  }
  function animate() {
    cancelAnimationFrame(request);
    if(!paused&&visible&&!document.hidden&&!drag){last=performance.now();request=requestAnimationFrame(tick)}
    const action=paused?'Play rotation':'Pause rotation';
    el('motion').setAttribute('aria-label',action);el('motion').title=action;
    el('motion').classList.toggle('paused',paused);
  }
  function select(i){
    index=(i+3)%3;
    art[index] ||= builders[index]();
    frame=new Float32Array(art[index].length*3);
    [pitch,yaw,roll]=orientations[index]; phase=0;
    el('figno').textContent='Fig. 0'+(index+1);
    el('figtitle').textContent=labels[index];
    canvas.setAttribute('aria-label',labels[index]+'. Drag or use the arrow keys to rotate. Press Home to reset the view.');
    paint();animate();
  }
  el('next').onclick=()=>select(index+1);
  el('prev').onclick=()=>select(index-1);
  el('motion').onclick=()=>{paused=!paused;animate()};
  canvas.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    switch (e.key) {
      case 'ArrowRight':yaw+=.12;break;
      case 'ArrowLeft':yaw-=.12;break;
      case 'ArrowUp':pitch+=.12;break;
      case 'ArrowDown':pitch-=.12;break;
      case 'Home':[pitch,yaw,roll]=orientations[index];phase=0;break;
      default:return;
    }
    e.preventDefault();paint();
  });
  canvas.addEventListener('pointerdown',e=>{
    drag=[e.clientX,e.clientY,yaw,pitch];
    canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');animate();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return;
    yaw=drag[2]+(e.clientX-drag[0])*.009;pitch=drag[3]-(e.clientY-drag[1])*.009;
    paint();
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;canvas.classList.remove('dragging');animate()});
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;animate()}).observe(canvas);
  document.addEventListener('visibilitychange',animate);
  mq.addEventListener('change',e=>{paused=e.matches;animate()});
  select(0);resize();
})();
