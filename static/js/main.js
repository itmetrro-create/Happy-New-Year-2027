"use strict";
(() => {
  const $=id=>document.getElementById(id);
  let current=null, submitted="", requestNumber=0, pending=false, queuedRefresh=false;
  const form=$("wish-form"), input=$("name"), greeting=$("greeting"), status=$("status");
  const say=(message="")=>{status.textContent=message;};
  const clearCard=()=>{current=null;greeting.hidden=true;$("actions").hidden=true;};
  function show(data, animate){
    current=data;
    $("recipient").textContent="Dear "+data.name;
    $("greeting-type").textContent=data.greeting_type==="advance"?"Advance Happy New Year 2027":"Happy New Year 2027";
    $("shayari").textContent=data.shayari;
    greeting.hidden=false;$("actions").hidden=false;
    if(animate){
      greeting.classList.remove("reveal");
      void greeting.offsetWidth;
      greeting.classList.add("reveal");
      document.querySelector(".wish-panel").classList.add("opening");
      setTimeout(()=>document.querySelector(".wish-panel").classList.remove("opening"),750);
      window.Celebration.celebrate();
      if(matchMedia("(max-width:540px)").matches)greeting.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"nearest"});
    }
  }
  async function reveal(name, refresh=false){
    const id=++requestNumber;
    if(!refresh){submitted=name;clearCard();}
    pending=true;$("submit").disabled=true;say(refresh?"Updating your New Year wish…":"Unwrapping your wish…");
    try{
      const start=performance.now();
      const response=await (window.NewYearAPI || fetch)("/api/shayari",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name})});
      const data=await response.json();
      if(id!==requestNumber)return;
      if(!response.ok||!data.success){
        say(data.error||"Unable to load your greeting. Please try again.");
        if(!refresh){input.focus();submitted="";}
        return;
      }
      // Do not re-anchor to an advance response if we already estimate midnight has passed.
      if(data.celebrating||!window.NewYearClock.isCelebrating())window.NewYearClock.sync(data,(start+performance.now())/2);
      show(data,!refresh);say();
      if(window.NewYearClock.isCelebrating() && data.greeting_type==="advance")queuedRefresh=true;
    }catch(error){if(id===requestNumber){say("Unable to reach the server. Please try again.");}}
    finally{
      if(id===requestNumber){
        pending=false;$("submit").disabled=false;
        if(queuedRefresh){queuedRefresh=false;setTimeout(()=>{if(submitted&&!pending)reveal(submitted,true);},1000);}
      }
    }
  }
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const name=input.value.trim();
    if(!name){say("Please enter your name.");input.focus();return;}
    reveal(name);
  });
  window.NewYearClock.onChange(celebrating=>{
    if(celebrating)window.Celebration.celebrate();
    if(submitted){
      if(pending)queuedRefresh=true;
      else reveal(submitted,true);
    }
  });
  // Retry stale greetings after intermittent network errors.
  setInterval(()=>{if(current&&submitted&&!pending&&
    (current.greeting_type==="new_year")!==window.NewYearClock.isCelebrating())reveal(submitted,true);},5000);
  const fullText=()=>current?("Dear "+current.name+"\n\n"+current.shayari+"\n\nWith best wishes,\nPrince Gupta ❤️"):"";
  $("copy").addEventListener("click",async()=>{
    if(!current)return;
    try{
      if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(fullText());
      else {
        const area=document.createElement("textarea");area.value=fullText();document.body.append(area);area.select();
        const ok=document.execCommand("copy");area.remove();if(!ok)throw Error("copy failed");
      }
      say("Shayari copied!");
    }catch(_){say("Copy is unavailable. You can select and copy the greeting text.");}
  });
  $("share").addEventListener("click",()=>{
    if(current)window.open("https://wa.me/?text="+encodeURIComponent(fullText()),"_blank","noopener,noreferrer");
  });
  if(navigator.share){
    const nativeShare=document.createElement("button");
    nativeShare.type="button";nativeShare.textContent="↗ Share greeting";
    nativeShare.addEventListener("click",async()=>{try{if(current)await navigator.share({title:"Happy New Year 2027",text:fullText()});}catch(e){if(e.name!=="AbortError")say("Sharing unavailable. Try WhatsApp or copy.");}});
    $("actions").append(nativeShare);
  }
  $("another").addEventListener("click",()=>{
    requestNumber++;pending=false;queuedRefresh=false;submitted="";clearCard();input.value="";$("submit").disabled=false;say();input.focus();
  });
  // Canvas uses native text shaping and the same Hindi-font family as the greeting.
  function wrapped(ctx,text,maxWidth){
    const lines=[];
    const segmenter=typeof Intl.Segmenter==="function"?new Intl.Segmenter(undefined,{granularity:"grapheme"}):null;
    for(const paragraph of text.split(/\r?\n/)){
      if(!paragraph){lines.push("");continue;}
      let line="";
      for(const word of paragraph.split(/\s+/)){
        const joined=line?line+" "+word:word;
        if(ctx.measureText(joined).width<=maxWidth){line=joined;continue;}
        if(line){lines.push(line);line="";}
        if(ctx.measureText(word).width<=maxWidth){line=word;continue;}
        const chars=segmenter?[...segmenter.segment(word)].map(x=>x.segment):Array.from(word);
        for(const char of chars){
          if(line&&ctx.measureText(line+char).width>maxWidth){lines.push(line);line="";}
          line+=char;
        }
      }
      lines.push(line);
    }
    return lines;
  }
  $("download").addEventListener("click",async()=>{
    if(!current)return;
    const data=current;
    try{
      if(document.fonts?.ready)await document.fonts.ready;
      const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d"),w=1080;
      const hindi='500 39px "Noto Sans Devanagari","Nirmala UI","Mangal",sans-serif';
      ctx.font=hindi;const lines=wrapped(ctx,data.shayari,880);
      ctx.font='500 58px Georgia,serif';const names=wrapped(ctx,"Dear "+data.name,880);
      canvas.width=w;canvas.height=Math.max(1150,820+names.length*70+lines.length*66);
      const h=canvas.height,g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,"#29213e");g.addColorStop(.56,"#101629");g.addColorStop(1,"#20192d");
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      ctx.strokeStyle="#e5be79";ctx.lineWidth=3;ctx.strokeRect(36,36,w-72,h-72);ctx.strokeStyle="#8e724e";ctx.lineWidth=1;ctx.strokeRect(49,49,w-98,h-98);
      for(let i=0;i<100;i++){ctx.fillStyle=i%3===0?"#e9c78b88":"#ffffff29";const x=65+((i*113)%950),y=65+((i*197)%(h-130));if(x<115||x>965||y<185||y>h-150){ctx.beginPath();ctx.arc(x,y,i%7===0?3:1.5,0,Math.PI*2);ctx.fill();}}
      ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillStyle="#e9be79";ctx.font="32px Georgia";ctx.fillText("✧   ✦   ✧",w/2,105);
      ctx.font="142px Georgia";ctx.fillStyle="#f5d495";ctx.fillText("2027",w/2,215);
      ctx.font="bold 28px system-ui,sans-serif";ctx.fillText(data.greeting_type==="advance"?"ADVANCE HAPPY NEW YEAR":"HAPPY NEW YEAR",w/2,315);
      let y=410;ctx.font="500 58px Georgia,serif";ctx.fillStyle="#f9e3ba";for(const name of names){ctx.fillText(name,w/2,y);y+=70;}
      y+=28;ctx.font=hindi;ctx.fillStyle="#fff4e3";for(const line of lines){ctx.fillText(line,w/2,y);y+=66;}
      y+=35;ctx.strokeStyle="#b89965";ctx.beginPath();ctx.moveTo(260,y);ctx.lineTo(820,y);ctx.stroke();
      ctx.font="30px system-ui,sans-serif";ctx.fillStyle="#ccc2d7";ctx.fillText("With best wishes,",w/2,y+65);
      ctx.font="italic 48px Georgia";ctx.fillStyle="#f5d495";ctx.fillText("Prince Gupta ❤️",w/2,y+132);ctx.font="30px Georgia";ctx.fillText("✧   ✦   ✧",w/2,h-92);
      const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("PNG failed")),"image/png"));
      const url=URL.createObjectURL(blob),a=document.createElement("a");
      a.href=url;a.download="New-Year-2027-"+(data.name.replace(/[^\p{L}\p{N}\s_-]/gu,"").trim().replace(/\s+/g,"-")||"Wish")+".png";a.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);say("Greeting card downloaded.");
    }catch(_){say("Unable to download the image. You can still copy or share the Shayari.");}
  });
  // Optional music: play only after the visitor opts in. Use a licensed local audio file.
  const audio=new Audio();
  if($("music").dataset.hasMusic==="yes")audio.src="/static/audio/celebration.mp3";audio.loop=true;audio.volume=.45;
  audio.preload="none";
  let audioUrl=null, playing=false;
  function setMusic(on){playing=on;$("music").setAttribute("aria-pressed",String(on));$("music").querySelector("span").textContent=on?"Music on":"Music off";}
  $("music").addEventListener("click",async()=>{
    if(playing){audio.pause();setMusic(false);return;}
    if(!audio.getAttribute("src")){$("audio-file").click();return;}
    try{await audio.play();setMusic(true);}
    catch(_){say("Music could not play. Select another audio file.");audio.removeAttribute("src");}
  });
  $("audio-file").addEventListener("change",async()=>{
    const file=$("audio-file").files[0];if(!file)return;
    audio.pause();if(audioUrl)URL.revokeObjectURL(audioUrl);audioUrl=URL.createObjectURL(file);audio.src=audioUrl;
    try{await audio.play();setMusic(true);}catch(_){say("This audio file could not be played.");setMusic(false);}
  });
  audio.addEventListener("pause",()=>setMusic(false));
  if(window.NewYearClock.isCelebrating())window.Celebration.celebrate();
})();
