// The iPad: owns the room and all game state. Phones only render views and send actions.
if(!Q.get('s')){
const P=new Map();            // pid -> {pid,name,conn,seen,view}
let act=null,busy=false,quit=null; // act: current game's action handler
let peer,code;
const WAIT={k:'wait',h:'¡Ya estás dentro!',p:'Mira la pantalla grande. El juego empieza en un momento.'};
const LOOK=(h='Miren la pantalla grande',p='')=>({k:'wait',h,p});
let vid=0;
const send=(p,v)=>{p.view={...v,id:v.id||'v'+Date.now()+'-'+ ++vid};if(p.conn?.open)p.conn.send(p.view)};
const all=(ps,v)=>ps.forEach(p=>send(p,typeof v==='function'?v(p):v));
const alive=p=>p.conn?.open&&Date.now()-p.seen<12e3;
const online=()=>[...P.values()].filter(alive);

function room(){
  try{code=sessionStorage.getItem('lgf')}catch{}
  code||=[...Array(4)].map(()=>pick([...'ABCDEFGHJKLMNPQRSTUVWXYZ'])).join('');
  try{sessionStorage.setItem('lgf',code)}catch{}
  peer=new Peer(ROOM+code,peerOpts);
  peer.on('open',()=>{const u=new URL(location.href);u.hash='';u.searchParams.set('s',code);const q=qrcode(0,'M');q.addData(u.href);q.make();
    $('#qr').innerHTML=q.createSvgTag({cellSize:4,margin:2,scalable:true});$('#code').textContent=code;$('#st').textContent='Escanea para entrar';chips()});
  peer.on('connection',c=>{let me;
    c.on('data',m=>{if(!m||typeof m!=='object')return;
      if(m.a==='join'){const pid=String(m.pid).slice(0,40);me=P.get(pid);
        if(!me){if(P.size>=14)return c.send({k:'wait',h:'La sala está llena',p:'Caben 14 personas.',id:'full'});
          let n=String(m.name||'').trim().slice(0,14)||'Sin nombre',b=n,i=2;while([...P.values()].some(p=>p.name.toLowerCase()===n.toLowerCase()))n=b.slice(0,12)+' '+i++;
          me={pid,name:n,view:{...WAIT,id:'w0'}};P.set(pid,me);beep(700,.15)}
        const old=me.conn;me.conn=c;me.seen=Date.now();if(old&&old!==c)old.close();c.send({k:'you',name:me.name});c.send(me.view);chips();return}
      if(!me||me.conn!==c)return;me.seen=Date.now();
      if(m.a==='ping')c.send({k:'pong'});else act?.(me,m)});
    c.on('close',chips)});
  peer.on('disconnected',()=>setTimeout(()=>{if(!peer.destroyed&&peer.disconnected)peer.reconnect()},1500));
  peer.on('error',e=>{if(e.type==='unavailable-id'){ // our own id may linger a few seconds after a reload
      peer.destroy();room.n=(room.n||0)+1;if(room.n>4){room.n=0;try{sessionStorage.removeItem('lgf')}catch{}}setTimeout(room,2000)}
    else if(!$('#code').textContent)$('#st').textContent='No hay conexión con la sala. Revisa el wifi y recarga la página.'});
}
const chips=msg=>{const c=online().length;document.querySelectorAll('[data-g] em').forEach((e,i)=>{const k=GAMES[i][5]-c;e.textContent=k>0?(k===1?'Falta 1':`Faltan ${k}`):'';e.parentElement.classList.toggle('short',k>0)});
  $('#chips').innerHTML=[...P.values()].map(p=>`<button data-x="${esc(p.pid)}" class="${alive(p)?'':'off'}" aria-label="Quitar a ${esc(p.name)}">${esc(p.name)} ×</button>`).join('')+(msg?`<span>${msg}</span>`:'');
  document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{const p=P.get(b.dataset.x);if(!p)return chips();
    chips(`¿Quitar a ${esc(p.name)}? <button class="yes" id="outP">Sí, quitar</button> <button id="keepP">No</button>`);on('#keepP',()=>chips());
    on('#outP',()=>{P.delete(p.pid);p.conn?.send({k:'wait',h:'Saliste de la sala',p:'Recarga la página para volver a entrar.',id:'out',bye:1});chips()})})};
setInterval(()=>{if(!$('#home').hidden&&!$('#chips span'))chips()},4000);

const ticks=(ps,done)=>`<div class="ticks">${ps.map(p=>`<span class="${done(p)?'ok':''}">${esc(p.name)}</span>`).join('')}</div>`;
const again=(html,f,extra='')=>{busy=false;show(`${html}<div class="row"><button id="again">Otra partida</button>${extra}</div>`);on('#again',f)};

/* Papa caliente: the bomb jumps between phones */
function papa(ps){
  let L=ps.map(p=>({p,v:3})),last=null,prev=null;
  const lives=()=>`<div class="lives">${L.map(x=>`<span class="${x.v?'':'out'}">${esc(x.p.name)} <i>${'♥'.repeat(x.v)}</i></span>`).join('')}</div>`;
  const ready=()=>{act=null;busy=L.some(x=>x.v<3);let c=cats();all(ps,LOOK('Papa caliente','Si te llega la papa, di algo de la categoría en voz alta y pásala.'));
    show(`<p>La papa salta de teléfono en teléfono. Di algo de la categoría en voz alta y pásala.</p><h2 id="cat">${c}</h2>${bombSvg}<div class="row"><button id="go">Encender la mecha</button><button class="alt" id="other">Otra categoría</button>${prev?'<button class="alt" id="undo">Devolver la vida</button>':''}</div>${lives()}`);
    on('#other',()=>{c=cats();$('#cat').textContent=c});on('#go',()=>run(c));if(prev)on('#undo',()=>{prev.v++;prev=null;ready()})};
  const run=c=>{busy=true;const A=L.filter(x=>x.v);let h=A.find(x=>x===last)||pick(A),from=null,since=0;
    show(`<h2 style="font-size:clamp(23px,4vw,34px)">${c}</h2>${bombSvg}<p>La tiene</p><h2 id="who" style="font-size:clamp(52px,11vw,100px)"></h2><button class="alt" id="skip">Pasarla desde aquí</button>`);
    const give=x=>{h=x;since=Date.now();$('#who').textContent=x.p.name;A.forEach(y=>send(y.p,y===x?{k:'papa',cat:c}:{k:'papa',cat:c,who:x.p.name}))};
    const pass=()=>{if(Date.now()-since<700)return;let o=A.filter(x=>x!==h&&alive(x.p));if(!o.length)return;if(o.length>1)o=o.filter(x=>x!==from);from=h;beep(500,.08,'triangle');give(pick(o))};
    act=(p,m)=>{if(m.a==='pass'&&h.p===p)pass()};on('#skip',pass);give(h);
    const total=20e3+rnd(30e3),t0=now();
    const tick=()=>{const e=now()-t0,f=e/total;if(f>=1)return boom(h);if(!alive(h.p))pass(); /* whoever left can't keep the bomb */ beep(f>.75?1100:800,.05,'square',.18);$('#bomb').animate?.([{scale:1},{scale:1.07},{scale:1}],140);later(tick,Math.min(900-680*f,total-e+5))};tick()};
  const boom=h=>{act=null;boomSound();h.v--;last=h.v?h:null;prev=h;all(ps,p=>p===h.p?{k:'boom',v:h.v}:LOOK('¡PUM!',`Le explotó a ${h.p.name}.`));
    $('#play').classList.add('boom');setTimeout(()=>$('#play').classList.remove('boom'),700);
    const r=L.filter(x=>x.v);show(`<h2 style="font-size:clamp(60px,14vw,120px)">¡PUM!</h2><p>Le explotó a</p><h2>${esc(h.p.name)}</h2>${lives()}<button id="go">Seguir</button>`);
    on('#go',()=>r.length>1?ready():(win(),all(ps,p=>p===r[0].p?LOOK('¡Ganaste!','Hoy no lavas los platos.'):LOOK(`Ganó ${r[0].p.name}`)),again(`<h2>¡Gana ${esc(r[0].p.name)}!</h2><p>Queda oficialmente libre de lavar los platos.</p>`,()=>start(0))))};
  ready()}

/* Tómbola: every phone has a 3 x 5 card */
function tombola(ps){
  const out=[],near=new Set();let auto=false,voice=true,line=null;
  ps.forEach(p=>{const n=shuffle([...Array(90)].map((_,i)=>i+1)).slice(0,15).sort((a,b)=>a-b);p.card=[0,1,2].map(r=>[0,1,2,3,4].map(c=>n[c*3+r]));p.marks=[]});
  const bag=shuffle([...new Set(ps.flatMap(p=>p.card.flat()))]); // only numbers somebody has: about a third fewer draws
  const view=(p,msg)=>({k:'tomb',card:p.card,marks:p.marks,last:out.at(-1)||0,line:!!line,msg});
  show(`<div id="tb"><div><div id="ball" class="big">?</div><p id="say">Cada teléfono tiene su cartón.</p></div><div id="board">${[...Array(90)].map((_,i)=>`<span${bag.includes(i+1)?'':' class="no"'}>${i+1}</span>`).join('')}</div></div>
  <div class="row"><button id="draw">Sacar número</button><button class="alt" id="auto">Automático: no</button><button class="alt" id="voice">Voz: sí</button></div><p id="info">Completa una fila para cantar línea, o los 15 números para la tómbola. Los números apagados no los tiene nadie.</p>`);
  const cells=$('#board').children;all(ps,p=>view(p));
  const draw=()=>{if(!bag.length)return;busy=true;const n=bag.pop();if(out.length)cells[out.at(-1)-1].className='on';out.push(n);cells[n-1].className='last';$('#ball').textContent=n;$('#say').textContent=sayings[n-1];beep(660,.2,'triangle');all(ps,p=>view(p));
    const nw=ps.filter(p=>!near.has(p)&&p.card.flat().filter(y=>!out.includes(y)).length===1&&near.add(p));if(nw.length){$('#info').textContent=`¡Atención! A ${nw.map(p=>p.name).join(' y a ')} le falta un solo número.`;beep(990,.3,'triangle')}
    if(voice)try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(n+'. '+sayings[n-1]);u.lang='es-ES';speechSynthesis.speak(u)}catch{}
    if(!bag.length)$('#draw').disabled=true};
  const loop=()=>{clear();if(auto&&bag.length)later(()=>{draw();loop()},6000)};
  on('#draw',()=>{draw();loop()});on('#auto',()=>{auto=!auto;$('#auto').textContent='Automático: '+(auto?'sí':'no');if(auto)draw();loop()});
  on('#voice',()=>{voice=!voice;$('#voice').textContent='Voz: '+(voice?'sí':'no');if(!voice)try{speechSynthesis.cancel()}catch{}});
  act=(p,m)=>{if(!ps.includes(p))return;const got=n=>p.marks.includes(n)&&out.includes(n);
    if(m.a==='mark'){if(p.card.flat().includes(m.n)&&!p.marks.includes(m.n)){if(out.includes(m.n)){p.marks.push(m.n);send(p,view(p))}else send(p,view(p,`El ${m.n} todavía no ha salido.`))}}
    else if(m.a==='line'){if(line)return;if(p.card.some(r=>r.every(got))){line=p;win();$('#info').textContent=`¡Línea de ${p.name}! Ahora, por la tómbola.`;all(ps,q=>view(q,q===p?'¡Línea! Bien cantada.':`${p.name} cantó línea.`))}else send(p,view(p,'Todavía no tienes una fila completa.'))}
    else if(m.a==='full'){if(p.card.flat().every(got)){act=null;clear();win();all(ps,q=>LOOK(q===p?'¡Ganaste la tómbola!':`Ganó ${p.name}`));again(`<h2>¡Tómbola de ${esc(p.name)}!</h2><p>Con ${out.length} números cantados.${line?` La línea fue de ${esc(line.name)}.`:''}</p>`,()=>start(1))}else send(p,view(p,'Todavía te faltan números.'))}}}

/* Teléfono dibujado: everybody works at once, each on a different chain */
const okDraw=d=>Array.isArray(d)?d.slice(0,400).filter(s=>s&&Array.isArray(s.p)&&s.p.length>1).map(s=>({c:s.c|0,...s.w===1&&{w:1},p:s.p.slice(0,4000).map(n=>Math.max(0,Math.min(1000,+n||0)))})):[];
function telefono(ps,easy){
  if(easy===undefined){busy=false;all(ps,LOOK());show(`<h2>Teléfono dibujado</h2><p>Cada quien empieza una cadena. Todos dibujan y adivinan a la vez, y al final vemos en qué se convirtió cada frase.</p><div class="row"><button id="no">Frases normales</button><button class="alt" id="ez">Frases fáciles, para niños</button></div>`);on('#no',()=>telefono(ps,false));on('#ez',()=>telefono(ps,true));return}
  const n=ps.length,R=Math.min(n,6),ch=ps.map(()=>({t:(easy?easyPhrases:phrases)(),s:[]}));let r=0;
  const round=()=>{busy=true;const dr=r%2===0,sec=dr?75:60,of=i=>ch[(i-r+n*r)%n],done=new Set();
    ps.forEach((p,i)=>{const c=of(i),l=c.s.at(-1);send(p,dr?{k:'draw',t:l?l.t:c.t,r,sec}:{k:'guess',d:l.d,r,sec})});
    show(`<h2>${dr?'Todos dibujan':'Todos adivinan'}</h2><p>Ronda ${r+1} de ${R}</p><h2 id="clk" style="font-size:clamp(70px,16vw,140px)">${sec}</h2><div id="tk"></div>`);
    const tk=()=>$('#tk').innerHTML=ticks(ps,p=>done.has(p));tk();
    const next=()=>{act=null;clear();ps.forEach((p,i)=>{const c=of(i);if(c.s.length===r)c.s.push(dr?{n:p.name,d:[]}:{n:p.name,t:'(Se fue a servirse más comida)'})});r++;r<R?round():replay()};
    act=(p,m)=>{const i=ps.indexOf(p);if(i<0||m.a!=='done'||m.r!==r||done.has(p))return;of(i).s.push(dr?{n:p.name,d:okDraw(m.d)}:{n:p.name,t:String(m.t||'').trim().slice(0,60)||'(Ni idea)'});done.add(p);send(p,LOOK('¡Listo!','Esperando a los demás.'));tk();if(done.size===n)next()};
    let left=sec;const t=()=>{left--;$('#clk').textContent=Math.max(0,left);if(left<=5&&left>0)beep(900,.06);left<=-5?next():later(t,1000)};later(t,1000)};
  const replay=()=>{all(ps,LOOK('¡A ver qué pasó!','Miren la pantalla grande.'));let c=0,k=-1;ch.forEach(x=>x.s.forEach(l=>{if(l.d?.length)D.push({n:l.n,d:l.d,l,x})}));
    const step=()=>{const x=ch[c],l=x.s[k],end=k===x.s.length-1,fin=end&&c===n-1;
      show(k<0?`<p>Cadena ${c+1} de ${n}. La frase original era</p><h2>${esc(x.t)}</h2><button id="go">Ver qué pasó</button>`:`<p>${esc(l.n)} ${l.d?'dibujó':'vio'}</p>${l.d?'<canvas id="cv"></canvas>':`<h2>${esc(l.t)}</h2>`}${end?`<p>Todo empezó con: <b>${esc(x.t)}</b></p>`:''}<div class="row"><button class="alt" id="pv">Atrás</button>${end?'<button class="alt" id="sh">Compartir la cadena</button>':''}<button id="go">${fin?(D.length>1?'Votar el mejor dibujo':'Otra partida'):end?'Siguiente cadena':'Siguiente'}</button></div>`);
      if(l?.d)paint($('#cv'),l.d);if(end){win();busy=!fin;shareBtn('#sh',x.t,x.s)}
      if(k>=0)on('#pv',()=>{k--;step()});on('#go',()=>{if(fin)return D.length>1?best():start(2);if(end){c++;k=-1}else k++;step()})};step()};
  // Everyone votes from their phone for the best drawing of the night, not their own; ties share the crown
  const D=[],best=()=>{busy=true;const V=new Map(),q='¿Cuál es el mejor dibujo?';
    ps.forEach(p=>send(p,{k:'vote',q,o:D.map((g,i)=>[i,`${i+1} · ${g.n}`]).filter(([i])=>D[i].n!==p.name)}));
    show(`<h2>${q}</h2><p>Cada quien vota desde su teléfono. El suyo no cuenta.</p>${gallery(D)}<div id="tk"></div><button class="alt" id="go">Cerrar la votación</button>`);galPaint(D);
    const tk=()=>$('#tk').innerHTML=ticks(ps,p=>V.has(p));tk();on('#go',()=>V.size&&count());
    act=(p,m)=>{if(m.a!=='vote'||!ps.includes(p)||V.has(p)||!D[m.i]||D[m.i].n===p.name)return;V.set(p,m.i);send(p,LOOK('Voto guardado','Esperando a los demás.'));tk();if(V.size===ps.length)count()};
    const count=()=>{act=null;busy=false;const N=D.map(()=>0);V.forEach(i=>N[i]++);const mx=Math.max(...N),top=D.filter((g,i)=>N[i]===mx);top.forEach(g=>g.best=g.l.best=true);win();
      all(ps,LOOK('👑 '+top.map(g=>g.n).join(' y '),'¡La mejor obra!'));
      show(`<h2>👑 ¡La mejor obra!</h2>${gallery(top,0,0)}<div class="row"><button class="alt" id="sh">Compartir la cadena</button><button id="go">Otra partida</button></div>`);galPaint(top);
      shareBtn('#sh',top[0].x.t,top[0].x.s);on('#go',()=>start(2))}};
  round()}

/* Secret vote from the phones. Ties vote again. done(index of the most voted, tally html) */
function ballot(ps,q,done){clear();beep(500,.5);const V=new Map();ps.forEach((p,i)=>send(p,{k:'vote',q,o:ps.map((x,j)=>[j,x.name]).filter(x=>x[0]!==i)}));
  show(`<h2>¡A votar!</h2><p>Cada quien vota en secreto desde su teléfono.</p><div id="tk"></div><button class="alt" id="go">Cerrar la votación</button>`);
  const tk=()=>$('#tk').innerHTML=ticks(ps,p=>V.has(p));tk();on('#go',()=>V.size&&count());
  act=(p,m)=>{if(m.a!=='vote'||!ps.includes(p)||V.has(p)||!ps[m.i]||ps[m.i]===p)return;V.set(p,m.i);send(p,LOOK('Voto guardado','Esperando a los demás.'));tk();if(V.size===ps.length)count()};
  const count=()=>{act=null;const N=ps.map(()=>0);V.forEach(i=>N[i]++);const mx=Math.max(...N),top=N.flatMap((x,i)=>x===mx?[i]:[]);
    const tally=`<div class="ticks">${N.map((x,i)=>[x,i]).filter(x=>x[0]).sort((a,b)=>b[0]-a[0]).map(([x,i])=>`<span>${esc(ps[i].name)}: ${x}</span>`).join('')}</div>`;
    if(top.length>1){all(ps,LOOK('¡Empate!'));show(`<h2>¡Empate!</h2>${tally}<p>Discutan un poco más y voten otra vez.</p><button id="go">Votar otra vez</button>`);return on('#go',()=>ballot(ps,q,done))}
    done(top[0],tally)}}

/* La última hallaca */
function hallaca(ps){
  const D=deal(ps.map(p=>p.name)),art='<svg viewBox="-70 -90 140 130" style="width:min(40vw,210px)" aria-hidden="true"><use href="#hallaca"/><use href="#gorro" y="-28"/></svg>';busy=true;
  D.forEach((d,i)=>send(ps[i],{k:'hal',thief:!!d.thief,al:d.al,w:d.w,s:d.s,clue:d.clue}));
  let left=300;
  show(`${art}<h2>¿Quién se comió la última hallaca?</h2><h2 id="clk" style="font-size:clamp(60px,13vw,110px)">5:00</h2><p>Miren su secreto en el teléfono y pregunten: ¿dónde estabas? ¿Qué llevabas? ¿A qué olías? ¿Qué viste? <b>Solo el culpable puede mentir</b>, y es el único que coincide con las dos pistas de la cocina.</p><button id="go">Votar ya</button>`);
  const t=()=>{left--;$('#clk').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');if(left<=5)beep(900,.08);left?later(t,1000):vote()};later(t,1000);
  const vote=()=>ballot(ps,'¿Quién fue?',(top,tally)=>{
      const z=D.findIndex(d=>d.thief),ok=top===z,T=D[z];win();all(ps,p=>LOOK(ok?`¡Atrapado! Fue ${T.n}`:`¡Se escapó! Fue ${T.n}`));
      again(`${art}<h2>${ok?'¡Atrapado!':'¡Se escapó!'} Fue ${esc(T.n)}</h2>${tally}<p>${ok?'La familia gana. El culpable lava los platos.':`${esc(ps[top].name)} era inocente y merece una disculpa.`}</p><p>El ladrón llevaba ${T.w} y olía ${T.s}.</p>`,()=>start(3))});
  on('#go',vote)}

/* Trineos: phones judge their own taps, so lag on the wifi is fair to everyone */
function trineos(ps){
  busy=true;// Eases with time: shorter, rarer, cheaper ice; after 30 s no ice and taps count double
  const G=80,EASE=30e3,pos=ps.map(()=>0),col=i=>LANES[i%LANES.length];let go=false,over=false,sprint=false,t0=0,cap=8,loss=[];
  show(`<div id="track" style="grid-template-rows:minmax(0,1fr)"><div id="snow"><div id="sig" class="big"></div>${ps.map((p,i)=>`<div class="lane"><span class="lname">${esc(p.name)}</span>${sledSvg(col(i))}</div>`).join('')}</div></div>`);
  const sig=$('#sig'),snow=$('#snow'),sl=[...snow.querySelectorAll('.lane svg')],st=s=>ps.forEach((p,i)=>send(p,{k:'sled',c:col(i),st:s}));st('ready');
  act=(p,m)=>{const i=ps.indexOf(p);if(i<0||m.a!=='t'||!go||over||heldAt)return; /* taps sent while the exit box is open don't count */const g=Math.min(8,Math.max(0,m.g|0)),b=Math.min(8,Math.max(0,m.b|0));const l=Math.min(2*b,Math.max(0,cap-(loss[i]||0)));loss[i]=(loss[i]||0)+l;pos[i]=Math.max(0,pos[i]+g*(sprint?2:1)-l);if(l)beep(140,.1,'sawtooth',.15);
    sl[i].style.left=`calc((100% - 20px - ${sl[i].clientWidth}px) * ${Math.min(1,pos[i]/G)})`;
    if(pos[i]>=G){over=true;clear();win();act=null;snow.className='';sig.textContent=`¡Gana ${p.name}!`;all(ps,q=>LOOK(q===p?'¡Ganaste!':`Ganó ${p.name}`));later(()=>again(`<div style="width:min(60vw,300px)">${sledSvg(col(i))}</div><h2>¡Gana ${esc(p.name)}!</h2>`,()=>start(4)),2200)}};
  const ease=()=>Math.min(1,(now()-t0)/EASE);
  const cycle=()=>later(()=>{const f=ease();if(f===1){sprint=true;sig.textContent='¡SPRINT! Vale doble';snow.className='sprint';win();st('sprint');return}
    cap=f<.5?8:4;loss=[];sig.textContent='¡HIELO!';snow.className='ice';beep(220,.4,'square',.2);st('ice');later(()=>{snow.className='';sig.textContent='';beep(880,.2);st('go');cycle()},2300-800*f+rnd(400))},3000+1500*ease()+rnd(1500));
  const count=c=>{sig.textContent=c||'¡YA!';beep(c?500:1000,.25,'triangle');if(c)return later(()=>count(c-1),900);go=true;t0=now();st('go');later(()=>{if(sig.textContent==='¡YA!')sig.textContent=''},600);cycle()};count(3)}

/* En la frente: one phone on the forehead, the word on everybody else's */
function frente(ps){
  let t=0,next;const pts=ps.map(()=>0);busy=false;all(ps,LOOK('En la frente','Elijan las palabras en la pantalla grande.'));
  show(`${huSvg.replace('<svg','<svg style="width:min(46vw,210px)"')}<h2>¿Qué palabras quieren?</h2><div class="names">${HUKEYS.map((k,i)=>`<button data-d="${i}">${k}</button>`).join('')}</div>`);
  stage.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{next=huDeck(+b.dataset.d);turn()});
  const step=()=>{++t<ps.length?turn():rank()};
  const turn=()=>{busy=true;const p=ps[t];all(ps,q=>q===p?{k:'hu',st:'ready'}:LOOK(`Le toca a ${p.name}`,'Prepárate para dar pistas.'));
    show(`<p>Le toca a</p><h2 style="font-size:clamp(46px,10vw,84px)">${esc(p.name)}</h2><p>Ponte el teléfono en la frente. Los demás ven la palabra en el suyo y te dan pistas sin decirla.</p><div class="row"><button id="go">Empezar</button><button class="alt" id="sk">Saltar turno</button></div>`);
    act=(q,m)=>{if(q===p&&m.a==='huGo')play(p)};on('#go',()=>play(p));on('#sk',step)};
  const play=p=>{const W=[];let w=null,end=0;act=null;const push=()=>all(ps,q=>q===p?{k:'hu',st:'w',w,n:W.length}:{k:'huw',w,who:p.name});
    show(`<h2>${esc(p.name)}</h2><h2 id="clk" style="font-size:clamp(90px,22vw,190px)">60</h2><p id="sc">0 aciertos</p>`);
    const count=c=>{if(c){send(p,{k:'hu',st:'c',w:String(c)});$('#clk').textContent=c;beep(500,.2,'triangle');return later(()=>count(c-1),900)}beep(1000,.3,'triangle');w=next();push();end=now()+60e3;tick();
      act=(q,m)=>{if(q!==p||m.a!=='hu'||m.n!==W.length)return;W.push({w,ok:!!m.ok});beep(m.ok?880:260,.18,'triangle');const g=W.filter(x=>x.ok).length;$('#sc').textContent=g===1?'1 acierto':g+' aciertos';w=next();push()}};
    let last=61;const tick=()=>{const l=Math.ceil((end-now())/1000);if(l<=0)return done(p,W);if(l!==last){last=l;$('#clk').textContent=l;if(l<=5)beep(900,.08)}later(tick,150)};count(3)};
  const done=(p,W)=>{act=null;boomSound();all(ps,LOOK('¡Tiempo!','Miren la pantalla grande.'));const r=()=>{pts[t]=W.filter(x=>x.ok).length;const n=ps[t+1];show(`<h2>${esc(p.name)}: ${pts[t]}</h2>${huList(W)}<button id="go">${n?`Sigue ${esc(n.name)}`:'Ver quién ganó'}</button>`);
      stage.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{W[b.dataset.w].ok=!W[b.dataset.w].ok;r()});on('#go',step)};r()};
  const rank=()=>{act=null;win();const R=ps.map((p,i)=>[p.name,pts[i]]).sort((a,b)=>b[1]-a[1]);all(ps,LOOK(`Ganó ${R[0][0]}`));again(huRank(R),()=>start(5))}}

/* El impostor */
const impNext=fresh('im',IMPW,x=>x[1]);let impWas=false; // anyone can start, but never the impostor two rounds in a row
function impostor(ps){
  busy=true;const[c,w]=impNext(),x=rnd(ps.length),r0=rnd(ps.length),st=impWas&&r0===x?(x+1+rnd(ps.length-1))%ps.length:r0,N=ps[x].name;ps.forEach((p,i)=>send(p,i===x?{k:'imp',imp:true,c,h:HINT[w]}:{k:'imp',c,w}));
  impWas=st===x;show(`${impSvg.replace('<svg','<svg style="width:min(40vw,190px)"')}<h2>¿Quién es el impostor?</h2><p>Miren su palabra en el teléfono. Todos tienen la misma, menos uno.</p>${impRules(ps[st].name)}<button id="go">Votar</button>`);
  on('#go',()=>ballot(ps,'¿Quién es el impostor?',(top,tally)=>{if(top!==x)return end(false,`${esc(ps[top].name)} era inocente. El impostor era ${esc(N)}.`,tally);
    win();all(ps,p=>LOOK(p===ps[x]?'¡Te atraparon!':`¡Atrapado! Era ${N}`,p===ps[x]?'Si adivinas la palabra en voz alta, ganas tú.':'Que intente adivinar la palabra.'));
    show(`<h2>¡Atrapado! Era ${esc(N)}</h2>${tally}<p>Última oportunidad: si ${esc(N)} adivina la palabra, se roba la victoria.</p><div class="row"><button id="yes2">La adivinó</button><button id="no2">No la adivinó</button></div>`);
    on('#yes2',()=>end(false,`${esc(N)} adivinó la palabra y se robó la victoria.`,''));on('#no2',()=>end(true,`Atraparon a ${esc(N)}.`,''))}));
  const end=(ok,m,tally)=>{win();all(ps,LOOK(ok?'¡Gana la familia!':`¡Gana el impostor, ${N}!`,`La palabra era: ${w}`));again(`<h2>${ok?'¡Gana la familia!':'¡Gana el impostor!'}</h2>${tally}<p>${m}</p><p>La palabra era</p><h2>${w}</h2>`,()=>start(6))}}

/* Salva el árbol: everybody on the big screen, each phone is a joystick */
function arbol(ps){
  const sel=new Map(),free=ps.length>Object.keys(ARB.CH).length;busy=true;
  const taken=()=>free?{}:Object.fromEntries([...sel.values()].map(k=>[k,1])),views=()=>all(ps,p=>({k:'cast',taken:taken(),mine:sel.get(p)}));
  const lobby=()=>{views();show(`${treeSvg.replace('<svg','<svg style="width:min(34vw,170px)"')}<h2>Salva el árbol</h2><p>Elijan su personaje en el teléfono. Hay que espantar a los animales a chancletazos y aguantar ${ARB.LAST} oleadas, unos 4 minutos.</p>${ARB.levels()}<div id="tk"></div><button id="go">¡A jugar!</button><p class="note">Quien no elija, recibe uno al azar.</p>`);tk();ARB.bindLevels();on('#go',go);
    act=(p,m)=>{if(m.a!=='ch'||!ps.includes(p)||!Object.hasOwn(ARB.CH,m.c)||(taken()[m.c]&&sel.get(p)!==m.c))return;sel.set(p,m.c);views();tk()}};
  const tk=()=>$('#tk').innerHTML=`<div class="ticks">${ps.map(p=>`<span class="${sel.has(p)?'ok':''}">${esc(p.name)}${sel.has(p)?': '+ARB.CH[sel.get(p)].n:''}</span>`).join('')}</div>`;
  const go=()=>{const rest=shuffle(Object.keys(ARB.CH));ps.forEach(p=>{if(!sel.has(p))sel.set(p,rest.find(k=>!taken()[k])||pick(rest))});busy=true;
    show('<div id="arb"><canvas id="ac"></canvas></div>');const g=ARB.run($('#ac'),ps.map(p=>({name:p.name,ch:sel.get(p)})),beep,end,yell);
    all(ps,p=>({k:'ctl',ch:sel.get(p)}));act=(p,m)=>{const i=ps.indexOf(p);if(i<0)return;if(m.a==='j')g.input(i,+m.x||0,+m.y||0);else if(m.a==='b'){g.act(i);g.P[i].hold=true}else if(m.a==='u')g.P[i].hold=false};
    const old=[];let n=0;const tell=()=>{n++;ps.forEach((p,i)=>{const s={...ARB.stat(g.P[i]),h:g.P[i].hits},j=JSON.stringify(s);if((j!==old[i]||n%20===0)&&p.conn?.open){old[i]=j;p.conn.send({k:'am',...s})}});later(tell,100)};tell();
    const idle=()=>{ps.forEach((p,i)=>{if(!alive(p)){g.input(i,0,0);g.P[i].hold=false}});later(idle,1000)};idle()};
  const end=r=>{act=null;all(ps,LOOK(r.win?'¡Navidad salvada!':'¡Se cayó el árbol!','Miren la pantalla grande.'));const L=[...r.P].sort((a,b)=>b.hits-a.hits);
    again(`<h2>${r.win?'¡Navidad salvada!':`Llegaron a la oleada ${r.wave}`}</h2><p>Entre todos sumaron ${r.score} puntos.</p><div class="names">${ARB.awards(r.P).map(([a,p])=>`<div class="aw"><small>${a}</small><b>${esc(p.name)}</b></div>`).join('')}</div><div class="ticks">${L.map(p=>`<span>${esc(p.name)} (${ARB.CH[p.ch].n}): ${p.hits}</span>`).join('')}</div>`,go,'<button class="alt" id="ch">Cambiar personajes</button>');on('#ch',()=>start(7))};
  lobby()}

/* Menu */
const ARTS=["<svg viewBox=\"0 0 200 110\" aria-hidden=\"true\"><circle cx=\"60\" cy=\"66\" r=\"40\" fill=\"#0d8a83\"/><circle cx=\"60\" cy=\"62\" r=\"25\" fill=\"#fff4dc\"/><circle cx=\"138\" cy=\"60\" r=\"46\" fill=\"#d9263e\"/><circle cx=\"138\" cy=\"56\" r=\"29\" fill=\"#fff4dc\"/><g font-family=\"Lilita One,sans-serif\" text-anchor=\"middle\" fill=\"#1a1440\"><text x=\"60\" y=\"71\" font-size=\"26\">22</text><text x=\"138\" y=\"67\" font-size=\"31\">90</text></g></svg>", "<svg viewBox=\"0 0 200 110\" aria-hidden=\"true\"><rect x=\"38\" y=\"6\" width=\"104\" height=\"98\" rx=\"12\" fill=\"#fff4dc\"/><path d=\"M58 82Q62 40 90 46T118 32\" fill=\"none\" stroke=\"#d9263e\" stroke-width=\"7\" stroke-linecap=\"round\"/><circle cx=\"72\" cy=\"34\" r=\"10\" fill=\"#ffc436\"/><g transform=\"rotate(35 140 60)\"><rect x=\"130\" y=\"10\" width=\"20\" height=\"66\" fill=\"#ffc436\"/><rect x=\"140\" y=\"10\" width=\"10\" height=\"66\" fill=\"#e39b12\"/><path d=\"M130 76h20l-10 22z\" fill=\"#fff4dc\"/><path d=\"M136 89h8l-4 9z\" fill=\"#1a1440\"/><rect x=\"130\" y=\"2\" width=\"20\" height=\"12\" rx=\"4\" fill=\"#ff7452\"/></g></svg>", "<svg viewBox=\"-80 -75 160 115\" aria-hidden=\"true\"><use href=\"#hallaca\"/><use href=\"#gorro\" y=\"-26\"/></svg>"];
const GAMES=[['Papa caliente','La bomba salta entre teléfonos. Desde 2.','#d9263e','#fff',papa,2,bombSvg.replace('id="bomb"','')],['Tómbola','Un cartón en cada teléfono. Desde 2.','#ffc436','#1a1440',tombola,2,ARTS[0]],['Teléfono dibujado','Todos dibujan y adivinan a la vez. Desde 3.','#0d8a83','#fff',telefono,3,ARTS[1]],['La última hallaca','Roles y votos secretos. Desde 4.','#7b2f7f','#fff',hallaca,4,ARTS[2]],['Trineos','Toca rápido y cuidado con el hielo. Desde 2.','#ff7452','#1a1440',trineos,2,sledSvg('#d9263e')],['En la frente','Los demás te dan pistas. Desde 2.','#1f5fbf','#fff',frente,2,huSvg],['El impostor','Uno no sabe la palabra. Desde 3.','#b02a78','#fff',impostor,3,impSvg],['Salva el árbol','Todos contra las iguanas. Desde 1.','#1f6b3d','#fff',arbol,1,treeSvg]];
$('#games').innerHTML=GAMES.map(([t,d,b,c,,,s],i)=>`<button data-g="${i}" style="background:${b};color:${c}">${s}<b>${t}</b><span>${d}</span><em></em></button>`).join('');
const home=msg=>{act=null;busy=false;hold(false);show('');try{speechSynthesis.cancel()}catch{}$('#play').hidden=true;$('#home').hidden=false;$('#exit').hidden=true;P.forEach(p=>send(p,{...WAIT}));chips(msg)};
function start(i){const g=GAMES[i],ps=online();wake();awake();act=null;
  if(ps.length<g[5])return home(`${g[0]} necesita al menos ${g[5]} teléfonos conectados.`);
  P.forEach(p=>{if(!ps.includes(p))p.view={...LOOK('Partida en curso','Entras en la próxima.'),id:'late'+Date.now()}});
  $('#home').hidden=true;$('#play').hidden=false;$('#ttl').textContent=g[0];$('#play').style.background=i===1||i===4?'#141b4d':g[2];g[4](shuffle(ps))}
document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>start(+b.dataset.g));
on('#back',()=>{if(busy){$('#exit').hidden=false;hold(true)}else home()});on('#yes',()=>home());on('#no',()=>{$('#exit').hidden=true;hold(false)});
$('#codeForm').onsubmit=e=>{e.preventDefault();const c=$('#codeIn').value.trim().toUpperCase();if(/^[A-Z]{4}$/.test(c)){const u=new URL(location.href);u.searchParams.set('s',c);location.href=u.href}};
chips();room();
}
