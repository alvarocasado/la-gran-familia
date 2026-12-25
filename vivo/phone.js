// A phone: joins the room in ?s=CODE, draws whatever view the host sends, reports taps.
if(Q.get('s')){
document.body.classList.add('phone');$('#home').hidden=true;$('#play').hidden=false;
const S=Q.get('s').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}};
let pid=store('lgf-pid');if(!pid){pid=Math.random().toString(36).slice(2)+Date.now().toString(36);store('lgf-pid',pid)}
let name,peer,conn,heard=0,cur=null,q=[],bye=false,tries=0,fails=0,hits=0;
const net=t=>{$('#net').hidden=!t;$('#net').textContent=t||''};
const tell=m=>{if(conn?.open)conn.send(m);else if(!'tjbu'.includes(m.a))q.push(m)};
function connect(){
  if(bye)return;peer?.destroy();heard=Date.now();const p=peer=new Peer(peerOpts);
  p.on('open',()=>{if(p!==peer)return;const c=conn=p.connect(ROOM+S,{reliable:true});
    c.on('open',()=>{c.send({a:'join',pid,name});q.splice(0).forEach(m=>c.send(m))});
    c.on('data',m=>{if(p!==peer)return;heard=Date.now();tries=0;net('');if(m.k==='you')name=m.name;else if(m.k==='am'){if(cur?.k==='ctl'){ARB.status(cur.ch,m);if(m.h>hits){beep(880,.08,'triangle',.25);navigator.vibrate?.(25)}hits=m.h}}else if(m.k!=='pong')view(m)})});
  p.on('error',e=>{if(p===peer&&e.type==='peer-unavailable'&&++tries>1)net(`No encuentro la sala ${S}. ¿Está abierta en la pantalla grande?`)});
}
const beat=()=>{if(!name||bye)return;if(conn?.open)conn.send({a:'ping'});if(Date.now()-heard>(cur?9000:15000)){ // a first connection can be slow, so give it longer
    if(!cur&&++fails===2)show('<h2>No logro conectar con el iPad</h2><p>Revisa que los dos estén en el mismo wifi y sin VPN. Sigo intentando.</p><p>Si no entra, usen el modo con código en la página principal.</p>');
    if($('#net').hidden)net('Reconectando…');connect()}};
setInterval(beat,2500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&name&&Date.now()-heard>4000)connect()});

const bg=c=>{$('#play').style.background=c||'#141b4d'};
let grace=0;
function view(v){
  if(v.id&&v.id===cur?.id)return;             // same screen after a reconnect: keep what the player was doing
  const was=cur;cur=v;if(v.bye)bye=true;
  if(v.k==='sled'&&was?.k==='sled'&&$('#tap'))return sled(v);
  if(v.k==='tomb'&&was?.k==='tomb'&&$('#cardT')&&String(was.card)===String(v.card)){ // same card: update in place so no tap gets lost
    $('#lastN').textContent=v.last||'–';stage.querySelectorAll('[data-n]').forEach(b=>b.className=v.marks.includes(+b.dataset.n)?'m':'');$('#msg').textContent=v.msg||'Toca tus números cuando salgan.';$('#ln').disabled=v.line;return}
  if(v.k==='cast'&&$('#cast'))return castSet(v);
  if(v.k==='hu'&&v.st!=='ready'&&$('#hu'))return huWord(v.w);
  ({wait,papa,boom,tomb,draw,guess,hal,vote,sled,hu,huw,imp,cast,ctl})[v.k]?.(v)}
const wait=v=>{bg();show(`<svg viewBox="-70 -90 140 130" style="width:190px" aria-hidden="true"><use href="#hallaca"/><use href="#gorro" y="-28"/></svg><h2>${esc(v.h)}</h2><p>${esc(v.p||'')}</p><p class="note">Juegas como ${esc(name)}</p>`)};
const papa=v=>{if(v.who){bg();show(`<p>${esc(v.cat)}</p><h2>La tiene ${esc(v.who)}</h2><p>Prepárate, puede llegarte a ti.</p>`);return}
  bg('#d9263e');beep(900,.2,'square',.3);navigator.vibrate?.(200);show(`<h2>${esc(v.cat)}</h2>${bombSvg}<p>Dilo en voz alta y pásala</p><button id="go" style="font-size:38px;min-height:110px;width:100%" disabled>¡Pásala!</button>`);later(()=>$('#go').disabled=false,750);on('#go',()=>{$('#go').disabled=true;tell({a:'pass'})})};
const boom=v=>{bg('#d9263e');boomSound();navigator.vibrate?.(600);show(`<h2 style="font-size:90px">¡PUM!</h2><p>${v.v?`Te ${v.v===1?'queda 1 vida':`quedan ${v.v} vidas`}.`:'Te quedaste sin vidas. Ahora te toca molestar a los demás.'}</p>`)};
const tomb=v=>{bg();show(`<p>Último número</p><h2 id="lastN" style="font-size:64px">${v.last||'–'}</h2><div id="cardT">${v.card.flat().map(n=>`<button data-n="${+n}" class="${v.marks.includes(n)?'m':''}">${+n}</button>`).join('')}</div><p id="msg" style="min-height:1.5em">${esc(v.msg||'Toca tus números cuando salgan.')}</p><div class="row"><button id="ln" ${v.line?'disabled':''}>¡Línea!</button><button id="fl">¡Tómbola!</button></div>`);
  stage.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>tell({a:'mark',n:+b.dataset.n}));on('#ln',()=>tell({a:'line'}));on('#fl',()=>tell({a:'full'}))};
const timed=(sec,done)=>{let l=sec;const t=()=>{l--;$('#s').textContent=l;l<=0?done():later(t,1000)};later(t,1000)};
const draw=v=>{bg('#0d8a83');const st=[];let c=0,s=null,id=null;
  show(`<h2 style="font-size:25px;max-width:30ch">Dibuja: ${esc(v.t)}</h2><canvas id="cv"></canvas><div class="row inks">${INKS.map((k,i)=>`<button data-c="${i}" class="${i?'':'sel'}" style="background:${k}" aria-label="Color ${i+1}"></button>`).join('')}</div><div class="row"><button class="alt" id="un">Borrar trazo</button><button id="ok">Listo <span id="s">${+v.sec}</span></button></div>`);
  const cv=$('#cv'),r=()=>paint(cv,st);r();
  const add=e=>{const b=cv.getBoundingClientRect(),x=Math.round((e.clientX-b.left)/b.width*1000),y=Math.round((e.clientY-b.top)/b.height*1000),n=s.p.length;if(!n||Math.hypot(x-s.p[n-2],y-s.p[n-1])>5)s.p.push(x,y)};
  cv.onpointerdown=e=>{if(id!==null)return;id=e.pointerId;try{cv.setPointerCapture(id)}catch{}s={c,p:[]};add(e);st.push(s);r()};
  cv.onpointermove=e=>{if(e.pointerId===id){add(e);r()}};cv.onpointerup=cv.onpointercancel=e=>{if(e.pointerId===id)id=null};
  stage.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{c=+b.dataset.c;$('.inks .sel').className='';b.className='sel'});on('#un',()=>{st.pop();r()});
  const done=()=>{clear();tell({a:'done',r:v.r,d:st});$('#ok').disabled=true};on('#ok',done);timed(v.sec,done)};
const guess=v=>{bg('#0d8a83');show(`<h2 style="font-size:28px">¿Qué es esto?</h2><canvas id="cv" style="width:min(100%,42vh)"></canvas><form id="gf" class="row"><input id="gi" maxlength="60" placeholder="Escribe lo que ves" aria-label="Qué ves en el dibujo" autocomplete="off"><button id="ok">Listo <span id="s">${+v.sec}</span></button></form>`);paint($('#cv'),v.d);
  const done=()=>{clear();tell({a:'done',r:v.r,t:$('#gi').value});$('#ok').disabled=true;document.activeElement.blur()};
  $('#gf').onsubmit=e=>{e.preventDefault();if($('#gi').value.trim())done();else $('#gi').focus()};timed(v.sec,done)};
const hal=v=>{bg('#7b2f7f');let open=false;const r=()=>{show(open?`<div class="card"><h3>${v.thief?'¡Fuiste tú! Te la comiste.':'Eres inocente'}</h3>${v.thief?`<p>Estabas en la cocina, con la hallaca en la mano. Puedes mentir en todo.</p><p><b>Tu coartada falsa:</b> ${esc(v.al)}.</p>`:`<p><b>Dónde estabas:</b> ${esc(v.al)}.</p>`}<p><b>Llevabas:</b> ${esc(v.w)}. <b>Olías</b> ${esc(v.s)}.</p><p><b>Tu pista:</b> ${esc(v.clue)}</p></div><button id="go">Ocultar</button>`:`<h2>Tu secreto</h2><p>Que nadie mire tu pantalla. Puedes verlo las veces que quieras.</p><button id="go">Ver mi secreto</button>`);on('#go',()=>{open=!open;r()})};r()};
const vote=v=>{bg('#7b2f7f');show(`<h2>${esc(v.q||'¿Quién fue?')}</h2><div class="names">${v.o.map(([i,n])=>`<button data-i="${+i}">${esc(n)}</button>`).join('')}</div>`);stage.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{stage.querySelectorAll('button').forEach(x=>x.disabled=true);tell({a:'vote',i:+b.dataset.i})})};
const hu=v=>{bg('#1f5fbf');if(v.st==='ready'){show(`<h2>¡Te toca!</h2><p>${huRules}</p><button id="go">¡Listo!</button>`);on('#go',()=>{$('#go').disabled=true;tell({a:'huGo'})});return}
  show(huHtml());huWord(v.w);let sent=-1;huPads(ok=>{if(cur.st!=='w'||cur.n===sent)return false;sent=cur.n;tell({a:'hu',ok,n:cur.n})})};
const huw=v=>{bg('#1f5fbf');show(`<p>Dale pistas a ${esc(v.who)} sin decir</p><div class="big" style="font-size:clamp(44px,13vw,90px)">${esc(v.w)}</div>`)};
const imp=v=>{bg('#b02a78');let open=false;const r=()=>{show(open?`${impHtml(v.imp,esc(v.c),esc(v.w||''),esc(v.h||''))}<button id="go">Ocultar</button>`:`<h2>Tu palabra secreta</h2><p>Que nadie mire tu pantalla.</p><button id="go">Ver mi palabra</button>`);on('#go',()=>{open=!open;r()})};r()};
const castSet=v=>stage.querySelectorAll('[data-c]').forEach(e=>{const k=e.dataset.c,t=v.taken[k]&&k!==v.mine;e.disabled=!!t;e.className=k===v.mine?'me':'';e.querySelector('span').textContent=t?'Ya elegido':ARB.CH[k].p});
const cast=v=>{bg('#1f6b3d');show(`<h2>¿Quién eres?</h2>${ARB.cards(v.taken,v.mine)}`);ARB.faces(stage);stage.querySelectorAll('[data-c]').forEach(e=>e.onclick=()=>tell({a:'ch',c:e.dataset.c}))};
const ctl=v=>{bg('#1f6b3d');show(`<div id="pad">${ARB.PAD(v.ch)}<p><b>${ARB.CH[v.ch].n}</b><br>${ARB.CH[v.ch].p}</p></div>`);let x=0,y=0,sx=0,sy=0;ARB.joy($('#joy'),(a,b)=>{x=Math.round(a*100)/100;y=Math.round(b*100)/100});
  const f=()=>{if(x!==sx||y!==sy){sx=x;sy=y;tell({a:'j',x,y})}later(f,45)};f();
  hits=0;ARB.hold($('#fire'),()=>{tell({a:'b'});$('#fire').animate?.([{scale:.88},{scale:1}],120)},()=>tell({a:'u'}))};
let g=0,b=0;
const sled=v=>{if(!$('#tap')){show('<button id="tap"></button>');g=b=0;
    $('#tap').onpointerdown=e=>{e.preventDefault();if(cur.st==='go'||cur.st==='sprint')g++;else if(cur.st==='ice'&&Date.now()>grace)b++};
    const flush=()=>{if(g||b){tell({a:'t',g,b});g=b=0}later(flush,90)};flush()}
  if(v.st==='ice')grace=Date.now()+700;$('#tap').style.background=v.st==='ice'?'#d9263e':v.st==='go'?'#0d8a83':v.st==='sprint'?'#c25a00':'#ffffff24';$('#tap').textContent={ready:'Prepárate…',go:'¡TOCA!',ice:'¡QUIETO!',sprint:'¡SPRINT!'}[v.st]};

show(`<svg viewBox="-70 -90 140 130" style="width:190px" aria-hidden="true"><use href="#hallaca"/><use href="#gorro" y="-28"/></svg><h2>¿Cómo te llamas?</h2><form id="nf" class="row"><input id="ni" maxlength="14" placeholder="Tu nombre" aria-label="Tu nombre" autocomplete="given-name"><button>Entrar</button></form><p class="note">Sala ${S}</p>`);bg();
$('#ni').value=store('lgf-name')||'';
$('#nf').onsubmit=e=>{e.preventDefault();const n=$('#ni').value.trim();if(!n)return $('#ni').focus();name=n;store('lgf-name',n);wake();awake();document.activeElement.blur();show('<h2>Entrando…</h2><p>Mantén esta pantalla abierta.</p>');connect()};
on('#back',()=>$('#exit').hidden=false);on('#no',()=>$('#exit').hidden=true);
on('#yes',()=>{bye=true;conn?.close();setTimeout(()=>location.href='../',150)});
}
