"use strict";
// GitHub Pages is a static host. This replaces the Flask HTTP API with
// local logic using the explicitly approved public dataset and device clock.
(() => {
  const target = Date.parse("2027-01-01T00:00:00+05:30");
  const normalize = value => value.normalize("NFKC").toLowerCase().trim().replace(/\s+/gu," ");
  const rows = window.PublicShayari.map(row=>({...row,key:normalize(row.name)}));
  const common = rows.find(row=>row.key==="comman");
  const clock = () => {
    const server_ms=Date.now(), celebrating=server_ms>=target;
    return {server_ms,target_ms:target,celebrating,greeting_type:celebrating?"new_year":"advance"};
  };
  const response = (body,status=200)=>({ok:status>=200&&status<300,status,json:async()=>body});
  document.querySelector("#clock-data").textContent=JSON.stringify(clock());
  window.NewYearAPI = async (url,options={})=>{
    if(url==="/api/time")return response(clock());
    if(url!=="/api/shayari")return response({success:false,error:"Not found"},404);
    const body=JSON.parse(options.body||"{}");
    if(typeof body.name!=="string")return response({success:false,error:"Please enter your name."},400);
    const name=body.name.trim().replace(/\s+/gu," "),key=normalize(name);
    if(!key||name.length>100)return response({success:false,error:"Enter a name between 1 and 100 characters."},400);
    let row=rows.find(v=>v.key===key&&v.key!=="comman"),match="exact";
    if(!row&&!key.includes(" ")&&key!=="comman"){
      const matches=rows.filter(v=>v.key!=="comman"&&v.key.split(" ")[0]===key);
      if(matches.length>1)return response({success:false,code:"ambiguous",error:"More than one person has that first name. Please enter your full name."},409);
      if(matches.length===1){row=matches[0];match="first_name";}
    }
    if(!row){row=common;match="common";}
    const status=clock();
    return response({success:true,name,matched:match!=="common",match_type:match,
      shayari:status.celebrating?row.new_year:row.advance,year:2027,sender:"Prince Gupta",...status});
  };
})();
