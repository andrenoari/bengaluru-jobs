const $=s=>document.querySelector(s);
const MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sept","Oct","Nov","Dec"];
let JOBS=[],filtered=[],shown=0;
const PAGE=80;
let state={q:"",dom:"",exp:"",ty:"",sort:"new"};

function parseHash(){
  try{
    const h=new URLSearchParams(location.hash.slice(1));
    if(h.has("q"))state.q=h.get("q");
    if(h.has("d"))state.dom=h.get("d");
    if(h.has("e"))state.exp=h.get("e");
    if(h.has("t"))state.ty=h.get("t");
    if(h.get("s")==="a")state.sort="a";
  }catch(e){}
}
function pushHash(){
  const h=new URLSearchParams();
  if(state.q)h.set("q",state.q);
  if(state.dom)h.set("d",state.dom);
  if(state.exp)h.set("e",state.exp);
  if(state.ty)h.set("t",state.ty);
  if(state.sort==="a")h.set("s","a");
  const s=h.toString();
  history.replaceState(null,"",s?("&#"+s):location.pathname+location.search);
}
function fmtDate(iso){
  if(!iso)return"";
  const d=new Date(iso+"T00:00:00");
  return d.getDate()+" "+MONTHS[d.getMonth()];
}
function esc(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function matchQ(j){
  const q=state.q.trim().toLowerCase();
  if(!q)return true;
  const hay=(j.c+" "+j.r).toLowerCase();
  return q.split(/\s+/).every(t=>hay.includes(t));
}
function baseFiltered(){return JOBS.filter(j=>(!state.exp||j.e===state.exp)&&(!state.ty||j.ty===state.ty)&&matchQ(j));}
function apply(){
  filtered=baseFiltered().filter(j=>!state.dom||j.d===state.dom);
  if(state.sort==="new")filtered.sort((a,b)=>(b.t||"").localeCompare(a.t||""));
  else filtered.sort((a,b)=>a.c.localeCompare(b.c)||(a.r||"").localeCompare(b.r||""));
  const fresh=new Set();
  if(state.sort==="new"&&!state.q&&!state.dom&&!state.exp&&!state.ty){
    for(const j of filtered){ if(j.t){const d=new Date(j.t+"T00:00:00"); if((Date.now()-d)/864e5<=7)fresh.add(j.u);} else break; }
  }
  shown=0;
  $("#list").innerHTML="";
  renderMore(fresh);
  $("#count").textContent=filtered.length.toLocaleString()+" roles";
  $("#empty").hidden=filtered.length>0;
}
function metaBits(j,fresh){
  const bits=[];
  const push=(v,cls)=>{if(v==null)return;const t=String(v).trim().toLowerCase();if(!t||bits.some(b=>b.t===t))return;bits.push({t,html:'<span class="tag'+(cls?" "+cls:"")+'">'+esc(String(v).trim())+'</span>'});};
  push(j.c);push(j.loc);push(j.ty);push(j.e);
  if(j.sal&&/\d/.test(j.sal))push(j.sal);
  if(j.t)push(fmtDate(j.t),fresh.has(j.u)?"dated":"");
  return bits.map(b=>b.html).join("");
}
function renderMore(fresh){
  const frag=document.createDocumentFragment();
  const slice=filtered.slice(shown,shown+PAGE);
  for(const j of slice){
    const a=document.createElement("article");
    a.className="row";a.tabIndex=0;
    const det=[];
    if(j.desc)det.push('<p class="jd">'+esc(j.desc)+'</p>');
    if(j.sk&&j.sk.length)det.push('<p class="dline">skills: '+j.sk.map(esc).join(" \u00b7 ")+'</p>');
    if(j.edu)det.push('<p class="dline">education: '+esc(j.edu)+'</p>');
    if(j.u)det.push('<a class="golink" href="'+esc(j.u)+'" target="_blank" rel="noopener">apply on iris \u2197</a>');
    a.innerHTML='<span class="role">'+esc(j.r||"")+'</span><span class="go">+</span><span class="subrow">'+metaBits(j,fresh)+'</span><div class="det"><div>'+(det.join("")||'<p class="jd">no extra details listed for this one.</p>')+'</div></div>';
    const toggle=()=>a.classList.toggle("open");
    a.addEventListener("click",e=>{if(e.target.closest("a"))return;toggle();});
    a.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target===a){e.preventDefault();toggle();}});
    frag.appendChild(a);
  }
  $("#list").appendChild(frag);
  shown+=slice.length;
}
function topEntries(obj){return Object.entries(obj).sort((a,b)=>b[1]-a[1]);}
function buildExpChips(entries){
  const el=$("#expChips");el.innerHTML="";
  const mk=(label,value,count)=>{
    const b=document.createElement("button");
    b.type="button";b.className="chip"+(state.exp===value?" on":"");
    if(value&&count===0)b.disabled=true;
    b.innerHTML=label+(count!=null?" <small>"+count.toLocaleString()+"</small>":"");
    b.onclick=()=>{state.exp=state.exp===value?"":value;sync();};
    el.appendChild(b);
  };
  mk("All experience","",null);
  for(const [v,n] of entries)mk(esc(v),v,n);
}
function buildDomMenu(entries,total){
  const panel=$("#domPanel");panel.innerHTML="";
  let i=0;
  const mk=(label,value,count)=>{
    const b=document.createElement("button");
    b.type="button";b.setAttribute("role","option");
    b.className="dditem"+(state.dom===value?" on":"");
    b.style.setProperty("--i",i++);
    if(value&&count===0)b.disabled=true;
    b.innerHTML='<span>'+label+'</span>'+(count!=null?'<small>'+count.toLocaleString()+'</small>':'');
    b.onclick=()=>{state.dom=state.dom===value?"":value;sync();closeDom();};
    panel.appendChild(b);
  };
  mk("All domains","",total);
  for(const [v,n] of entries)mk(esc(v),v,n);
}
function buildTyMenu(entries,total){
  const panel=$("#tyPanel");panel.innerHTML="";
  let i=0;
  const mk=(label,value,count)=>{
    const b=document.createElement("button");
    b.type="button";b.setAttribute("role","option");
    b.className="dditem"+(state.ty===value?" on":"");
    b.style.setProperty("--i",i++);
    if(value&&count===0)b.disabled=true;
    b.innerHTML='<span>'+label+'</span>'+(count!=null?'<small>'+count.toLocaleString()+'</small>':'');
    b.onclick=()=>{state.ty=state.ty===value?"":value;sync();closeTy();};
    panel.appendChild(b);
  };
  mk("All types","",total);
  for(const [v,n] of entries)mk(esc(v),v,n);
}
function updateTyBtn(){
  $("#tyBtn").innerHTML=state.ty?esc(state.ty):'All types';
  $("#tyBtn").classList.toggle("on",!!state.ty);
}
const tyWrap=$("#tyDD");
function openTy(){tyWrap.classList.add("open");$("#tyBtn").setAttribute("aria-expanded","true");}
function closeTy(){tyWrap.classList.remove("open");$("#tyBtn").setAttribute("aria-expanded","false");}
function updateDomBtn(){
  $("#domBtn").innerHTML=state.dom?esc(state.dom):'All domains';
  $("#domBtn").classList.toggle("on",!!state.dom);
}
const ddWrap=$("#domDD");
function openDom(){ddWrap.classList.add("open");$("#domBtn").setAttribute("aria-expanded","true");}
function closeDom(){ddWrap.classList.remove("open");$("#domBtn").setAttribute("aria-expanded","false");}
function sync(){
  pushHash();
  const base=baseFiltered();
  const doms={};for(const j of base)doms[j.d]=(doms[j.d]||0)+1;
  const expBase=JOBS.filter(j=>(!state.dom||j.d===state.dom)&&matchQ(j));
  const exps={};for(const j of expBase)exps[j.e]=(exps[j.e]||0)+1;
  buildExpChips(topEntries(exps));
  buildDomMenu(topEntries(doms),base.length);
  updateDomBtn();
  const tyBase=JOBS.filter(j=>(!state.dom||j.d===state.dom)&&(!state.exp||j.e===state.exp)&&matchQ(j));
  const tys={};for(const j of tyBase)if(j.ty)tys[j.ty]=(tys[j.ty]||0)+1;
  buildTyMenu(topEntries(tys),base.length);
  updateTyBtn();
  $("#sort").textContent=state.sort==="new"?"Newest":"A–Z";
  apply();
}
$("#q").addEventListener("input",e=>{state.q=e.target.value;sync();});
$("#sort").addEventListener("click",()=>{state.sort=state.sort==="new"?"a":"new";sync();});
$("#domBtn").addEventListener("click",e=>{e.stopPropagation();ddWrap.classList.contains("open")?closeDom():openDom();});
document.addEventListener("click",e=>{if(ddWrap.classList.contains("open")&&!ddWrap.contains(e.target))closeDom();});
$("#tyBtn").addEventListener("click",e=>{e.stopPropagation();tyWrap.classList.contains("open")?closeTy():openTy();});
document.addEventListener("click",e=>{if(tyWrap.classList.contains("open")&&!tyWrap.contains(e.target))closeTy();});
document.addEventListener("keydown",e=>{
  if(e.key==="/"&&document.activeElement!==$("#q")){e.preventDefault();$("#q").focus();}
  if(e.key==="Escape"){
    closeDom();closeTy();
    if(document.activeElement===$("#q")){state.q="";$("#q").value="";sync();$("#q").blur();}
  }
});
new IntersectionObserver(es=>{
  if(es[0].isIntersecting&&shown<filtered.length)renderMore(new Set());
},{rootMargin:"600px"}).observe($("#sentinel"));
parseHash();
fetch("data.json").then(r=>r.json()).then(d=>{
  JOBS=d;
  for(const j of JOBS){if(!j.d)j.d="Other roles";if(!j.e)j.e="Not specified";}
  if(state.q)$("#q").value=state.q;
  sync();
});
