'use strict';
const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const DISCLAIMER='This tool records observations. It does not diagnose and cannot rule out melanoma or any other disease. If a spot worries you, see a clinician, whatever this app shows.';
const PLACES='Scalp,Forehead,Face,Nose,Cheek,Eyelid,Lip,Ear,Chin,Neck,Chest,Abdomen,Upper back,Lower back,Shoulder,Upper arm,Elbow,Forearm,Wrist,Palm,Back of hand,Finger,Fingernail,Buttock,Groin,Thigh,Knee,Lower leg,Ankle,Foot,Sole,Toe,Toenail'.split(',');
const SIGNS=[[3,'Changed or grown rapidly (over weeks)'],[3,'Significant or repeated bleeding without clear injury'],[3,'Spreading redness or swelling with fever or severe pain'],
[2,'New spot'],[2,'Size, colour or shape has changed (ABCDE: evolution)'],[2,'Has become raised'],[2,'Asymmetrical (ABCDE: A)'],[2,'Irregular or blurred border (ABCDE: B)'],[2,'Several colours (ABCDE: C)'],[2,'Looks wider than about 6 mm, by your estimate (ABCDE: D)'],
[2,'Itches'],[2,'Hurts or is inflamed'],[2,'Bleeds, crusts or ulcerates'],[2,'Not healed after 4 weeks, or heals and returns'],[2,'Looks unlike my other spots'],[2,'It worries me']];
const HISTORY=['Personal history of skin cancer','Family history of skin cancer','Previous atypical moles','Significant sun exposure or sunburns','Immunosuppressive treatment','Previously seen by a dermatologist'];
const LEVEL={1:'Level 1: routine monitoring. Nothing concerning was ticked. This does not mean the spot is harmless.',2:'Level 2: arrange a professional assessment.',3:'Level 3: get prompt medical care. With fever, severe pain, rapid spreading or bleeding that will not stop, seek urgent care or call your local emergency number.'};
let db, draft;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=m=>db.transaction('exams',m).objectStore('exams');
const all=async()=>(await req(store('readonly').getAll())).sort((a,b)=>a.date.localeCompare(b.date));
const day=d=>new Date(d).toLocaleDateString();
const today=()=>new Date().toLocaleDateString('en-CA');
const group=list=>list.reduce((g,e)=>((g[e.lesion]??=[]).push(e),g),{});
const boxes=(name,items)=>items.map((t,i)=>`<label><input type="checkbox" name="${name}" value="${i}"> ${t}</label>`).join('');

async function home(){
 const list=await all(), g=Object.values(group(list));
 const due=g.map(x=>x.at(-1)).filter(e=>e.follow&&e.follow<=today());
 const warn=g.map(x=>x.at(-1)).filter(e=>e.level>1);
 const rows=a=>a.map(e=>`<p>${esc(e.place)}, ${day(e.date)} (level ${e.level})</p>`).join('')||'<p>None.</p>';
 app.innerHTML=`<section><h2>${g.length} spots, ${list.length} examinations</h2><button class="main" data-v="exam">Photograph a spot</button></section>
 <section><h2>Follow-up due</h2>${rows(due)}</section><section><h2>Needs attention</h2>${rows(warn)}</section>
 <section><h2>Recent</h2>${rows(list.slice(-5).reverse())}</section><p>${DISCLAIMER}</p>`;
}
async function exam(){
 const g=group(await all()); draft={pts:[]};
 app.innerHTML=`<form id="f"><section><h2>Spot and location</h2>
 <select name="lesion"><option value="">New spot</option>${Object.entries(g).map(([id,x])=>`<option value="${id}">${esc(x[0].place)}, first seen ${day(x[0].date)} (${id.slice(0,4)})</option>`).join('')}</select>
 <label>Location (for a new spot)<select name="place">${PLACES.map(p=>`<option>${p}</option>`).join('')}</select></label>
 <label>Side or exact position<input name="side" placeholder="e.g. left, outer side"></label>
 <label>Photo type<select name="type"><option>Overview</option><option selected>Close-up</option><option>Detail</option></select></label></section>
 <section><h2>Photograph</h2><p>Use even, neutral light, no filters, steady hands. Include some surrounding skin. Keep the same distance and angle each time. This is not dermoscopic magnification.</p>
 <label>Take a photo<input type="file" accept="image/*" capture="environment"></label>
 <label>Or choose from library<input type="file" accept="image/*"></label>
 <p id="q"></p><canvas id="c" width="0" height="0"></canvas>
 <p>Drag one finger around the edge of the spot to outline it.</p>
 <button type="button" id="rot">Rotate</button> <button type="button" id="clr">Clear outline</button><div id="m"></div></section>
 <section><h2>What have you noticed?</h2><p>These answers, not the photo, set the guidance level.</p>${boxes('s',SIGNS.map(s=>s[1]))}
 <label>First noticed<input name="noticed" placeholder="e.g. about 3 months ago"></label></section>
 <section><h2>History (optional)</h2><p>These affect skin cancer risk and help a clinician.</p>${boxes('h',HISTORY)}
 <label>Name or identifier<input name="patient"></label>
 <label>Age range<select name="age"><option value="">Not given</option><option>Under 18</option><option>18–39</option><option>40–59</option><option>60+</option></select></label>
 <label>Notes<textarea name="notes"></textarea></label><label>Follow-up date (shown in app, no notification)<input type="date" name="follow"></label></section>
 <button class="main">Save examination</button></form>`;
 const c=$('#c'), x=c.getContext('2d',{willReadFrequently:true});
 const base=document.createElement('canvas'); let img, turn=0, drawing=false;
 const show=()=>{x.drawImage(base,0,0);if(draft.pts.length>1){x.beginPath();draft.pts.forEach(p=>x.lineTo(...p));x.closePath();x.strokeStyle='#00e5ff';x.lineWidth=3;x.stroke();}};
 const load=()=>{const k=Math.min(1,800/Math.max(img.width,img.height)),w=img.width*k,h=img.height*k,s=turn%2;
  c.width=base.width=s?h:w;c.height=base.height=s?w:h;const b=base.getContext('2d');b.translate(c.width/2,c.height/2);b.rotate(turn*Math.PI/2);b.drawImage(img,-w/2,-h/2,w,h);
  draft.pts=[];draft.m=null;$('#m').textContent='';show();
  const d=b.getImageData(0,0,c.width,c.height).data;let l=0;for(let i=0;i<d.length;i+=4)l+=.21*d[i]+.72*d[i+1]+.07*d[i+2];l/=d.length/4;
  $('#q').textContent=l<60?'Warning: the photo is dark. Retake in better light.':l>200?'Warning: the photo is very bright. Retake without glare.':'';};
 app.querySelectorAll('[type=file]').forEach(f=>f.onchange=()=>{const file=f.files[0];if(!file)return;const i=new Image(),u=URL.createObjectURL(file);
  i.onload=()=>{img=i;turn=0;draft.file=file;load();URL.revokeObjectURL(u)};i.onerror=()=>alert('This image could not be opened. Export it as JPEG and try again.');i.src=u;});
 const at=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
 c.onpointerdown=e=>{drawing=true;c.setPointerCapture(e.pointerId);draft.pts=[at(e)]};
 c.onpointermove=e=>{if(!drawing)return;const p=at(e),q=draft.pts.at(-1);if(Math.hypot(p[0]-q[0],p[1]-q[1])>5){draft.pts.push(p);show()}};
 c.onpointerup=c.onpointercancel=()=>{drawing=false;draft.m=draft.pts.length>5?measure(base,draft.pts):null;show();$('#m').innerHTML=metrics(draft.m)};
 $('#rot').onclick=()=>{if(img){turn=(turn+1)%4;load()}};
 $('#clr').onclick=()=>{draft.pts=[];draft.m=null;$('#m').textContent='';show()};
 $('#f').onsubmit=async e=>{e.preventDefault();const d=new FormData(e.target),o=Object.fromEntries(d);
  if(!draft.file)return alert('Add a photo first.');
  const s=d.getAll('s').map(Number), old=g[o.lesion];
  const rec={...o,id:crypto.randomUUID(),lesion:o.lesion||crypto.randomUUID(),date:new Date().toISOString(),place:old?old[0].place:`${o.place} ${o.side}`.trim(),
   signs:s.map(i=>SIGNS[i][1]),history:d.getAll('h').map(i=>HISTORY[i]),level:Math.max(1,...s.map(i=>SIGNS[i][0])),metrics:draft.m,view:c.toDataURL('image/jpeg',.85),original:draft.file};
  try{await req(store('readwrite').add(rec));navigator.storage?.persist?.();report(rec.id)}catch(err){alert('Not saved: '+err.message)}};
}
function lab(r,g,b){
 const lin=v=>(v/=255)>.04045?((v+.055)/1.055)**2.4:v/12.92, f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
 [r,g,b]=[lin(r),lin(g),lin(b)];
 const X=f((.4124*r+.3576*g+.1805*b)/.95047),Y=f(.2126*r+.7152*g+.0722*b),Z=f((.0193*r+.1192*g+.9505*b)/1.08883);
 return[116*Y-16,500*(X-Y),200*(Y-Z)];
}
function measure(base,pts){
 const w=base.width,h=base.height,m=document.createElement('canvas');m.width=w;m.height=h;
 const x=m.getContext('2d',{willReadFrequently:true});x.beginPath();pts.forEach(p=>x.lineTo(...p));x.fill();
 const mask=x.getImageData(0,0,w,h).data, px=base.getContext('2d').getImageData(0,0,w,h).data;
 const inside=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&mask[(j*w+i)*4+3]>127, P=[];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(inside(i,j))P.push([i,j]);
 const A=P.length;if(A<100)return null;
 const cx=P.reduce((s,p)=>s+p[0],0)/A, cy=P.reduce((s,p)=>s+p[1],0)/A;
 let xx=0,yy=0,xy=0;for(const[i,j]of P){xx+=(i-cx)**2;yy+=(j-cy)**2;xy+=(i-cx)*(j-cy)}
 const t=.5*Math.atan2(2*xy,xx-yy), C=Math.cos(t), S=Math.sin(t);
 const U=[],V=[];let miss1=0,miss2=0;
 for(const[i,j]of P){const u=(i-cx)*C+(j-cy)*S,v=-(i-cx)*S+(j-cy)*C;U.push(u);V.push(v);
  const hit=(a,b)=>inside(Math.round(cx+a*C-b*S),Math.round(cy+a*S+b*C));
  if(!hit(u,-v))miss1++;if(!hit(-u,v))miss2++}
 const span=a=>a.reduce((r,v)=>[Math.min(r[0],v),Math.max(r[1],v)],[1e9,-1e9]).reduce((a,b)=>b-a);
 const per=pts.reduce((s,p,i)=>{const q=pts[(i+1)%pts.length];return s+Math.hypot(q[0]-p[0],q[1]-p[1])},0);
 const sum=[0,0,0],L=[],cl=[];const step=Math.max(1,Math.floor(A/4000));
 for(let n=0;n<A;n+=step){const k=(P[n][1]*w+P[n][0])*4,rgb=[px[k],px[k+1],px[k+2]],l=lab(...rgb);L.push(l);rgb.forEach((v,i)=>sum[i]+=v);
  let q=cl.find(q=>Math.hypot(...q.lab.map((v,i)=>v-l[i]))<15);if(!q)cl.push(q={lab:l,rgb:[0,0,0],n:0});q.n++;rgb.forEach((v,i)=>q.rgb[i]+=v)}
 const sd=i=>{const a=L.reduce((s,l)=>s+l[i],0)/L.length;return Math.sqrt(L.reduce((s,l)=>s+(l[i]-a)**2,0)/L.length)};
 const main=cl.filter(q=>q.n/L.length>=.05).sort((a,b)=>b.n-a.n);
 return{area:A,perimeter:Math.round(per),box:`${Math.round(span(U))} × ${Math.round(span(V))}`,ratio:(span(U)/span(V)).toFixed(2),
  circularity:Math.min(1,4*Math.PI*A/per**2).toFixed(2),asymmetry:`${Math.round(miss1/A*100)}% / ${Math.round(miss2/A*100)}%`,
  rgb:sum.map(v=>Math.round(v/L.length)).join(', '),variation:[0,1,2].map(i=>sd(i).toFixed(1)).join(' / '),
  colours:main.map(q=>({c:q.rgb.map(v=>Math.round(v/q.n)).join(','),p:Math.round(q.n/L.length*100)}))};
}
const metrics=m=>!m?'<p>No measurements: outline the spot.</p>':`<p>Calculated from your outline, in pixels (not millimetres):<br>Area ${m.area} px, perimeter ${m.perimeter} px<br>Axis lengths ${m.box} px, ratio ${m.ratio}<br>Circularity (4πA/P²) ${m.circularity}; 1 is a circle, and a jagged outline lowers it<br>Non-overlap when mirrored on each axis ${m.asymmetry}<br>Mean RGB ${m.rgb}<br>CIELAB spread L/a/b ${m.variation}<br>Colour groups (at least 5% of area): ${m.colours.length}</p><p>${m.colours.map(q=>`<span class="sw" style="background:rgb(${esc(q.c)})"></span>${q.p}% `).join('')}</p><p>Lighting, camera processing and hand tracing change these values.</p>`;
async function records(){
 const g=group(await all());
 app.innerHTML=Object.values(g).map(x=>`<section><h2>${esc(x[0].place)}</h2>${x.map(e=>`<article><img src="${e.view}" alt="" width="120"><p>${day(e.date)}, ${esc(e.type)}, level ${e.level}</p><button data-rep="${e.id}">Report</button> <button data-del="${e.id}">Delete</button></article>`).join('')}
 ${x.length>1?`<button data-cmp="${x[0].lesion}">Compare first and latest</button>`:''}</section>`).join('')||'<section>No records yet. Use Examine to add one.</section>';
}
async function compare(id){
 const x=group(await all())[id],a=x[0],b=x.at(-1);
 const row=(n,k)=>a.metrics&&b.metrics?`<p>${n}: ${a.metrics[k]} then ${b.metrics[k]}</p>`:'';
 app.innerHTML=`<section><h2>${esc(a.place)}</h2><label>Zoom<input type="range" id="z" min="100" max="300" value="100"></label><div class="pair">${[a,b].map(e=>`<div>${day(e.date)}<div class="pane"><img src="${e.view}" alt=""></div></div>`).join('')}</div>
 ${row('Axis ratio','ratio')}${row('Circularity','circularity')}${row('Mirror non-overlap','asymmetry')}<p>Area is not compared because distance differs between photos. Differences can come from angle, light or tracing and do not prove biological change.</p></section>`;
 $('#z').oninput=e=>app.querySelectorAll('.pane img').forEach(i=>i.style.width=e.target.value+'%');
}
async function report(id){
 const list=await all(),e=list.find(r=>r.id===id),past=list.filter(r=>r.lesion===e.lesion&&r.date<e.date);
 const ul=a=>`<ul>${a.map(t=>`<li>${esc(t)}</li>`).join('')||'<li>None ticked</li>'}</ul>`;
 app.innerHTML=`<section><h2>DERMA SCOPE examination report</h2><p>ID ${e.id}<br>${new Date(e.date).toLocaleString()}<br>Patient: ${esc(e.patient||'not given')}, age ${esc(e.age||'not given')}<br>Location: ${esc(e.place)} (${esc(e.type)} photo)</p><img src="${e.view}" alt="Spot with outline">
 <h2>A. Reported by the user</h2>${ul(e.signs)}<p>First noticed: ${esc(e.noticed||'not given')}</p>${ul(e.history)}<p>${esc(e.notes)}</p>
 <h2>B and C. Image observations and calculations</h2>${metrics(e.metrics)}<p>These are algorithm outputs, not a physician’s findings.</p>
 <h2>D. Guidance</h2><p><strong>${LEVEL[e.level]}</strong></p>${e.level>1?'<p>Triggered by the ticked items in section A.</p>':''}
 <p>Earlier examinations: ${past.map(p=>`${day(p.date)} (level ${p.level})`).join(', ')||'none'}</p><p>${DISCLAIMER}</p><p>References: aad.org, dermnetnz.org, nhs.uk</p>
 <button id="pr">Print or save as PDF</button> <button id="orig">Save original photo</button></section>`;
 $('#pr').onclick=()=>print();$('#orig').onclick=()=>save(e.original,'original-'+e.id+'.'+(e.original.type.split('/')[1]||'jpg'));scrollTo(0,0);
}
function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
function library(){
 const links=[['American Academy of Dermatology','https://www.aad.org/'],['DermNet','https://dermnetnz.org/'],['NHS','https://www.nhs.uk/'],['World Health Organization','https://www.who.int/'],['National Cancer Institute','https://www.cancer.gov/'],['MedlinePlus','https://medlineplus.gov/'],['CDC','https://www.cdc.gov/'],['British Association of Dermatologists','https://www.bad.org.uk/']];
 app.innerHTML=`<section><h2>ABCDE check</h2><p>Asymmetry: halves differ. Border: ragged or blurred. Colour: several shades. Diameter: over about 6 mm, though melanomas can be smaller. Evolution: any change. Some melanomas fit none of these, including pink or skin-coloured ones.</p>
 <h2>Ugly duckling sign</h2><p>A spot that looks unlike your others deserves assessment.</p>
 <h2>Self-examination</h2><p>Check head to toe in good light, including scalp, soles, nails and between toes. Ask someone to check your back. A self-check does not replace a clinical examination.</p>
 <h2>Sun protection</h2><p>Seek shade, cover up, and use broad-spectrum SPF 30 or higher on exposed skin.</p></section>
 <section><h2>Sources (need internet)</h2>${links.map(([n,u])=>`<p><a href="${u}" target="_blank" rel="noopener">${n}</a></p>`).join('')}<p>The summaries above are general education written for this app, not retrieved live.</p></section>`;
}
function settings(){
 app.innerHTML=`<section><h2>Privacy</h2><p>Photos and answers stay in this browser. Nothing is uploaded and there is no analytics. Storage is not encrypted by this app, and iOS can erase it. Use a phone passcode and keep backups. Exports are unencrypted.</p>
 <button id="ex">Export data (JSON)</button> <button id="wipe">Delete all data</button></section>`;
 $('#ex').onclick=async()=>save(new Blob([JSON.stringify((await all()).map(({original,...r})=>r))],{type:'application/json'}),'dermascope-export.json');
 $('#wipe').onclick=async()=>{if(confirm('Delete every record and photo?')){await req(store('readwrite').clear());home()}};
}
const views={home,exam,records,library,settings};
document.onclick=async e=>{const d=e.target.dataset;
 if(d.v){views[d.v]();scrollTo(0,0)}
 if(d.rep)report(d.rep);
 if(d.cmp)compare(d.cmp);
 if(d.del&&confirm('Delete this examination?')){await req(store('readwrite').delete(d.del));records()}
};
const o=indexedDB.open('dermascope',1);
o.onupgradeneeded=()=>o.result.createObjectStore('exams',{keyPath:'id'});
req(o).then(r=>{db=r;home()}).catch(()=>app.textContent='Storage is unavailable. Leave Private Browsing and reload.');
navigator.serviceWorker?.register('service-worker.js');
