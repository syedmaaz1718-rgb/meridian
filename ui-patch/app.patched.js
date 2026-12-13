(()=>{
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- scroll reveal (transform + opacity only) ---------- */
if(!reduce){
  document.documentElement.classList.add('js');
  const els=[...document.querySelectorAll('.sec-head, .card, .day, .step, .tier, .lrow, .side-card, .phead-row, .hero-stats > div, .cap')];
  els.forEach(el=>el.classList.add('reveal'));
  let raf=0;
  const check=()=>{
    raf=0; const h=innerHeight*0.94;
    for(const el of els){
      if(el.classList.contains('in')) continue;
      if(el.getBoundingClientRect().top<h) el.classList.add('in');
    }
  };
  let idle=0;
  const kick=()=>{ if(!raf) raf=requestAnimationFrame(check); clearTimeout(idle); idle=setTimeout(check,180); };
  check();
  addEventListener('scroll',kick,{passive:true});
  addEventListener('resize',kick,{passive:true});
}
/* ---------- mobile menu ---------- */
const mm=document.getElementById('mmenu'),burger=document.querySelector('.burger');
function openMenu(){ if(!mm)return; mm.classList.add('open'); mm.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; }
function closeMenu(){ if(!mm)return; mm.classList.remove('open'); mm.setAttribute('aria-hidden','true'); document.body.style.overflow=''; }
burger&&burger.addEventListener('click',openMenu);
mm&&mm.addEventListener('click',e=>{ if(e.target.closest('[data-close]')||e.target.tagName==='A') closeMenu(); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeMenu(); });
/* ---------- in-page navigation: filters, month arrows, view toggle ---------- */
const SWAP=['#events','.filters','.cal-top','.month','.side','.listcard','.phead-row','.sec-bar'];
let navToken=0;
async function swapTo(url,push=true){
  const token=++navToken;
  const y=window.scrollY;
  const targets=SWAP.map(s=>document.querySelector(s)).filter(Boolean);
  targets.forEach(t=>t.classList.add('is-swapping'));
  try{
    const res=await fetch(url,{headers:{'X-Partial':'1'}});
    const html=await res.text();
    if(token!==navToken) return;
    const doc=new DOMParser().parseFromString(html,'text/html');
    for(const sel of SWAP){
      const a=document.querySelector(sel), b=doc.querySelector(sel);
      if(a&&b) a.innerHTML=b.innerHTML;
    }
    document.title=doc.title;
    if(push) history.pushState({y},'',url);
    window.scrollTo({top:y,behavior:'instant'});
    revealNew();
  }catch(e){ location.href=url; }
  finally{ targets.forEach(t=>t.classList.remove('is-swapping')); }
}
function revealNew(){
  if(reduce) return;
  const io=new IntersectionObserver(es=>{for(const en of es){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);}}},{threshold:0.06});
  document.querySelectorAll('.reveal:not(.in)').forEach(el=>{const r=el.getBoundingClientRect();if(r.top<innerHeight)el.classList.add('in');else io.observe(el);});
}
/* Filters, month arrows and view toggles are ordinary links: every one of them
   navigates for real, so a click always produces a visible result. The old
   in-place swap depended on the server sending fragments and silently did
   nothing when it did not. */
window.addEventListener('popstate',e=>{ swapTo(location.pathname+location.search,false); });
/* ---------- prefetch event pages on intent ---------- */
const seen=new Set();
document.addEventListener('mouseover',e=>{
  const a=e.target.closest('a[href^="/event/"]');
  if(!a||seen.has(a.href))return; seen.add(a.href);
  const l=document.createElement('link'); l.rel='prefetch'; l.href=a.href; document.head.appendChild(l);
},{passive:true});
})();
/* city bar: dropdown is the primary picker, chips stay as they were */
(function(){
  var sel=document.getElementById('city'),go=document.getElementById('go');
  if(!sel||!go) return;
  var cur=sel.getAttribute('data-current')||new URLSearchParams(location.search).get('city')||'';
  var chips=document.getElementById('chips');
  function submit(){ if(sel.value) location.href='/?city='+encodeURIComponent(sel.value); }
  go.addEventListener('click',submit);
  sel.addEventListener('change',submit);
  fetch('/api/cities').then(function(r){return r.json();}).then(function(d){
    var list=(d.cities||[]).filter(function(c){return c.total>0;});
    var opts=list.slice().sort(function(a,b){return a.name.localeCompare(b.name);});
    sel.innerHTML='<option value="">Choose a city…</option>';
    opts.forEach(function(c){
      var o=document.createElement('option');
      o.value=c.slug; o.textContent=c.name+' — '+c.total;
      if(c.slug===cur) o.selected=true;
      sel.appendChild(o);
    });
    list.forEach(function(c){
      if(!chips) return;
      var b=document.createElement('button');
      b.type='button';
      b.className='citychip'+(c.slug===cur?' on':'')+(c.total?'':' zero');
      b.innerHTML=c.name+'<em>'+c.total+'</em>';
      b.onclick=function(){location.href='/?city='+encodeURIComponent(c.slug);};
      chips.appendChild(b);
    });
  }).catch(function(){});
})();
