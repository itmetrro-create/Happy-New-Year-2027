"use strict";
window.Celebration = (() => {
  const canvas = document.getElementById("fireworks"), ctx = canvas.getContext("2d");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let width, height, stars=[], particles=[], confetti=[], rockets=[], previous=0, lastLaunch=0, until=0;
  const colors=["#ffd48e","#f4a3c8","#9fc9ff","#b9a5ff","#9ce7da","#ff8d8d"];
  function resize(){
    width=innerWidth;height=innerHeight;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=width*dpr;canvas.height=height*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    stars=Array.from({length:Math.min(110,Math.floor(width*height/8500)+25)},()=>({
      x:Math.random()*width,y:Math.random()*height,r:Math.random()*1.3+.3,phase:Math.random()*7
    }));
    particles=[];confetti=[];rockets=[];
  }
  function burst(x,y,color,count=65){
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2,s=1.1+Math.random()*4.8;
      particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,decay:.011+Math.random()*.012,color});
    }
  }
  function launch(){
    const x=width*(.12+Math.random()*.76),y=height*(.06+Math.random()*.32);
    rockets.push({x:x+(Math.random()-.5)*120,y:height*.9,tx:x,ty:y,color:colors[Math.floor(Math.random()*colors.length)]});
  }
  function celebrate(){
    if(motion.matches)return;
    until=performance.now()+6500;
    confetti=Array.from({length:100},()=>({x:Math.random()*width,y:-Math.random()*height*.6,vy:2+Math.random()*3,vx:(Math.random()-.5)*2,angle:Math.random()*6,color:colors[Math.floor(Math.random()*colors.length)]}));
    for(let i=0;i<5;i++)burst(width*(.12+i*.19),height*(.14+Math.random()*.24),colors[i],75);
  }
  function frame(t){
    const dt=Math.min(2,(t-previous)/16.67||1);previous=t;
    ctx.clearRect(0,0,width,height);
    stars.forEach(s=>{
      ctx.globalAlpha=.18+(Math.sin(t*.0012+s.phase)+1)*.22;
      ctx.fillStyle="#e4d6f7";ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();
    });
    ctx.globalAlpha=1;
    if(!motion.matches){
      const active=window.NewYearClock.isCelebrating()||t<until;
      if(t-lastLaunch>(active?760:3600)){
        launch();lastLaunch=t;
      }
      rockets=rockets.filter(r=>{
        const x=r.x,y=r.y;
        r.x+=(r.tx-r.x)*.07*dt;r.y-=8*dt;
        ctx.strokeStyle=r.color;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(r.x,r.y);ctx.stroke();
        if(r.y<=r.ty){burst(r.x,r.y,r.color);return false;}return true;
      });
      particles=particles.filter(p=>{
        const x=p.x,y=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.065*dt;p.vx*=Math.pow(.986,dt);p.life-=p.decay*dt;
        if(p.life<=0)return false;
        ctx.globalAlpha=p.life*.88;ctx.strokeStyle=p.color;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(p.x,p.y);ctx.stroke();return true;
      });
      ctx.globalAlpha=1;
      confetti=confetti.filter(c=>{c.x+=c.vx*dt;c.y+=c.vy*dt;c.angle+=.06*dt;ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.angle);ctx.fillStyle=c.color;ctx.fillRect(-2,-4,4,8);ctx.restore();return c.y<height+10;});
    } else { particles=[];confetti=[];rockets=[]; }
    requestAnimationFrame(frame);
  }
  resize();addEventListener("resize",resize);requestAnimationFrame(frame);
  return {celebrate};
})();
