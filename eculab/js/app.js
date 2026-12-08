{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- KONTAKT: upiši svoj broj (međunarodni format bez +, npr. 385911234567) i e-mail ---------- */
const CONTACT={phone:'385919445089',email:''};

/* ---------- data ---------- */
const DB=window.CARDB||{};
const WANTS=[['tcu','TCU · mjenjač'],['tva','TVA · odziv gasa'],['ss','Start / Stop'],['pb','Pops & Bangs'],['dpf','DPF · EGR · AdBlue'],['code','Car coding'],['kafas','KAFAS kamere'],['cp','CarPlay · Android Auto'],['prog','Programiranje']];
const NAME=Object.assign({s1:'Stage 1',s2:'Stage 2'},Object.fromEntries(WANTS));
const SV=[
 ['s1','Stage 1','Više snage i momenta, softverski.','M13 2L4 14h7l-1 8 9-12h-7z'],
 ['s2','Stage 2','Za auta s downpipeom, intercoolerom i usisom.','M7 7h10v10H7zM9 2v5M15 2v5M9 17v5M15 17v5M2 9h5M2 15h5M17 9h5M17 15h5'],
 ['tcu','TCU · mjenjač','Brže promjene, veći limit momenta.','M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2'],
 ['tva','TVA · odziv gasa','Brži odziv gasa.','M4 17a8 8 0 1116 0M12 17l4-6'],
 ['ss','Start / Stop','Trajno isključenje u softveru.','M12 3v9M6.5 7a8 8 0 1011 0'],
 ['pb','Pops & Bangs','Sportski zvuk ispuha.','M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 2-4 3-6 1 2 2 2 3 0z'],
 ['dpf','DPF · EGR · AdBlue','Dijagnostika i rješavanje grešaka.','M3 5h18l-7 8v6l-4-2v-4z','Deaktivacija sustava emisija dopuštena je samo za vozila izvan javnih cesta.'],
 ['code','Car coding','Skrivene funkcije: svjetla, komfor, prikazi.','M8 8l-4 4 4 4M16 8l4 4-4 4M13 6l-2 12'],
 ['kafas','KAFAS kamere','Kalibracija kamere nakon zamjene stakla.','M3 7h18v12H3zM12 9.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM8 7l1.5-2h5L16 7'],
 ['cp','CarPlay · Android Auto','Aktivacija gdje je podržano.','M7 2h10v20H7zM11 18h2'],
 ['prog','Programiranje i kalibracije','Moduli, retrofit, ažuriranja.','M14 6a4 4 0 005 5l-9 9a2.1 2.1 0 01-3-3l9-9a4 4 0 00-2-2z']];

/* stvarni podaci iz baze; red: [motor,gorivo,KS,Nm,godišta,S1 KS,S1 Nm,S2 KS,S2 Nm,ECU,procjena,kW] */
function gain(e,stage){return stage===1?(e[5]?{p:e[5],t:e[6]}:null):(e[7]?{p:e[7],t:e[8]}:null)}
function codeOf(b,e){return e[9]?'ECU: '+e[9]:''}
const KWe=e=>e[11]||Math.round(e[2]*.7355);

/* ---------- state ---------- */
const S={b:'',m:'',e:-1,stage:1,want:new Set()};
const sB=$('#sB'),sM=$('#sM'),sE=$('#sE');
const FUEL={d:'dizel',t:'benzin turbo',n:'benzin atmosferski',h:'hibrid',e:'električni',g:'plin'};
const COARSE=matchMedia('(pointer:coarse)').matches;
let EXE=['2.0 TDI','d',150,340,'2012–2020',190,430,null,null,'',0,110],EXN='Golf 7';
const plural=n=>n===1?'usluga':(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20))?'usluge':'usluga';
const store={get(){try{return JSON.parse(localStorage.getItem('eculab_last')||'null')}catch(x){return null}},set(v){try{localStorage.setItem('eculab_last',JSON.stringify(v))}catch(x){}}};
sB.innerHTML='<option value="">Odaberi marku</option>'+Object.keys(DB).map(b=>`<option>${esc(b)}</option>`).join('');
function fillModels(){sM.innerHTML='<option value="">Odaberi model</option>'+(S.b?Object.keys(DB[S.b]).map(m=>`<option>${esc(m)}</option>`).join(''):'');sM.disabled=!S.b;sM.value=S.m}
function fillEngines(){const L=S.b&&S.m?DB[S.b][S.m]:[];sE.innerHTML='<option value="">Odaberi motor</option>'+L.map((e,i)=>`<option value="${i}">${esc(e[0]?e[0]+' · ':'')}${e[2]} KS (${KWe(e)} kW)${e[4]?' · '+esc(e[4]):''}</option>`).join('');sE.disabled=!L.length;sE.value=S.e>=0?String(S.e):''}
function eng(){return S.b&&S.m&&S.e>=0?DB[S.b][S.m][S.e]:null}
function calc(){const e=eng();if(!e)return null;const g=gain(e,S.stage);return {e,st:g?('s'+S.stage):null,p0:e[2],t0:e[3],p1:g?g.p:e[2],t1:g?g.t:e[3]}}

/* search index */
const IDX=[];for(const b in DB)for(const m in DB[b])DB[b][m].forEach((e,i)=>IDX.push({b,m,i,e,bm:(b+' '+m).toLowerCase(),s:(b+' '+m+' '+e[0]+' '+e[2]+' '+KWe(e)+'kw '+FUEL[e[1]]+' '+e[9]+' '+e[4]).toLowerCase()}));
const q=$('#q'),hits=$('#hits');
q.addEventListener('input',()=>{
  const w=q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if(!w.length){hits.classList.remove('on');return}
  const r=[];for(let k=0;k<IDX.length;k++){const x=IDX[k];if(w.every(t=>x.s.includes(t))){x.sc=w.reduce((a,t)=>a+(x.bm.includes(t)?1:0),0)*10-r.length*0;r.push(x);if(r.length>400)break}}r.sort((a,b)=>b.sc-a.sc);r.length=Math.min(r.length,8);
  hits.innerHTML=r.length?r.map(x=>`<button type="button" role="option" data-h="${IDX.indexOf(x)}"><span>${esc(x.b)} ${esc(x.m)}${x.e[0]?' · '+esc(x.e[0]):''}</span><small>${KWe(x.e)} kW · ${x.e[2]} KS${x.e[4]?' · '+esc(x.e[4]):''}</small></button>`).join(''):'<button type="button" id="hitMiss"><span>Nemamo ga u bazi? Pošalji podatke, javimo se s procjenom →</span></button>';
  hits.classList.add('on');
});
q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){const f=hits.querySelector('button[data-h]');if(f){e.preventDefault();f.focus()}}if(e.key==='Escape')hits.classList.remove('on')});
hits.addEventListener('keydown',e=>{const b=e.target;if(e.key==='ArrowDown'&&b.nextElementSibling){e.preventDefault();b.nextElementSibling.focus()}if(e.key==='ArrowUp'){e.preventDefault();(b.previousElementSibling||q).focus()}});
function setCar(b,m,i,jump){S.b=b;S.m=m;S.e=i;sB.value=S.b;fillModels();fillEngines();update();if(jump&&innerWidth<760)$('#spec').scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})}
hits.addEventListener('click',e=>{if(e.target.closest('#hitMiss')){hits.classList.remove('on');missGo();return}const h=e.target.closest('[data-h]');if(!h)return;const x=IDX[+h.dataset.h];q.value='';hits.classList.remove('on');setCar(x.b,x.m,x.i,true)});
/* quick picks + continue last */
const QP=[['Volkswagen',/^Golf 7$/,/^2\.0 TDI$/,150,340,'Golf 7 2.0 TDI'],['Škoda',/^Octavia$/,/^2\.0 TDI$/,150,320,'Octavia 2.0 TDI'],['BMW',/^3 F30/,/^320d$/,190,0,'BMW 320d F30'],['Audi',/^A4$/,/^2\.0 TDI/,150,320,'Audi A4 2.0 TDI'],['Volkswagen',/^Passat B8$/,/^2\.0 TDI$/,150,340,'Passat B8 2.0 TDI'],['Volkswagen',/^Transporter T6$/,/^2\.0 TDI$/,150,340,'Transporter T6 2.0 TDI']];
const QF=[];QP.forEach(([b,mr,er,hp,nm,l])=>{const M=DB[b];if(!M)return;for(const m in M){if(!mr.test(m))continue;const i=M[m].findIndex(e=>er.test(e[0])&&e[2]===hp&&(!nm||e[3]===nm));if(i>=0){QF.push([b,m,i,l]);return}}});
/* primjer u grafu: stvarni red iz baze */
if(QF[0]){const x=QF[0];EXE=DB[x[0]][x[1]][x[2]];EXN=x[0]==='Volkswagen'?'VW '+x[1]:x[0]+' '+x[1]}
const lastRef=store.get();let last=null;
if(lastRef&&DB[lastRef.b]&&DB[lastRef.b][lastRef.m]){const i=DB[lastRef.b][lastRef.m].findIndex(e=>e[0]===lastRef.n&&e[2]===lastRef.k&&e[3]===lastRef.t&&e[4]===lastRef.y);if(i>=0)last={b:lastRef.b,m:lastRef.m,e:i}}
const lastOk=!!last;
$('#quick').innerHTML='<span class="ql">Najčešće:</span>'+(lastOk?`<button type="button" class="last" data-q="L">↺ Nastavi s ${esc(last.m+' '+(DB[last.b][last.m][last.e][0]||DB[last.b][last.m][last.e][2]+' KS'))}</button>`:'')+QF.map((x,k)=>`<button type="button" data-q="${k}">${esc(x[3])}</button>`).join('');
$('#quick').addEventListener('click',e=>{const t=e.target.closest('[data-q]');if(!t)return;if(t.dataset.q==='L')setCar(last.b,last.m,last.e,true);else{const x=QF[+t.dataset.q];setCar(x[0],x[1],x[2],true)}});
function missGo(){const d=$('#carD');d.open=true;if(q.value&&!$('#fMake').value)$('#fMake').value=q.value;setTimeout(()=>{(q.value?$('#fModel'):$('#fMake')).focus({preventScroll:true})},700);location.hash='';document.getElementById('kontakt').scrollIntoView({behavior:RM?'auto':'smooth'})}
$('#missL').addEventListener('click',e=>{e.preventDefault();missGo()});
document.addEventListener('click',e=>{if(!e.target.closest('.srch'))hits.classList.remove('on')});
sB.addEventListener('change',()=>{S.b=sB.value;S.m='';S.e=-1;fillModels();fillEngines();update();if(S.b)sM.focus()});
sM.addEventListener('change',()=>{S.m=sM.value;S.e=-1;fillEngines();update();if(S.m)sE.focus()});
sE.addEventListener('change',()=>{S.e=sE.value===''?-1:+sE.value;update()});
$('#stg').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b||b.disabled)return;S.stage=+b.dataset.s;update()});
$('#wants').innerHTML=WANTS.map(([k,n])=>`<button class="opt" type="button" data-w="${k}" aria-pressed="false">${esc(n)}</button>`).join('');
fillModels();fillEngines();
const bl=Object.keys(DB).map(b=>`<span>${esc(b)}</span>`).join('');$('#brandRun').innerHTML=bl+bl;

/* ---------- result + chart ---------- */
const A={p0:0,p1:0,t0:0,t1:0},C={p0:0,p1:0,t0:0,t1:0};
let lastN=0;
function qbarUpd(changed){
  const qb=$('#qbar');if(!qb)return;const e=eng(),r=calc(),VH=innerHeight;
  const n=(r&&r.st?1:0)+S.want.size,has=!!e||S.want.size>0;
  const k=document.getElementById('kontakt').getBoundingClientRect(),c=document.getElementById('konfigurator').getBoundingClientRect();
  const inK=k.top<VH*.75&&k.bottom>VH*.25,inCfg=c.top<VH*.5&&c.bottom>VH*.5,g=$('#qbGo');
  const on=!inK&&scrollY>60;
  if(has){
    $('#qbT').innerHTML=`<b><span class="n">${n||'·'}</span>${e?esc(S.m+' '+(e[0]||e[2]+' KS')):'Tvoj upit'}</b><span>${n?n+' '+plural(n)+' u upitu':'usluge po dogovoru'}${r&&r.st?' · cilj '+r.p1+' KS':''}</span>`;
    g.href='#kontakt';g.textContent='Pošalji upit →';
    if(changed&&n>lastN){qb.classList.remove('bump');void qb.offsetWidth;qb.classList.add('bump')}
  }else{
    $('#qbT').innerHTML='<b>Besplatna procjena snage</b><span>Odaberi auto i vidi rezultat odmah</span>';
    if(inCfg){g.href='#kontakt';g.textContent='Pošalji upit →'}else{g.href='#konfigurator';g.textContent='Provjeri snagu →'}
  }
  lastN=n;qb.classList.toggle('on',on);
}
/* sakrij traku dok se scrolla prema dolje, vrati je kad scroll stane ili ide prema gore */
let qY=scrollY,qT=0;
addEventListener('scroll',()=>{const y=scrollY,qb=$('#qbar');if(!qb)return;
  if(y>qY+3)qb.classList.add('away');else if(y<qY-3)qb.classList.remove('away');
  qY=y;clearTimeout(qT);qT=setTimeout(()=>qb.classList.remove('away'),RM?0:260)},{passive:true});
let carKey='',RV={t0:-1e9};
const BEN={d:['Jači povlak od niskih okretaja','Lakše pretjecanje i vuča','Manje mijenjanja u nižu brzinu'],t:['Snažnije ubrzanje u srednjem području','Brži i direktniji odziv','Lakše pretjecanje'],n:['Oštriji odziv gasa','Ujednačeniji rad motora']};
function update(){
  const r=calc(),e=r&&r.e;
  const card=$('#konfigurator .card');card.classList.toggle('ex',!e);
  const key=e?S.b+S.m+S.e+'|'+S.stage:'';
  if(key!==carKey){carKey=key;specUpd(r);specReveal();if(e){RV.t0=performance.now();store.set({b:S.b,m:S.m,n:e[0],k:e[2],t:e[3],y:e[4]});$$('.k').forEach(k=>{k.classList.remove('pop');void k.offsetWidth;k.classList.add('pop')});
    $('#live').textContent=r.st?`${S.b} ${S.m} ${e[0]}: ${r.p0} na ${r.p1} KS, ${r.t0} na ${r.t1} Nm (procjena)`:`${S.b} ${S.m} ${e[0]}: Stage tuning nije dostupan`}}
  $('#estn').hidden=!(r&&r.st&&S.stage===1&&e[10]);
  const bf=e?(r.st?e[1]:''):'d';$('#ben').innerHTML=(BEN[bf]||BEN.t).map(t=>`<span>${t}</span>`).join('');
  const s2ok=!!(e&&e[7]);
  $$('#stg [data-s]').forEach(b=>{const n=+b.dataset.s;b.disabled=!!e&&(!r.st&&n===1||n===2&&!s2ok);b.setAttribute('aria-pressed',n===S.stage)});
  if(e&&S.stage===2&&!s2ok){S.stage=1;return update()}
  $('#ttl').textContent=e?`${S.b} ${S.m}${e[0]?' · '+e[0]:' · '+e[2]+' KS'}`:EXN+' '+EXE[0]+' · odaberi svoj auto';
  $('#yr').textContent=e?`${e[4]?e[4]+' · ':''}${FUEL[e[1]]} · ${KWe(e)} kW / ${e[2]} KS / ${e[3]} Nm`+(codeOf(S.b,e)?` · ${codeOf(S.b,e)}`:''):'';
  $('#na').style.display=e&&!r.st?'block':'none';
  if(r)Object.assign(A,{p0:r.p0,p1:r.p1,t0:r.t0,t1:r.t1});else{const g=gain(EXE,1);Object.assign(A,{p0:EXE[2],t0:EXE[3],p1:g.p,t1:g.t})}
  $$('[data-w]').forEach(b=>{const on=S.want.has(b.dataset.w)||(b.classList.contains('tile')&&!!eng()&&b.dataset.w==='s'+S.stage);b.setAttribute('aria-pressed',on);if(b.classList.contains('add'))b.textContent=on?'✓ U upitu':'+ Dodaj u upit'});
  links(r);fillForm(r);drawChart();qbarUpd(true);
}
function msg(r){
  const e=r&&r.e,svc=[r&&r.st?NAME[r.st]:null,...[...S.want].map(k=>NAME[k])].filter(Boolean);
  return `Pozdrav, zanima me ${svc.join(', ')||'tuning'}`+(e?` za ${S.b} ${S.m} ${e[0]} (${KWe(e)} kW / ${e[2]} KS / ${e[3]} Nm, ${e[4]}${codeOf(S.b,e)?', '+codeOf(S.b,e):''}).`:'.')+(r&&r.st?` Okvirni cilj: ${r.p1} KS / ${r.t1} Nm.`:'');
}
function links(r){
  const m=msg(r),wa=$('#goWa'),cl=$('#goCall');cl.href=CONTACT.phone?'tel:+'+CONTACT.phone:'#kontakt';
  if(CONTACT.phone){wa.href='https://wa.me/'+CONTACT.phone+'?text='+encodeURIComponent(m);wa.target='_blank'}else{wa.href='#kontakt';wa.removeAttribute('target')}
  $('#alt').innerHTML=(CONTACT.phone?`<a href="${wa.href}" target="_blank" rel="noopener">WhatsApp</a><a href="tel:+${CONTACT.phone}">Nazovi</a>`:'');
}
function fillForm(r){
  const e=eng();
  if(S.b)$('#fMake').value=S.b;if(S.m)$('#fModel').value=S.m+(e&&e[4]?' ('+e[4]+')':'');
  if(e)$('#fEng').value=`${e[0]} ${KWe(e)} kW / ${e[2]} KS / ${e[3]} Nm (${FUEL[e[1]]}${codeOf(S.b,e)?', '+codeOf(S.b,e):''})`;
  $('#fSvc').value=[r&&r.st?NAME[r.st]:null,...[...S.want].map(k=>NAME[k])].filter(Boolean).join(', ');
  const svc=[r&&r.st?NAME[r.st]:null,...[...S.want].map(k=>NAME[k])].filter(Boolean);
  $('#sum').innerHTML=`<div class="sum-h"><b>Tvoj upit</b><a href="#konfigurator">${e?'Uredi':'Odaberi auto'}</a></div>`+(e?`<dl><dt>Auto</dt><dd>${esc(S.b+' '+S.m)}${e[4]?' ('+esc(e[4])+')':''}</dd><dt>Motor</dt><dd>${esc(e[0])} · ${KWe(e)} kW / ${e[2]} KS${codeOf(S.b,e)?' · '+esc(codeOf(S.b,e)):''}</dd><dt>Usluge</dt><dd>${svc.length?esc(svc.join(', ')):'po dogovoru'}</dd>${r.st?`<dt>Okvirni cilj</dt><dd>${r.p1} KS / ${r.t1} Nm</dd>`:''}</dl>`:`<p class="empty">Auto još nije odabran.${svc.length?' Usluge: '+esc(svc.join(', '))+'.':''}</p>`);
  if(e)$('#carD').open=false;else if(!$('#carD').dataset.touched)$('#carD').open=true;
  $('#fGo').textContent=e?`Pošalji upit za ${S.m} ${e[0]} →`:'Pošalji upit →';
}
/* curves: torque shape by fuel, power derived and scaled to rated figure */
function curves(f,P,T,tuned){
  const rmax=f==='d'?4800:f==='t'?6600:7000,pts=[];
  const sh=r=>{
    if(f==='d'){const a=tuned?1650:1750,b=tuned?2900:2750;return r<a?.5+.5*sm2((r-1000)/(a-1000)):r<b?1:1-.42*sm2((r-b)/(rmax-b))}
    if(f==='t'){const a=tuned?1500:1600,b=tuned?4300:4200;return r<a?.55+.45*sm2((r-1000)/(a-1000)):r<b?1:1-.36*sm2((r-b)/(rmax-b))}
    return .72+.28*Math.sin(Math.PI*Math.min(1,(r-1000)/7000))};
  let mx=0;for(let r=1000;r<=rmax;r+=100){const t=T*sh(r),p=t*r/7023;pts.push([r,t,p]);mx=Math.max(mx,p)}
  return pts.map(([r,t,p])=>[r,t,p*P/mx]);
}
function sm2(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const chart=$('#chart');let HV=null;const shp=f=>f==='d'?'d':(f==='t'||f==='h')?'t':'n';
const ease3=x=>1-Math.pow(1-Math.max(0,Math.min(1,x)),3);
function drawChart(){
  const W=chart.clientWidth,H=chart.clientHeight;if(!W)return;
  const r=calc(),f=shp(r?r.e[1]:EXE[1]),sm=W<520,fs=sm?12:13;
  const p0=C.p0||0,p1=C.p1||0,t0=C.t0||0,t1=C.t1||0;
  const L=sm?40:50,R=sm?44:56,T=34,B=32,iw=W-L-R,ih=H-T-B;
  const rmax=f==='d'?4800:f==='t'?6600:7000,PM=Math.max(80,Math.ceil(Math.max(p1,p0,1)*1.12/40)*40),TM=Math.max(160,Math.ceil(Math.max(t1,t0,1)*1.12/80)*80);
  const X=v=>L+(v-1000)/(rmax-1000)*iw,YP=v=>T+ih-v/PM*ih,YT=v=>T+ih-v/TM*ih;
  const mono=`font-family="JetBrains Mono" font-size="${fs}"`;
  let s='';
  for(let i=0;i<=4;i++){const y=T+ih*i/4;s+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="#ffffff1c"/><text x="${L-6}" y="${y+4}" text-anchor="end" fill="#19e3ff" ${mono}>${Math.round(PM*(1-i/4))}</text><text x="${W-R+6}" y="${y+4}" fill="#ff6a2a" ${mono}>${Math.round(TM*(1-i/4))}</text>`}
  const step=sm?2000:1000;for(let v=1000;v<=rmax;v+=step)s+=`<text x="${X(v)}" y="${H-9}" text-anchor="middle" fill="#c3ccd8" ${mono}>${v}</text>`;
  if(!sm)s+=`<text x="${W-R}" y="${H-9}" text-anchor="end" fill="#c3ccd8" ${mono}>o/min</text>`;
  s+=`<text x="${L-6}" y="12" text-anchor="end" fill="#19e3ff" ${mono}>KS</text><text x="${W-R+6}" y="12" fill="#ff6a2a" ${mono}>Nm</text>`;
  if(p0>1){
    const c0=curves(f,p0,t0,false),c1=curves(f,p1,t1,true),same=Math.abs(p1-p0)<1;
    const path=(c,i,Y)=>c.map((q,k)=>(k?'L':'M')+X(q[0]).toFixed(1)+' '+Y(q[i]).toFixed(1)).join('');
    const pr=RM?1:ease3((performance.now()-RV.t0)/1100);
    s+=`<clipPath id="rvc"><rect x="0" y="0" width="${(L+iw*pr+1).toFixed(1)}" height="${H}"/></clipPath>`;
    s+=`<path d="${path(c0,2,YP)}" fill="none" stroke="#aab4c2" stroke-width="2" stroke-dasharray="6 5"/><path d="${path(c0,1,YT)}" fill="none" stroke="#aab4c2" stroke-width="2" stroke-dasharray="2 5"/>`;
    if(!same){
      s+=`<g clip-path="url(#rvc)"><path d="${path(c1,2,YP)}L${X(c1[c1.length-1][0])} ${T+ih}L${L} ${T+ih}Z" fill="url(#gp)" opacity=".5"/><path d="${path(c1,2,YP)}" fill="none" stroke="#19e3ff" stroke-width="3.2" filter="url(#gl)"/><path d="${path(c1,1,YT)}" fill="none" stroke="#ff6a2a" stroke-width="3.2" filter="url(#gl)"/></g>`;
      if(pr>.97&&HV==null){
        let ip=0,it=0;c1.forEach((q,k)=>{if(q[2]>c1[ip][2])ip=k;if(q[1]>c1[it][1]+.01)it=k});
        const pk=(x,y,col,txt,up)=>{const f2=fs+2,w=txt.length*f2*.62+26,h=f2+16,base=up?y-16:y+26,anc=x>W-R-80?'end':x<L+80?'start':'middle',rx=anc==='end'?x-w+10:anc==='start'?x-10:x-w/2,ry=base-f2-4;return `<circle cx="${x}" cy="${y}" r="9" fill="${col}" opacity=".18"/><circle cx="${x}" cy="${y}" r="4" fill="${col}"/><g class="gl"><rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="${h/2}" fill="#0c121b" fill-opacity=".62"/><rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="${h/2}" fill="url(#gg)" stroke="url(#gs)" stroke-width="1"/><text x="${(rx+w/2).toFixed(1)}" y="${base}" text-anchor="middle" fill="${col}" font-family="JetBrains Mono" font-size="${f2}" font-weight="700">${txt}</text></g>`};
        const xp=X(c1[ip][0]),yp=YP(c1[ip][2]),xt=X(c1[it][0]),yt=YT(c1[it][1]);
        s+=pk(xt,yt,'#ff6a2a',`${Math.round(c1[it][1])} Nm @ ${c1[it][0]}`,true)+pk(xp,yp,'#19e3ff',`${Math.round(c1[ip][2])} KS @ ${c1[ip][0]}`,Math.abs(xp-xt)<(sm?170:200)?false:(Math.abs(yp-yt)>40||yp<yt));
      }
    }
    if(HV!=null){
      const k=Math.max(0,Math.min(c1.length-1,Math.round((HV-1000)/100))),rpm=c1[k][0],x=X(rpm);
      s+=`<line x1="${x}" x2="${x}" y1="${T}" y2="${T+ih}" stroke="#ffffff55" stroke-dasharray="3 3"/>`;
      [[c0[k][2],YP,'#7b8796'],[c0[k][1],YT,'#7b8796'],[c1[k][2],YP,'#19e3ff'],[c1[k][1],YT,'#ff6a2a']].forEach(([v,Y,col])=>s+=`<circle cx="${x}" cy="${Y(v)}" r="4" fill="${col}" stroke="#05070a" stroke-width="2"/>`);
      const bw=sm?150:186,bh=same?62:78,bx=Math.max(4,Math.min(W-bw-4,x+12+bw>W-R?x-12-bw:x+12)),by=T+6;
      s+=`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="16" fill="#0c121b" fill-opacity=".88"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="16" fill="url(#gg)" stroke="url(#gs)"/><text x="${bx+12}" y="${by+20}" fill="#a3afbf" ${mono}>${rpm} o/min</text>`+
        `<text x="${bx+12}" y="${by+42}" fill="#19e3ff" ${mono}>${Math.round(c0[k][2])}${same?'':' → '+Math.round(c1[k][2])} KS</text><text x="${bx+12}" y="${by+(same?58:62)}" fill="#ff6a2a" ${mono}>${Math.round(c0[k][1])}${same?'':' → '+Math.round(c1[k][1])} Nm</text>`;
    }
  }
  chart.innerHTML=`<defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient><linearGradient id="gp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#19e3ff" stop-opacity=".35"/><stop offset="1" stop-color="#19e3ff" stop-opacity="0"/></linearGradient><filter id="gl" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`+s;
}
const hov=ev=>{const b=chart.getBoundingClientRect(),f=shp(calc()?calc().e[1]:EXE[1]),rmax=f==='d'?4800:f==='t'?6600:7000,sm=b.width<520,L=sm?40:50,R=sm?44:56;const x=ev.clientX-b.left;HV=x<L-10||x>b.width-R+10?null:1000+Math.max(0,Math.min(1,(x-L)/(b.width-L-R)))*(rmax-1000);drawChart()};
chart.addEventListener('pointermove',hov);chart.addEventListener('pointerdown',hov);
chart.addEventListener('pointerleave',()=>{HV=null;drawChart()});
let hvT;chart.addEventListener('pointerup',ev=>{if(ev.pointerType!=='mouse'){clearTimeout(hvT);hvT=setTimeout(()=>{HV=null;drawChart()},2200)}});
new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){if(!carKey)RV.t0=performance.now();o.disconnect()}},{threshold:.4}).observe(chart);
new ResizeObserver(drawChart).observe(chart);
let lastT=performance.now(),still=0;
function tick(now){
  const dt=Math.min(.05,(now-lastT)/1000);lastT=now;const k=RM?1:1-Math.pow(.002,dt);let moved=false;
  for(const n in C){const d=A[n]-C[n];if(Math.abs(d)>.3){C[n]+=d*k;moved=true}else C[n]=A[n]}
  const rev=performance.now()-RV.t0<1200;
  if(moved||rev||still<2){still=(moved||rev)?0:still+1;
    const PM=Math.max(C.p1,1)*1.08,TM=Math.max(C.t1,1)*1.08;
    $('#p0').textContent=C.p0>1?Math.round(C.p0):'–';$('#p1').textContent=C.p1>1?Math.round(C.p1):'–';
    $('#t0').textContent=C.t0>1?Math.round(C.t0):'–';$('#t1').textContent=C.t1>1?Math.round(C.t1):'–';
    const dp=C.p1-C.p0,dq=C.t1-C.t0;
    $('#pd').textContent='+'+Math.round(Math.max(0,dp))+' KS';$('#pp').textContent='+'+(C.p0>1?Math.round(dp/C.p0*100):0)+' %';
    $('#td').textContent='+'+Math.round(Math.max(0,dq))+' Nm';$('#tp').textContent='+'+(C.t0>1?Math.round(dq/C.t0*100):0)+' %';
    $('#pm0').style.width=(C.p0/PM*100)+'%';$('#pm1').style.width=(C.p1/PM*100)+'%';$('#tm0').style.width=(C.t0/TM*100)+'%';$('#tm1').style.width=(C.t1/TM*100)+'%';
    drawChart();
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

/* ---------- usluge: jednostavna mreža pločica ---------- */
const V={pw:0};
$('#svcGrid').innerHTML=SV.map(([k,n,d,ic])=>`<button type="button" class="tile" data-w="${k}" aria-pressed="false"><span class="tk" aria-hidden="true"></span><span class="ti" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${ic}"/></svg></span><b>${esc(n)}</b><span class="td">${esc(d)}</span></button>`).join('');

/* ---------- shared click for add-ons ---------- */
document.addEventListener('click',e=>{const w=e.target.closest('[data-w]');if(!w)return;const k=w.dataset.w;w.classList.remove('tap');void w.offsetWidth;w.classList.add('tap');
  if(k==='s1'||k==='s2'){S.stage=k==='s1'?1:2;S.want.delete('s1');S.want.delete('s2');}
  else if(S.want.has(k))S.want.delete(k);else S.want.add(k);
  if(k==='s1'||k==='s2'){$$('.add[data-w="s1"],.add[data-w="s2"]').forEach(b=>{const on=b.dataset.w===k;b.setAttribute('aria-pressed',on);b.textContent=on?'✓ U upitu':'+ Dodaj u upit'})}
  update();
});
update();

/* ---------- kartica rezultata: prstenovi, otkrivanje, dijeljenje ---------- */
function specReveal(){if(RM)return;[$('#spec'),$('.dyno')].forEach(el=>{if(!el)return;el.classList.remove('show');void el.offsetWidth;el.classList.add('show')})}
function specVals(r){if(r)return {p0:r.p0,p1:r.p1,t0:r.t0,t1:r.t1,on:!!r.st};const g=gain(EXE,1);return {p0:EXE[2],t0:EXE[3],p1:g.p,t1:g.t,on:true}}
function specUpd(r){
  const e=r&&r.e,v=specVals(r),C=2*Math.PI*52;
  const bd=$('#spBadge');bd.textContent=e?(r.st?NAME[r.st]+' · procjena':'Stage nije dostupan'):'Primjer';bd.classList.toggle('off',!!e&&!r.st);
  $('#spSub').textContent=e?[e[4],FUEL[e[1]],KWe(e)+' kW'].filter(Boolean).join(' · '):'Odaberi svoj auto i vidi svoj rezultat';
  [['p',v.p0/v.p1],['t',v.t0/v.t1]].forEach(([k,f])=>{const g=$('#'+k+'r0'),c=$('#'+k+'r1');
    [g,c].forEach(z=>{z.style.transition='none';z.style.strokeDasharray='0 999'});void g.getBoundingClientRect();
    requestAnimationFrame(()=>{[g,c].forEach(z=>z.style.transition='');c.style.strokeDasharray=(v.on?C:0.01)+' 999';g.style.strokeDasharray=((v.on?f:1)*C)+' 999'})});
  $('#spAct').hidden=!e;
}
function shareURL(){const u=new URL(location.href);u.search='';u.hash='konfigurator';if(eng()){u.searchParams.set('auto',[S.b,S.m,S.e].join('~'));u.searchParams.set('s',S.stage)}return u.toString()}
function shareText(r){const e=r.e;if(!r.st)return `${S.b} ${S.m} ${e[0]} na ECULAB.hr`;const pp=Math.round((r.p1-r.p0)/r.p0*100);return `${S.b} ${S.m} ${e[0]}: ${r.p0} → ${r.p1} KS (+${pp} %), ${r.t0} → ${r.t1} Nm uz ${NAME[r.st]}. Provjeri svoj auto:`}
function shotCanvas(r){
  const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),e=r.e,v=specVals(r);
  const F='-apple-system,BlinkMacSystemFont,"SF Pro Display","Helvetica Neue","Space Grotesk",Arial,sans-serif';
  x.fillStyle='#05070a';x.fillRect(0,0,W,H);
  const glow=(cx,cy,rad,col)=>{const g=x.createRadialGradient(cx,cy,0,cx,cy,rad);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,W,H)};
  glow(900,180,620,'rgba(25,227,255,.22)');glow(120,1200,640,'rgba(255,106,42,.18)');
  const rr=(X,Y,w,h,rd)=>{x.beginPath();x.moveTo(X+rd,Y);x.arcTo(X+w,Y,X+w,Y+h,rd);x.arcTo(X+w,Y+h,X,Y+h,rd);x.arcTo(X,Y+h,X,Y,rd);x.arcTo(X,Y,X+w,Y,rd);x.closePath()};
  x.fillStyle='#19e3ff';x.strokeStyle='#19e3ff';x.lineWidth=5;x.strokeRect(80,84,34,34);x.fillRect(89,93,16,16);
  x.fillStyle='#fff';x.font=`700 34px ${F}`;x.textBaseline='middle';x.fillText('ECULAB',134,102);const lw=x.measureText('ECULAB').width;x.fillStyle='#86868b';x.font=`400 34px ${F}`;x.fillText('.hr',140+lw,102);
  const badge=r.st?NAME[r.st]:'ECU';x.font=`700 26px ${F}`;const bw=x.measureText(badge.toUpperCase()).width+44;rr(W-80-bw,78,bw,48,24);x.fillStyle='#19e3ff';x.fill();x.fillStyle='#001318';x.textAlign='center';x.fillText(badge.toUpperCase(),W-80-bw/2,103);x.textAlign='left';
  x.textBaseline='alphabetic';x.fillStyle='#86868b';x.font=`500 38px ${F}`;x.fillText(S.b,80,250);
  x.fillStyle='#fff';x.font=`700 76px ${F}`;let t=`${S.m} ${e[0]||''}`.trim();while(x.measureText(t).width>W-160&&t.length>4)t=t.slice(0,-2)+'…';x.fillText(t,80,336);
  x.fillStyle='#a3afbf';x.font=`400 32px ${F}`;x.fillText([e[4],FUEL[e[1]],KWe(e)+' kW'].filter(Boolean).join(' · '),80,392);
  const block=(Y,lab,a0,a1,u,col,col2,f)=>{
    rr(60,Y,W-120,350,48);x.fillStyle='rgba(255,255,255,.06)';x.fill();x.strokeStyle='rgba(255,255,255,.12)';x.lineWidth=2;x.stroke();
    x.fillStyle='#a3afbf';x.font=`500 34px ${F}`;x.fillText(lab,110,Y+78);
    const g=x.createLinearGradient(0,Y+100,0,Y+250);g.addColorStop(0,'#fff');g.addColorStop(1,col2);x.fillStyle=g;x.font=`700 190px ${F}`;x.fillText(String(a1),100,Y+250);
    const nw=x.measureText(String(a1)).width;x.fillStyle='#c3ccd8';x.font=`600 52px ${F}`;x.fillText(u,116+nw,Y+250);
    x.fillStyle='#86868b';x.font=`400 32px ${F}`;x.fillText(`serijski ${a0} ${u}`,110,Y+310);
    const cx=W-230,cy=Y+175,R=104;x.lineCap='round';x.lineWidth=22;
    x.strokeStyle='rgba(255,255,255,.08)';x.beginPath();x.arc(cx,cy,R,0,Math.PI*2);x.stroke();
    if(v.on){x.strokeStyle=col;x.beginPath();x.arc(cx,cy,R,-Math.PI/2,Math.PI*1.5-0.0001);x.stroke()}
    x.strokeStyle='#8e9aab';x.beginPath();x.arc(cx,cy,R,-Math.PI/2,-Math.PI/2+Math.PI*2*(v.on?f:1));x.stroke();
    x.fillStyle='#fff';x.textAlign='center';x.font=`700 50px ${F}`;x.fillText(v.on?`+${Math.round((a1-a0)/a0*100)}%`:'–',cx,cy+18);x.textAlign='left';
  };
  block(470,'Snaga',v.p0,v.on?v.p1:v.p0,'KS','#19e3ff','#7cf1ff',v.p0/v.p1);
  block(850,'Moment',v.t0,v.on?v.t1:v.t0,'Nm','#ff6a2a','#ffb27a',v.t0/v.t1);
  x.fillStyle='#fff';x.font=`600 40px ${F}`;x.fillText('Provjeri svoj auto na eculab.hr',80,1268);
  x.fillStyle='#6e7787';x.font=`400 26px ${F}`;x.fillText('Okvirna procjena za serijski auto u dobrom stanju.',80,1312);
  return cv;
}
function blobOf(r){return new Promise(res=>{try{shotCanvas(r).toBlob(res,'image/png')}catch(x){res(null)}})}
function btnMsg(b,t){const o=b.dataset.o||(b.dataset.o=b.innerHTML);b.textContent=t;clearTimeout(b._t);b._t=setTimeout(()=>b.innerHTML=o,2200)}
$('#share').addEventListener('click',async function(){
  const r=calc();if(!r)return;const url=shareURL(),text=shareText(r);
  try{
    if(navigator.share){
      const bl=await blobOf(r),file=bl&&new File([bl],'eculab-'+S.m.replace(/\W+/g,'-')+'.png',{type:'image/png'});
      if(file&&navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],text:text+' '+url});
      else await navigator.share({title:'ECULAB.hr',text,url});
      return}
  }catch(x){if(x&&x.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text+' '+url);btnMsg(this,'Link kopiran ✓')}catch(x){prompt('Kopiraj link:',url)}
});
$('#shot').addEventListener('click',async function(){const r=calc();if(!r)return;const bl=await blobOf(r);if(!bl)return;const a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download='eculab-'+S.m.replace(/\W+/g,'-')+'.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);btnMsg(this,'Spremljeno ✓')});
specUpd(calc());
(function(){const P=new URLSearchParams(location.search),q=P.get('auto');if(!q)return;const [b,m,i]=q.split('~');if(DB[b]&&DB[b][m]&&DB[b][m][+i]){S.stage=P.get('s')==='2'?2:1;setCar(b,m,+i);setTimeout(()=>$('#konfigurator').scrollIntoView({behavior:'auto'}),200)}})();

/* ---------- form: validate, compose, open channel, thank-you ---------- */
const fCon=$('#fCon'),eCon=$('#eCon');let touched=false;
function conOk(v){v=v.trim();return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)||(/^\+?[\d\s\/().-]+$/.test(v)&&v.replace(/\D/g,'').length>=8)}
function vCon(show){const v=fCon.value.trim(),ok=conOk(v);fCon.classList.toggle('good',ok);fCon.classList.toggle('bad',show&&!ok);fCon.setAttribute('aria-invalid',show&&!ok);eCon.textContent=show&&!ok?(v?'Provjeri kontakt. Upiši broj (npr. 091 234 5678) ili e-mail adresu.':'Treba nam broj telefona ili e-mail da ti možemo odgovoriti.'):'';return ok}
fCon.addEventListener('input',()=>vCon(touched));fCon.addEventListener('blur',()=>{if(fCon.value.trim()){touched=true;vCon(true)}});
$('#carD').addEventListener('toggle',function(){if(this.open)this.dataset.touched=1});
$('#qf').addEventListener('submit',e=>{
  e.preventDefault();touched=true;if(!vCon(true)){fCon.focus();return}
  const r=calc();
  const t=`UPIT · ECULAB.HR\nVozilo: ${$('#fMake').value||'-'} ${$('#fModel').value||''}\nMotor: ${$('#fEng').value||'-'}\nUsluge: ${$('#fSvc').value||'po dogovoru'}${r&&r.st?`\nOkvirni cilj: ${r.p1} KS / ${r.t1} Nm (procjena)`:''}\nKontakt: ${fCon.value.trim()}`;
  const o=$('#out');o.textContent=t;o.style.display='block';$('#copy').style.display='inline-flex';$('#copy').textContent='Kopiraj upit';
  let p;
  if(window.va)va('event',{name:'whatsapp_upit'});
  if(CONTACT.phone){window.open('https://wa.me/'+CONTACT.phone+'?text='+encodeURIComponent(t),'_blank','noopener');p='WhatsApp je otvoren s tvojim upitom. Samo pritisni Pošalji.'}
  else if(CONTACT.email){location.href='mailto:'+CONTACT.email+'?subject='+encodeURIComponent('Upit ECULAB')+'&body='+encodeURIComponent(t);p='E-mail je otvoren s tvojim upitom. Samo ga pošalji.'}
  else p='Kopiraj upit i pošalji ga na <span class="ph">[VAŠ BROJ TELEFONA]</span> (WhatsApp ili SMS) ili na <span class="ph">[VAŠ E-MAIL]</span>.';
  $('#thxP').innerHTML=p;$('#qf').hidden=true;const th=$('#thx');th.hidden=false;
  const h=$('#thxH');h.tabIndex=-1;h.focus({preventScroll:true});th.scrollIntoView({behavior:RM?'auto':'smooth',block:'center'});
});
$('#back').addEventListener('click',()=>{$('#thx').hidden=true;$('#qf').hidden=false;fCon.focus()});
$('#copy').addEventListener('click',function(){const b=this;try{navigator.clipboard.writeText($('#out').textContent).then(()=>b.textContent='Kopirano ✓',()=>b.textContent='Označi tekst i kopiraj ručno')}catch(x){b.textContent='Označi tekst i kopiraj ručno'}});

new IntersectionObserver(es=>es.forEach(en=>en.target.classList.toggle('off',!en.isIntersecting))).observe($('#wsp'));
/* glass highlight follows pointer */
if(!COARSE&&!RM){const cd=$('#konfigurator .card');cd.addEventListener('pointermove',e=>{const b=cd.getBoundingClientRect();cd.style.setProperty('--mx',(e.clientX-b.left)+'px');cd.style.setProperty('--my',(e.clientY-b.top)+'px')},{passive:true})}
/* ---------- motion: reveals, nav, process line, mobile CTA ---------- */
const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}}),{threshold:.15});
$$('.rv').forEach((el,i)=>{el.style.transitionDelay=(i%4)*70+'ms';io.observe(el)});
const stIO=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){$$('.st').forEach((s,i)=>setTimeout(()=>s.classList.add('lit'),RM?0:i*260));stIO.disconnect()}}),{threshold:.4});
stIO.observe($('#steps'));
const nav=$('#nav'),cfgEl=$('#konfigurator'),ctEl=$('#kontakt');
let navT=false;
addEventListener('scroll',()=>{if(navT)return;navT=true;requestAnimationFrame(()=>{navT=false;const y=scrollY;nav.classList.toggle('solid',y>40);
  qbarUpd(false)})},{passive:true});
dispatchEvent(new Event('scroll'));
/* hero video: pause when off-screen, poster stays if autoplay is refused */
const hv=$('#hv');
if(RM){hv.removeAttribute('autoplay');hv.pause()}
new IntersectionObserver(es=>{if(RM)return;es[0].isIntersecting?hv.play().catch(()=>{}):hv.pause()}).observe(hv);
}
