// Salva el árbol: co-op game. Engine (pure logic, also runs in node), drawing and joystick.
// Used by index.html (alone) and vivo/ (every phone is a joystick).
const ARB=(()=>{
const CH={
abuela:{n:'La abuela',sp:200,am:3,p:'Su chancleta persigue y no falla. Su grito congela a todos.',b:'¡Chancleta!'},
mama:{n:'La mamá',sp:225,am:1,p:'Chancla con efecto: golpea fuerte y siempre vuelve.',b:'¡Chancla!'},
papa:{n:'El papá',sp:62,am:3,p:'Casi no se levanta del sillón, pero lanza durísimo.',b:'¡Zapatazo!'},
tio:{n:'El tío borracho',sp:225,am:3,p:'Se tambalea y apunta mal, pero tumba a todos los de cerca.',b:'¡Va!'},
primo:{n:'El primo pesado',sp:310,am:2,p:'Rapidísimo. Se roba las chancletas de los demás.',b:'¡Chancleta!'},
suegra:{n:'La suegra',sp:150,am:0,p:'No lanza nada: su mirada basta. El gato ni se acerca.',b:'Mirada'},
nino:{n:'El niño',sp:290,am:3,p:'Se mete debajo del sofá y devuelve las chancletas perdidas.',b:'¡Chancleta!'},
perro:{n:'El perro',sp:300,am:0,p:'Persigue, ladra y devuelve chancletas.',b:'¡Guau!'},
cunado:{n:'El cuñado',sp:215,am:3,p:'Primero explica, luego lanza. Rebota en las paredes.',b:'Yo sé cómo'},
cunada:{n:'La cuñada',sp:225,am:2,p:'Graba para Instagram y los animales posan quietos.',b:'Grabar'}};
const LV=[{n:'Fácil',m:.72,s:.85,d:.6},{n:'Normal',m:1,s:1,d:1},{n:'Difícil',m:1.35,s:1.12,d:1.2}];
const GIFT={cafe:'¡Cafecito!',hallaca:'¡Hallaca! +15',oro:'¡Chancletas de oro!'};
const EN={iguana:{sp:62,hp:1,d:3,r:26,from:'top'},gato:{sp:112,hp:1,d:3,r:24,from:'left'},mapache:{sp:78,hp:2,d:4,r:28,from:'right'},pavo:{sp:96,hp:2,d:3,r:28,from:'right'},jefe:{sp:34,hp:9,d:8,r:62,from:'top'}};
const LAST=10,R=Math.random,hyp=Math.hypot,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

class Engine{
  constructor(ps,W=1200,H=800,fx=()=>{},lv=1){this.L=LV[lv]||LV[1];Object.assign(this,{W,H,fx,tree:100,wave:0,score:0,E:[],C:[],F:[],B:[],q:[],gap:0,rest:2.5,over:null,t:0,refund:[],G:[],cb:0,cbt:0,shake:0});
    this.T={x:W/2,y:H*.5,r:58};this.S={x:W/2-140,y:H*.8,w:280,h:84};
    this.P=ps.map((p,i)=>{const a=i/ps.length*6.28+1.2,c=CH[p.ch];return{i,name:p.name,ch:p.ch,c,x:p.ch==='papa'?W*.2:W/2+Math.cos(a)*190,y:p.ch==='papa'?H*.72:clamp(H*.5+Math.sin(a)*170,90,H*.74),dx:0,dy:0,f:-1.57,cd:0,ammo:c.am,pw:4,hits:0,shots:0,picks:0,steal:0,fast:0,gold:0,sw:0,hold:false,walk:0}})}
  input(i,x,y){const p=this.P[i],l=hyp(x,y);if(l>1){x/=l;y/=l}p.dx=x;p.dy=y;if(l>.15)p.f=Math.atan2(y,x)}
  say(p,s){this.B=this.B.filter(b=>b.p!==p);this.B.push({p,s,t:1.4})}
  live(){return this.E.filter(e=>e.s!=='flee')}
  aim(p,range){let b=null,s=1e9;for(const e of this.live()){const d=hyp(e.x-p.x,e.y-p.y)-EN[e.k].r;if(d>range)continue;let a=Math.abs(Math.atan2(e.y-p.y,e.x-p.x)-p.f)%6.283;if(a>3.1416)a=6.283-a;const v=d+a*110;if(v<s){s=v;b=e}}return b}
  hit(e,d,p,a){if(e.s==='flee')return;e.hp-=d;e.fl=.18;e.stun=Math.max(e.stun,.25);if(p)p.hits++;if(e.k!=='jefe'){e.x+=Math.cos(a)*22;e.y+=Math.sin(a)*22}
    if(e.hp<=0){e.s='flee';e.ice=e.stun=0;this.score+=e.k==='jefe'?10:1;this.cbt=2.4;this.cb++;if(this.cb%5===0){const b=this.cb/5;this.score+=b;this.F.push({x:this.W/2,y:this.H*.36,t:1.1,s:`¡Racha de ${this.cb}! +${b}`,z:40});this.fx('combo')}if(e.loot){this.give(e.loot);e.loot=null}this.drop(e);this.F.push({x:e.x,y:e.y,t:.6,s:e.k==='jefe'?'+10':'+1'});this.fx(e.k==='jefe'?'boss':'hit')}else this.fx('bonk')}
  drop(e){const n=e.k==='jefe'?2:R()<.12?1:0;for(let i=0;i<n;i++){const{T,S}=this;let x=clamp(e.x+(R()-.5)*90,60,this.W-60),y=clamp(e.y+(R()-.5)*60,150,this.H-50);
    if(hyp(x-T.x,y-T.y)<T.r+50){const a=Math.atan2(y-T.y,x-T.x);x=T.x+Math.cos(a)*(T.r+55);y=T.y+Math.sin(a)*(T.r+55)}if(x>S.x-40&&x<S.x+S.w+40&&y>S.y-40&&y<S.y+S.h+40)y=S.y-50;
    this.G.push({x,y,k:this.tree<55&&R()<.6?'hallaca':pick(['cafe','hallaca','oro','oro','cafe']),t:11})}}
  act(i){const p=this.P[i],k=p.ch;if(p.cd>0||this.over)return false;const big=p.gold>0?1.45:1,quick=p.fast>0?.55:1;p.sw=.22;
    const near=(r,f)=>this.live().filter(e=>hyp(e.x-p.x,e.y-p.y)<r+EN[e.k].r).forEach(e=>f(e,Math.atan2(e.y-p.y,e.x-p.x)));
    if(k==='suegra'){p.shots++;p.cd=.85*quick;const t=this.aim(p,350*big),a=t?Math.atan2(t.y-p.y,t.x-p.x):p.f;p.f=a;this.F.push({g:1,x:p.x,y:p.y-30,a,r:350*big,t:.35});this.fx('look');near(350*big,(e,b)=>{let d=Math.abs(b-a)%6.283;if(d>3.1416)d=6.283-d;if(d<.55)this.hit(e,e.k==='gato'?9:1,p,b)});return true}
    if(k==='perro'){p.shots++;p.cd=2.4*quick;this.say(p,'¡Guau!');this.fx('bark');this.F.push({o:1,x:p.x,y:p.y,r:185*big,t:.35});near(185*big,(e,b)=>{this.hit(e,1,p,b);if(e.k!=='jefe'){e.x+=Math.cos(b)*60;e.y+=Math.sin(b)*60}e.stun=Math.max(e.stun,.7)});return true}
    if(k==='cunada'&&p.pw<=0&&this.live().length){p.pw=5;p.cd=.35;this.say(p,'¡Para el Insta!');this.fx('photo');this.F.push({o:1,x:p.x,y:p.y,r:300,t:.4});near(300,e=>e.ice=e.k==='jefe'?1.5:3);return true}
    if(!p.ammo){this.fx('no');return false}
    if(k==='abuela'&&p.pw<=0&&this.live().length){p.pw=8;this.say(p,'¡Ay, Dios mío!');this.fx('yell');this.live().forEach(e=>e.ice=Math.max(e.ice,e.k==='jefe'?.8:1.8))}
    p.ammo--;p.shots++;const t=this.aim(p,k==='papa'?1500:k==='cunado'?700:470);let a=t?Math.atan2(t.y-p.y,t.x-p.x):p.f;p.f=a;if(k==='tio'){a+=(R()-.5)*.5;if(R()<.3)this.say(p,'¡Salud!')}
    const c={p,x:p.x,y:p.y-14,a,v:620,left:470,d:1,s:'fly',hs:new Set(),n:1,rot:0};
    if(k==='abuela'){c.v=470;c.home=t;c.left=900}if(k==='mama'){c.d=2;c.n=9;c.back=true;c.left=360;c.big=1}if(k==='papa'){c.v=980;c.d=3;c.n=3;c.left=1500}
    if(k==='tio')c.splash=135;if(k==='cunado'){c.b=4;c.n=4;c.left=1500;c.v=700;c.d=2;if(R()<.6)this.say(p,pick(['Eso no se hace así','Déjame a mí','Te lo dije','Mira y aprende']))}
    p.cd={abuela:.45,papa:.8,cunado:.75,primo:.28,tio:.45}[k]||.38;this.C.push(c);if(p.gold>0)for(const o of[-.22,.22])this.C.push({...c,a:a+o,hs:new Set(),ghost:1,back:false,home:null,ret:false});p.cd*=quick;this.fx('throw');return true}
  land(c){if(c.ghost){c.s='x';return}c.s='floor';c.t=c.p.ch==='papa'?2.2:7;c.x=clamp(c.x,30,this.W-30);c.y=clamp(c.y,118,this.H-30);const S=this.S;c.under=c.x>S.x-10&&c.x<S.x+S.w+10&&c.y>S.y-10&&c.y<S.y+S.h+10}
  give(p){if(p.ammo<p.c.am)p.ammo++}
  next(){this.wave++;this.wt=0;const n=this.P.length,w=this.wave,boss=w%5===0,m=(n===1?.85:.45+.7*n+Math.max(0,n-4)*.75*Math.min(1,(w-1)/4))*this.L.m,N=Math.round((3+w*1.35)*m*(boss?.55:1));this.q=[];
    for(let i=0;i<N;i++){const r=R();this.q.push(w>5&&r>.86?'pavo':w>2&&r<.25?'mapache':w>1&&r<.55?'gato':'iguana')}if(boss)this.q.splice(1,0,'jefe');this.fx('wave')}
  spawn(k){const D=EN[k],W=this.W,H=this.H,n=this.P.length,x=D.from==='top'?W*(.32+R()*.36):D.from==='left'?-40:W+40,y=D.from==='top'?-40:H*(.22+R()*.4);
    this.E.push({k,x,y,ox:x,oy:y,hp:k==='jefe'?Math.round(D.hp*(1+.55*(n-1))*(this.wave>5?1.4:1)*this.L.m):D.hp,s:'go',stun:0,ice:0,fl:0,bt:.8,ph:R()*6,mx:0});const e=this.E.at(-1);e.mx=e.hp}
  step(dt){if(this.over&&(this.over.t-=dt)<0)return;this.t+=dt;const{W,H,T,S}=this;
    for(const p of this.P){p.cd-=dt;p.pw-=dt;p.fast-=dt;p.gold-=dt;p.sw-=dt;if(p.hold&&p.cd<=0&&(p.ammo||!p.c.am))this.act(p.i);const sp=p.c.sp*(p.fast>0?1.45:1);let x=p.dx,y=p.dy;if(p.ch==='tio'&&(x||y)){const w=Math.sin(this.t*3.1+p.i)*.8;[x,y]=[x*Math.cos(w)-y*Math.sin(w),x*Math.sin(w)+y*Math.cos(w)]}
      p.mv=hyp(x,y);p.walk+=p.mv*dt*11;p.x=clamp(p.x+x*sp*dt,34,W-34);p.y=clamp(p.y+y*sp*dt,128,H-24);
      const d=hyp(p.x-T.x,p.y-T.y),m=T.r+14;if(d<m){const a=Math.atan2(p.y-T.y,p.x-T.x);p.x=T.x+Math.cos(a)*m;p.y=T.y+Math.sin(a)*m}
      if(p.ch!=='nino'&&p.x>S.x-22&&p.x<S.x+S.w+22&&p.y>S.y-8&&p.y<S.y+S.h+16){const o=[[p.x-(S.x-22),-1,0],[S.x+S.w+22-p.x,1,0],[p.y-(S.y-8),0,-1],[S.y+S.h+16-p.y,0,1]].sort((a,b)=>a[0]-b[0])[0];p.x+=o[1]*o[0];p.y+=o[2]*o[0]}
      if(p.ch==='perro')for(const e of this.live())if(!e.dog||e.dog<this.t){const d=hyp(e.x-p.x,e.y-p.y);if(d<EN[e.k].r+26){e.dog=this.t+1.2;this.hit(e,1,p,Math.atan2(e.y-p.y,e.x-p.x))}}}
    for(const c of this.C){if(c.s==='floor'){c.t-=dt;if(c.t<0){c.s='x';this.give(c.p);continue}
        for(const p of this.P){if(hyp(p.x-c.x,p.y-c.y)>(p.ch==='nino'?58:48)||(c.under&&p.ch!=='nino'))continue;
          if(p===c.p){c.s='x';p.picks++;if(p.ch==='primo')p.ammo=Math.min(5,p.ammo+1);else this.give(p);this.fx('pick')}
          else if(p.ch==='primo'&&p.ammo<5){c.s='x';p.ammo++;p.steal++;this.refund.push({p:c.p,t:5});this.say(p,'¡Ahora es mía!');this.fx('pick')}
          else if(p.ch==='nino'||p.ch==='perro'){c.s='x';p.picks++;this.give(c.p);this.say(p,p.ch==='perro'?'¡Guau!':'¡Toma!');this.fx('pick')}else continue;break}continue}
      if(c.s!=='fly')continue;c.rot+=dt*16;
      if(c.home&&c.home.s!=='flee'){let d=Math.atan2(c.home.y-c.y,c.home.x-c.x)-c.a;d=Math.atan2(Math.sin(d),Math.cos(d));c.a+=clamp(d,-7*dt,7*dt)}
      if(c.ret){c.a=Math.atan2(c.p.y-c.y,c.p.x-c.x);if(hyp(c.p.x-c.x,c.p.y-c.y)<34){c.s='x';this.give(c.p);continue}}
      const v=c.v*dt;c.x+=Math.cos(c.a)*v;c.y+=Math.sin(c.a)*v;c.left-=v;
      const ox=c.x<18||c.x>W-18,oy=c.y<60||c.y>H-18;if(!c.ret&&(ox||oy)){if(c.b>0){c.b--;c.hs.clear();if(ox)c.a=Math.PI-c.a;if(oy)c.a=-c.a;c.x=clamp(c.x,19,W-19);c.y=clamp(c.y,61,H-19);this.fx('bounce')}else c.left=0}
      for(const e of this.live())if(!c.hs.has(e)&&hyp(e.x-c.x,e.y-c.y)<EN[e.k].r+(c.big?30:20)){c.hs.add(e);this.hit(e,c.d,c.p,c.a);if(c.splash){this.F.push({o:1,x:c.x,y:c.y,r:c.splash,t:.35});this.live().forEach(z=>{if(z!==e&&hyp(z.x-c.x,z.y-c.y)<c.splash+10)this.hit(z,1,c.p,Math.atan2(z.y-c.y,z.x-c.x))})}
        if(!c.ret&&--c.n<=0){c.left=0;break}}
      if(!c.ret&&c.left<=0){if(c.back){c.ret=true;c.hs.clear();c.n=9}else this.land(c)}}
    this.C=this.C.filter(c=>c.s!=='x');for(const r of this.refund)if((r.t-=dt)<0)this.give(r.p);this.refund=this.refund.filter(r=>r.t>=0);
    for(const z of this.G){z.t-=dt;for(const p of this.P)if(z.t>0&&!this.over&&hyp(p.x-z.x,p.y-z.y)<52){z.t=0;if(z.k==='cafe')p.fast=9;else if(z.k==='oro')p.gold=9;else this.tree=Math.min(100,this.tree+15);this.F.push({x:z.x,y:z.y,t:1,s:GIFT[z.k],z:26});this.fx('gift')}}this.G=this.G.filter(z=>z.t>0);
    if((this.cbt-=dt)<0)this.cb=0;this.shake=Math.max(0,this.shake-dt*2);
    this.wt+=dt; // a wave that drags on speeds up, so a game never lasts forever
    const sm=this.L.s*(1+clamp((this.wt-30)/20,0,2))*(1+.045*(this.wave-1))*(1+.035*Math.min(8,this.P.length-1));
    for(const e of this.E){e.fl-=dt;const D=EN[e.k];if(e.s==='flee'){const a=Math.atan2(e.oy-e.y,e.ox-e.x);e.dir=Math.cos(a);e.x+=Math.cos(a)*340*dt;e.y+=Math.sin(a)*340*dt;e.ph+=dt*22;if(hyp(e.ox-e.x,e.oy-e.y)<14)e.s='x';continue}
      if(e.ice>0){e.ice-=dt;continue}if(e.stun>0){e.stun-=dt;continue}
      if(e.k==='jefe'){if((e.st=(e.st||1.1)-dt)<0){e.st=1.1;this.shake=.45;this.fx('stomp')}if(!e.kids&&e.hp<=e.mx/2){e.kids=1;this.fx('roar');for(let i=0;i<Math.max(2,Math.round(this.P.length*.8));i++){this.spawn('iguana');const n=this.E.at(-1);n.x=clamp(e.x+(R()-.5)*160,30,W-30);n.y=e.y-20}}}
      if(e.k==='mapache'&&!e.loot){const c=this.C.filter(c=>c.s==='floor'&&!c.under&&c.p.ch!=='papa').sort((a,b)=>hyp(a.x-e.x,a.y-e.y)-hyp(b.x-e.x,b.y-e.y))[0],q=c?hyp(c.x-e.x,c.y-e.y):999;if(q<26){c.s='x';e.loot=c.p;e.lt=9;this.fx('steal')}else if(q<150){const a=Math.atan2(c.y-e.y,c.x-e.x);e.dir=Math.cos(a);e.x+=Math.cos(a)*D.sp*dt;e.y+=Math.sin(a)*D.sp*dt;e.ph+=dt*9;continue}}
      if(e.loot&&(e.lt-=dt)<0){this.give(e.loot);e.loot=null}
      const d=hyp(T.x-e.x,T.y-e.y);if(d<T.r+D.r*.7){e.s='bite';e.ph+=dt*8;e.bt-=dt;if(e.bt<0){e.bt=1;if(!this.over){this.tree=Math.max(0,this.tree-D.d*this.L.d);this.hurt=.35;this.shake=Math.max(this.shake,.18);this.fx('bite');this.F.push({l:1,x:T.x+(R()-.5)*70,y:T.y-50+(R()-.5)*60,t:.7})}}}
      else{e.s='go';let a=Math.atan2(T.y-e.y,T.x-e.x);if(e.k==='pavo'&&d>130)a+=1.05;if(e.k==='gato')a+=Math.sin(this.t*2.6+e.ph)*.7;e.dir=Math.cos(a);e.x+=Math.cos(a)*D.sp*sm*dt;e.y+=Math.sin(a)*D.sp*sm*dt;e.ph+=dt*D.sp*.12}}
    this.E=this.E.filter(e=>e.s!=='x');for(const f of this.F)f.t-=dt;this.F=this.F.filter(f=>f.t>0);for(const b of this.B)b.t-=dt;this.B=this.B.filter(b=>b.t>0);
    if(this.over)return;
    if(this.tree<=0){this.over={win:false,t:2.2};this.fx('lose');return}
    if(this.rest>0){if((this.rest-=dt)<=0)this.next();return}
    if(this.q.length){if((this.gap-=dt)<=0){this.spawn(this.q.shift());this.gap=Math.max(.6,2.3-this.wave*.11)/(this.P.length===1?.95:.5+.62*this.P.length+Math.max(0,this.P.length-4)*.8*Math.min(1,(this.wave-1)/4))*(this.tree<30?1.5:1)}}
    else if(!this.live().length){if(this.wave>=LAST){this.over={win:true,t:2.2};this.fx('win');return}this.tree=Math.min(100,this.tree+10);this.rest=3}}
}
// Fun titles for the end screen: [title, player]
const awards=P=>{const top=(f,min)=>{const b=[...P].sort((a,b)=>f(b)-f(a))[0];return b&&f(b)>=min?b:null},o=[],add=(t,p)=>p&&o.push([t,p]);add('Chancleta de oro',top(p=>p.hits,1));add('Mejor puntería',top(p=>p.c.am&&p.shots>7?p.hits/p.shots:0,.01));add('El que más recoge',top(p=>p.picks,3));add('Ladrón oficial',top(p=>p.steal,1));const l=[...P].sort((a,b)=>a.hits-b.hits)[0];if(P.length>2&&!o.some(x=>x[1]===l))add('Apoyo moral',l);return o};
const pick=a=>a[Math.floor(R()*a.length)];

/* ---------- Drawing ---------- */
const INK='#1a1440';
const el=(x,cx,cy,rx,ry,f,rot=0)=>{x.fillStyle=f;x.beginPath();x.ellipse(cx,cy,rx,ry,rot,0,7);x.fill()};
const rr=(x,a,b,w,h,r,f)=>{x.fillStyle=f;x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.fill()};
const ln=(x,p,c,w)=>{x.strokeStyle=c;x.lineWidth=w;x.lineCap=x.lineJoin='round';x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.stroke()};
const poly=(x,p,f)=>{x.fillStyle=f;x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.fill()};
const chan=(x,c='#ff5fa2')=>{el(x,0,0,17,8,c);el(x,-3,-1,12,5,'#ffffff30');ln(x,[[7,0],[-1,-7]],'#fff4dc',3);ln(x,[[7,0],[-1,7]],'#fff4dc',3)};
const COL={abuela:'#b59ae8',mama:'#ff5fa2',papa:'#7a4a2a',tio:'#ffc436',primo:'#43b649',nino:'#38b6ff',cunado:'#3c5fa8',cunada:'#ff7452'};
const hat=(x,y=-66,s=1,r=0)=>{x.save();x.translate(0,y);x.rotate(r);x.scale(s,s);poly(x,[[-17,2],[-6,-24],[22,-16],[17,2]],'#d9263e');el(x,23,-14,6,6,'#fff4dc');rr(x,-20,-3,40,9,4,'#fff4dc');x.restore()};
function person(x,k,w=0,mv=0){ // feet at 0,0, about 84 tall
  if(k==='perro'){const b=Math.sin(w)*4*mv;ln(x,[[-26,-24],[-40,-36+Math.sin(w*1.5+performance.now()/90)*7]],'#a8672f',8);[[-18,1],[-8,-1],[12,-1],[20,1]].forEach(([a,s])=>ln(x,[[a,-14],[a+b*s,0]],'#8a5226',8));el(x,0,-24,28,15,'#a8672f');el(x,-6,-28,12,8,'#fff4dc');el(x,26,-40,16,14,'#a8672f');el(x,38,-35,9,7,'#fff4dc');el(x,45,-38,4,3.500,INK);el(x,28,-43,3,3,INK);el(x,16,-40,6,13,'#6b3d1c',.3);rr(x,10,-29,18,6,3,'#d9263e');return}
  const s=k==='nino'?.74:1,st=Math.sin(w)*7*mv;x.save();x.scale(s,s);
  if(k==='papa'){rr(x,-36,-62,72,50,16,'#7a4a2a');rr(x,-44,-38,18,34,8,'#935c36');rr(x,26,-38,18,34,8,'#935c36');rr(x,-30,-22,60,20,8,'#935c36')}
  const skin={suegra:'#e8b58f',tio:'#f0ad86',primo:'#c98a5e',papa:'#dba278'}[k]||'#efbd95';
  const body={abuela:'#8e6bbf',mama:'#d9263e',papa:'#f7f7f7',tio:'#19a89d',primo:'#3a3f8f',suegra:'#1f6b4a',nino:'#38b6ff',cunado:'#ef8a3c',cunada:'#ff5fa2'}[k],leg={abuela:skin,mama:skin,suegra:INK,cunada:'#3c5fa8'}[k]||'#2d3561';
  ln(x,[[-8,-18],[-8+st,-2]],leg,8);ln(x,[[8,-18],[8-st,-2]],leg,8);el(x,-7+st,-1,8,4,INK);el(x,9-st,-1,8,4,INK);
  if('abuela mama suegra'.includes(k))poly(x,[[-13,-44],[13,-44],[23,-13],[-23,-13]],body);else rr(x,-17,-45,34,31,10,body);
  ln(x,[[-16,-38],[-24,-24+st*.6]],k==='papa'?skin:body,8);ln(x,[[16,-38],[25,-26-st*.6]],k==='papa'?skin:body,8);el(x,25,-25-st*.6,5,5,skin);el(x,-24,-23+st*.6,5,5,skin);
  if(k==='mama'||k==='cunada'){el(x,0,-58,24,24,k==='mama'?'#4a2a18':'#f2cf63');rr(x,-23,-60,46,28,10,k==='mama'?'#4a2a18':'#f2cf63')}
  if(k==='abuela'){el(x,0,-84,11,10,'#d9d9e6');el(x,0,-62,22,21,'#d9d9e6')}if(k==='suegra'){el(x,0,-84,19,17,'#2b1b2e');el(x,0,-64,22,21,'#2b1b2e')}
  el(x,0,-58,19,19,skin);
  if(k==='tio'||k==='cunado'||k==='primo'||k==='nino'){x.fillStyle=k==='tio'?'#8a8a92':k==='nino'?'#7a4a2a':'#2b1b12';x.beginPath();x.arc(0,-60,20,3.300,6.120);x.fill()}
  if(k==='papa'){el(x,-18,-60,5,8,'#4a3426');el(x,18,-60,5,8,'#4a3426');rr(x,-11,-54,22,7,3,'#4a3426')}
  if(k==='mama'||k==='cunada'){x.fillStyle=k==='mama'?'#4a2a18':'#f2cf63';x.beginPath();x.arc(0,-61,20,3.200,6.220);x.fill()}
  if(k==='abuela'||k==='suegra'){x.fillStyle=k==='abuela'?'#d9d9e6':'#2b1b2e';x.beginPath();x.arc(0,-62,20,3.350,6.070);x.fill()}
  if(k==='cunado'){rr(x,-15,-64,13,9,4,INK);rr(x,2,-64,13,9,4,INK);ln(x,[[-3,-61],[3,-61]],INK,3)}else if(k==='tio'){ln(x,[[-11,-59],[-4,-59]],INK,3);ln(x,[[4,-61],[11,-58]],INK,3)}else{el(x,-7,-58,2.800,3.400,INK);el(x,7,-58,2.800,3.400,INK)}
  if(k==='suegra'){ln(x,[[-13,-67],[-3,-62]],'#2b1b2e',4);ln(x,[[13,-67],[3,-62]],'#2b1b2e',4);for(let i=-2;i<3;i++)el(x,i*6,-41+Math.abs(i)*-1.500,3,3,'#fff4dc');ln(x,[[-6,-47],[6,-47]],'#a3182f',3)}
  else if(k!=='papa')ln(x,k==='tio'?[[-6,-48],[0,-44],[7,-49]]:[[-6,-50],[0,-46],[6,-50]],INK,2.600);
  if(k==='abuela'){x.strokeStyle=INK;x.lineWidth=2;for(const a of[-7,7]){x.beginPath();x.arc(a,-58,6,0,7);x.stroke()}}
  if(k==='tio'){el(x,0,-54,5,4.500,'#e2434b');for(const[a,b]of[[-9,-36],[6,-30],[-3,-22]])el(x,a,b,4,4,'#ffc436');hat(x,-70,.9,.35);rr(x,20,-38,12,15,3,'#ffc436');rr(x,20,-41,12,5,2,'#fff4dc')}
  if(k==='primo'){rr(x,-20,-75,40,11,6,'#ff7452');rr(x,-34,-70,18,6,3,'#ff7452')}
  if(k==='nino')hat(x,-70,.85);
  if(k==='cunada'){rr(x,20,-46,13,22,3,INK);el(x,26,-50,3,3,'#d9263e')}
  x.restore()}
function beast(x,e){const b=Math.sin(e.ph)*5,k=e.k;x.save();if((e.dir||1)<0)x.scale(-1,1);if(k==='jefe')x.scale(2.500,2.500);
  if(k==='iguana'||k==='jefe'){const g=k==='jefe'?'#3f8f2f':'#59b03c',d=k==='jefe'?'#2b6a22':'#3c8528';x.strokeStyle=g;x.lineCap='round';x.lineWidth=8;x.beginPath();x.moveTo(-14,-10);x.quadraticCurveTo(-34,-6+b,-50,-14-b);x.stroke();ln(x,[[-10,-8],[-15+b,1]],d,6);ln(x,[[10,-8],[15-b,1]],d,6);el(x,0,-13,21,10,g);poly(x,[[-16,-20],[-11,-29],[-6,-21],[-1,-31],[4,-22],[9,-31],[13,-21]],'#ff9d3c');el(x,24,-18,12,8.500,g);el(x,23,-9,5,6,'#d6e86a');el(x,27,-21,3.600,3.600,'#fff');el(x,28,-21,1.900,1.900,INK);ln(x,[[24,-14],[34,-15]],d,2);if(k==='jefe'){x.translate(24,-14);hat(x,-10,.55)}}
  else if(k==='gato'){x.strokeStyle='#f08a2c';x.lineWidth=7;x.lineCap='round';x.beginPath();x.moveTo(-18,-16);x.quadraticCurveTo(-34,-20,-30,-40+b);x.stroke();for(const[a,s]of[[-12,1],[-5,-1],[8,-1],[14,1]])ln(x,[[a,-10],[a+b*s,1]],'#d97420',6);el(x,0,-17,21,11,'#f08a2c');ln(x,[[-6,-27],[-6,-19]],'#c9641a',3);ln(x,[[2,-27],[2,-19]],'#c9641a',3);el(x,21,-27,12,11,'#f08a2c');poly(x,[[11,-33],[13,-46],[20,-37]],'#f08a2c');poly(x,[[23,-37],[31,-45],[32,-32]],'#f08a2c');el(x,18,-28,2.400,3.200,INK);el(x,27,-28,2.400,3.200,INK);el(x,23,-23,2,1.500,'#ff5a6e')}
  else if(k==='mapache'){for(let i=0;i<4;i++)el(x,-22-i*7,-17-i*3+b*.4,8,8,i%2?'#2d2d38':'#8b8b99');for(const[a,s]of[[-11,1],[10,-1]])ln(x,[[a,-10],[a+b*s,1]],'#2d2d38',7);el(x,0,-18,22,14,'#8b8b99');el(x,22,-27,14,12,'#a4a4b2');el(x,13,-38,5,5,'#8b8b99');el(x,29,-38,5,5,'#8b8b99');rr(x,10,-32,25,9,4,'#2d2d38');el(x,18,-28,2.400,2.400,'#fff');el(x,28,-28,2.400,2.400,'#fff');el(x,34,-23,3,2.500,INK)}
  else{for(const r of[-1.200,-.8,-.4,0,.4])  {const a=-1.9+r*.9+b*.012;ln(x,[[-8,-18],[-8+Math.cos(a)*44,-18+Math.sin(a)*44]],'#1f8a6b',6);el(x,-8+Math.cos(a)*46,-18+Math.sin(a)*46,8,8,'#38b6ff');el(x,-8+Math.cos(a)*46,-18+Math.sin(a)*46,4,4,INK)}ln(x,[[-3,-8],[-3+b,2]],'#ffc436',4);ln(x,[[5,-8],[5-b,2]],'#ffc436',4);el(x,0,-16,17,11,'#1f5fbf');ln(x,[[12,-20],[17,-38]],'#1f5fbf',9);el(x,18,-42,8,7,'#1f5fbf');poly(x,[[25,-44],[34,-40],[25,-38]],'#ffc436');el(x,20,-43,2,2,'#fff');ln(x,[[16,-49],[13,-57]],'#38b6ff',3);ln(x,[[19,-49],[20,-58]],'#38b6ff',3)}
  if(e.loot){x.save();x.translate(30,-12);chan(x,COL[e.loot.ch]);x.restore()}
  x.restore()}
function gift(x,z,t){const y=Math.sin(t*4+z.x)*4;x.save();x.translate(z.x,z.y);if(z.t<3&&Math.sin(t*16)<0)x.globalAlpha=.35;el(x,0,4,20,6,'#00000030');el(x,0,-20+y,30,30,'#fff4dc66');x.translate(0,-18+y);
  if(z.k==='cafe'){rr(x,-13,-10,24,22,5,'#fff');rr(x,-10,-10,18,6,3,'#5d3a22');x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.arc(13,0,6,-1.500,1.500);x.stroke();ln(x,[[-6,-16],[-3,-21],[-6,-26]],'#fff',3);ln(x,[[3,-16],[6,-21],[3,-26]],'#fff',3)}
  else if(z.k==='hallaca'){rr(x,-20,-11,40,24,7,'#2f8f4e');ln(x,[[-8,-11],[-8,13]],'#fff4dc',3);ln(x,[[8,-11],[8,13]],'#fff4dc',3);ln(x,[[-20,1],[20,1]],'#fff4dc',3)}else{x.rotate(-.7);x.scale(1.3,1.3);chan(x,'#ffc436')}x.restore()}
function room(g,k){const{W,H,T,S}=g,c=document.createElement('canvas');c.width=W*k;c.height=H*k;const x=c.getContext('2d');x.scale(k,k);
  x.fillStyle='#e2a06b';x.fillRect(0,0,W,H);x.strokeStyle='#cf8a55';x.lineWidth=3;for(let i=0;i<=W;i+=80){x.beginPath();x.moveTo(i,60);x.lineTo(i,H);x.stroke()}for(let j=60;j<=H;j+=80){x.beginPath();x.moveTo(0,j);x.lineTo(W,j);x.stroke()}
  x.fillStyle='#177f7a';x.fillRect(0,0,W,58);x.fillStyle='#fff4dc';x.fillRect(0,54,W,8);
  const px=W*.3,pw=W*.4;const sky=x.createLinearGradient(0,0,0,56);sky.addColorStop(0,'#3a2a78');sky.addColorStop(1,'#ff7452');x.fillStyle=sky;x.fillRect(px,4,pw,54);el(x,px+pw*.8,24,12,12,'#ffe3a1');for(const a of[.15,.5]){const q=px+pw*a;ln(x,[[q,56],[q+5,24]],INK,5);for(const r of[-2.700,-2,-1.200,-.4])ln(x,[[q+5,24],[q+5+Math.cos(r)*22,24+Math.sin(r)*13+4]],INK,5)}x.strokeStyle='#fff4dc';x.lineWidth=6;x.strokeRect(px,4,pw,56);x.beginPath();x.moveTo(px+pw/2,4);x.lineTo(px+pw/2,58);x.stroke();
  rr(x,-10,H*.2,24,H*.46,6,'#d9263e');rr(x,-10,H*.2,16,H*.46,6,'#a3182f');rr(x,W-14,H*.2,24,H*.46,4,'#8b8fa8');for(let i=1;i<6;i++)rr(x,W-14,H*.2+H*.46*i/6,24,4,1,'#5c607a');
  el(x,T.x,T.y+22,190,120,'#a3182f');el(x,T.x,T.y+22,172,106,'#d9263e');el(x,T.x,T.y+22,140,84,'#c21f37');
  const rx=W*.2,ry=H*.72;el(x,rx,ry+4,70,24,'#c97f4c');
  rr(x,S.x,S.y-14,S.w,S.h+8,22,'#0c6b68');rr(x,S.x+16,S.y+16,S.w/2-20,46,12,'#19a89d');rr(x,S.x+S.w/2+4,S.y+16,S.w/2-20,46,12,'#19a89d');rr(x,S.x-10,S.y+4,30,70,14,'#0f7f7a');rr(x,S.x+S.w-20,S.y+4,30,70,14,'#0f7f7a');rr(x,S.x+30,S.y+4,40,36,8,'#ffc436');
  return c}
function treeArt(x,g){const{T}=g,h=g.tree/100,sh=g.F.some(f=>f.l)?Math.sin(g.t*50)*3:0;x.save();x.translate(T.x,T.y+30);if(g.over&&!g.over.win)x.rotate(Math.min(1.45,(2.2-g.over.t)*1.3));else x.rotate(sh*.01);
  el(x,0,4,62,18,'#00000033');rr(x,-12,-16,24,24,4,'#6b3d1c');for(const[a,b,c]of[[-66,-10,'#38b6ff'],[42,-6,'#ffc436'],[-34,2,'#ff5fa2']]){rr(x,a,b,28,22,3,c);rr(x,a+11,b,6,22,1,'#fff4dc')}
  for(const[y,w,c]of[[-14,64,'#1f7a45'],[-52,52,'#278c50'],[-88,38,'#33a05e']]){poly(x,[[-w,y],[0,y-58],[w,y]],c);poly(x,[[0,y-58],[w,y],[w*.2,y]],'#0000001c')}
  const O=[[-40,-20],[-14,-26],[18,-20],[44,-20],[-28,-56],[0,-62],[28,-56],[-14,-92],[14,-94],[0,-118]];O.forEach(([a,b],i)=>{if(i/O.length<h)el(x,a,b,5.500,5.500,(Math.floor(g.t*2.500)+i)%3?['#ffc436','#ff5a6e','#38b6ff'][i%3]:'#fff')});
  if(h>.05){x.fillStyle='#ffc436';x.beginPath();for(let i=0;i<10;i++){const a=i*.628-1.57,r=i%2?7:16;x.lineTo(Math.cos(a)*r,-150+Math.sin(a)*r)}x.fill()}x.restore()}
const F=(s)=>`${s}px "Lilita One",system-ui,sans-serif`;
const txt=(x,s,a,b,z,c='#fff',al='center',o=INK)=>{x.font=F(z);x.textAlign=al;x.textBaseline='middle';x.lineJoin='round';x.lineWidth=z*.24;x.strokeStyle=o;x.strokeText(s,a,b);x.fillStyle=c;x.fillText(s,a,b)};
function draw(x,g,bg){const{W,H}=g;x.save();if(g.shake>0)x.translate(Math.sin(g.t*61)*g.shake*14,Math.cos(g.t*53)*g.shake*14);x.drawImage(bg,0,0,W,H);
  if((g.hurt=(g.hurt||0)-.016)>0){x.strokeStyle=`rgba(255,60,80,${g.hurt*2.5})`;x.lineWidth=12;x.beginPath();x.ellipse(g.T.x,g.T.y+22,196,126,0,0,7);x.stroke()}
  for(const c of g.C)if(c.s==='floor'){const lost=!c.p.ammo;if(lost){x.strokeStyle=COL[c.p.ch];x.lineWidth=5;x.beginPath();x.arc(c.x,c.y,25+Math.sin(g.t*7)*5,0,7);x.stroke()}x.save();x.translate(c.x,c.y);x.rotate(c.rot);if(c.under)x.globalAlpha=.35;x.scale(1.15,1.15);chan(x,COL[c.p.ch]);x.restore()}
  for(const z of g.G)gift(x,z,g.t);
  for(const p of g.P)if(p.c.am&&!p.ammo&&p.ch!=='papa'){const c=g.C.filter(c=>c.s==='floor'&&c.p===p&&(!c.under||p.ch==='nino')).sort((a,b)=>hyp(a.x-p.x,a.y-p.y)-hyp(b.x-p.x,b.y-p.y))[0];if(c&&hyp(c.x-p.x,c.y-p.y)>95){const a=Math.atan2(c.y-p.y,c.x-p.x),d=58+Math.sin(g.t*8)*6;x.save();x.translate(p.x+Math.cos(a)*d,p.y-24+Math.sin(a)*d);x.rotate(a);poly(x,[[-10,-14],[14,0],[-10,14],[-4,0]],INK);poly(x,[[-7,-9],[9,0],[-7,9],[-2,0]],COL[p.ch]);x.restore()}}
  const L=[...g.P.map(p=>[p.y,()=>{x.save();x.translate(p.x,p.y);el(x,0,2,24,8,'#00000033');if(Math.cos(p.f)<0&&(p.ch==='perro'))x.scale(-1,1);if(p.ch==='tio')x.rotate(Math.sin(g.t*3.1+p.i)*.14);if(p.fast>0||p.gold>0){x.strokeStyle=p.gold>0?'#ffc436':'#8a5226';x.lineWidth=6;x.globalAlpha=Math.min(p.fast,p.gold)<2&&Math.max(p.fast,p.gold)<2&&Math.sin(g.t*16)<0?.3:.9;x.beginPath();x.ellipse(0,0,32,13,0,0,7);x.stroke();x.globalAlpha=1}if(p.sw>0&&p.ch!=='perro')x.rotate((Math.cos(p.f)<0?-1:1)*p.sw*1.1);person(x,p.ch,p.walk,Math.min(1,p.mv||0));if(p.ammo&&p.sw<=0&&p.ch!=='nino'){x.translate(27,-32);x.rotate(-1.1);x.scale(.85,.85);chan(x,p.gold>0?'#ffc436':COL[p.ch])}x.restore();
      for(let i=0;i<p.ammo;i++){x.save();x.translate(p.x+(i-(p.ammo-1)/2)*15,p.y+15);x.rotate(-1.57);x.scale(.5,.5);chan(x,COL[p.ch]);x.restore()}if(p.name)txt(x,p.name,p.x,p.y-(p.ch==='nino'?84:p.ch==='perro'?66:p.ch==='suegra'||p.ch==='abuela'?112:96),21)}]),
    ...g.E.map(e=>[e.y,()=>{x.save();x.translate(e.x,e.y);el(x,0,2,EN[e.k].r,EN[e.k].r*.3,'#00000033');if(e.fl>0)x.globalAlpha=.55;if(e.s==='bite')x.translate(Math.sin(e.ph*3)*3,0);beast(x,e);x.restore();if(e.ice>0){x.strokeStyle='#bdf0ff';x.lineWidth=4;x.beginPath();x.ellipse(e.x,e.y-14,EN[e.k].r+10,EN[e.k].r+6,0,0,7);x.stroke()}if(e.k==='jefe'&&e.s!=='flee'){rr(x,e.x-60,e.y-112,120,14,7,INK);rr(x,e.x-57,e.y-109,Math.max(8,114*e.hp/e.mx),8,4,'#ff5a6e')}}]),[g.T.y+30,()=>treeArt(x,g)]].sort((a,b)=>a[0]-b[0]);L.forEach(l=>l[1]());
  for(const c of g.C)if(c.s==='fly'){el(x,c.x,c.y+26,14,5,'#00000030');x.save();x.translate(c.x,c.y);x.rotate(c.rot);const z=c.big?1.9:c.p.ch==='papa'?1.7:1.35;x.scale(z,z);chan(x,c.ghost||c.p.gold>0?'#ffc436':COL[c.p.ch]);x.restore()}
  x.restore();
  if(g.tree<30&&!g.over){x.strokeStyle=`rgba(255,60,80,${.35+Math.sin(g.t*6)*.25})`;x.lineWidth=26;x.strokeRect(0,0,W,H)}
  for(const f of g.F){if(f.o){x.strokeStyle=`rgba(255,244,220,${f.t*2})`;x.lineWidth=8;x.beginPath();x.arc(f.x,f.y,f.r*(1.05-f.t),0,7);x.stroke()}else if(f.g){x.fillStyle=`rgba(255,90,110,${f.t*1.5})`;x.beginPath();x.moveTo(f.x,f.y);x.arc(f.x,f.y,f.r,f.a-.55,f.a+.55);x.fill()}else if(f.l){x.save();x.translate(f.x,f.y+(.7-f.t)*70);el(x,0,0,5,5,'#ffc436');x.restore()}else txt(x,f.s,clamp(f.x,90,W-90),f.y-50-(.6-f.t)*50,f.z||28,'#ffc436')}
  for(const b of g.B){const y=b.p.y-(b.p.ch==='perro'?92:132);x.font=F(21);const w=x.measureText(b.s).width+26,a=clamp(b.p.x-w/2,6,W-w-6);rr(x,a,Math.max(4,y-18),w,36,14,'#fff');x.fillStyle=INK;x.textAlign='left';x.textBaseline='middle';x.fillText(b.s,a+13,Math.max(4,y-18)+19)}
  // HUD
  const bw=Math.min(330,W*.36),bx=W/2-bw/2;rr(x,bx-6,8,bw+12,40,20,INK);rr(x,bx,14,Math.max(28,bw*g.tree/100),28,14,g.tree>50?'#43b649':g.tree>25?'#ffc436':'#ff5a6e');txt(x,`Árbol ${Math.ceil(g.tree)}`,W/2,29,21);
  txt(x,`Oleada ${Math.max(1,g.wave)}/${LAST}`,W-16,26,W<1000?30:24,'#fff','right');txt(x,`${g.score} espantados`,W-16,80,W<1000?27:20,'#ffc436','right');
  if(g.wave<2&&!g.over&&g.t<14){const m=g.P.some(p=>p.c.am&&!p.ammo&&p.ch!=='mama'&&p.ch!=='papa')?'Sin chancletas: pasa por encima para recogerlas':'Mantén el botón para seguir lanzando';txt(x,m,W/2,W<1000?150:H-26,W<1000?29:24)}
  if(g.over&&g.over.win)for(let i=0;i<70;i++)el(x,(i*173.3+Math.sin(g.t*2+i)*30)%W,(i*97.7+g.t*(110+i%5*30))%H,6,6,['#ffc436','#ff5a6e','#38b6ff','#fff','#43b649'][i%5]);
  if(g.rest>0&&!g.over){const w=g.wave+1;txt(x,g.wave?'¡Bien hecho!':'¡Salven el árbol!',W/2,H*.25,50,'#ffc436');txt(x,w%5===0?'¡Viene la iguana gigante!':w===2?'Ahora también vienen gatos':w===3?'Ojo: el mapache se roba las chancletas':w===6?'¡Llegaron los pavos reales!':w===LAST?'¡La última oleada!':`Viene la oleada ${w}`,W/2,H*.25+48,30)}
  if(g.over)txt(x,g.over.win?'¡Navidad salvada!':'¡Se cayó el árbol!',W/2,H*.26,64,g.over.win?'#ffc436':'#ff5a6e')}

/* ---------- Running it on a page ---------- */
// ps: [{name,ch}], beep(freq,dur,type,vol), done(result). Stops by itself when the canvas leaves the page
const NOTE={c:523,d:587,e:659,f:698,g:784},SONG='e1e1e2e1e1e2e1g1c3d5e4f1f1f3f5f1e1e1e5e5e1d1d1e1d2g2e1e1e2e1e1e2e1g1c3d5e4f1f1f3f5f1e1e1e5e5g1g1f1d1c4'.match(/../g).map(n=>[NOTE[n[0]],{1:1,2:2,3:1.5,4:4,5:.5}[n[1]]]); // Jingle Bells (1857), public domain
const mem=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
const level=()=>{const l=mem('gf-nivel');return l===null?1:+l||0};
const levels=()=>`<div class="row" id="lvl">${LV.map((l,i)=>`<button data-l="${i}" class="${i===level()?'':'alt'}">${l.n}</button>`).join('')}</div>`;
const bindLevels=()=>document.querySelectorAll('#lvl [data-l]').forEach(b=>b.onclick=()=>{mem('gf-nivel',b.dataset.l);document.querySelectorAll('#lvl [data-l]').forEach(o=>o.className=o===b?'':'alt')});
function run(cv,ps,beep,done,yell=()=>{}){
  let mus=mem('gf-mus')!=='0',mi=0,mt=.4;const mb=document.createElement('button');mb.id='mus';const ml=()=>{mb.textContent=mus?'Música: sí':'Música: no'};ml();mb.onclick=()=>{mus=!mus;mem('gf-mus',mus?'1':'0');ml()};cv.parentElement.append(mb);
  const land=innerWidth>innerHeight,snd={throw:()=>beep(420,.09,'triangle',.2),hit:()=>{beep(760,.09,'square',.14);beep(1100,.12,'triangle',.2)},bonk:()=>beep(200,.1,'square',.2),bite:()=>beep(110,.12,'sawtooth',.14),pick:()=>beep(620,.06,'sine',.2),bounce:()=>beep(330,.05,'square',.12),no:()=>beep(150,.06,'square',.08),bark:()=>{beep(260,.1,'sawtooth',.25);setTimeout(()=>beep(210,.12,'sawtooth',.25),110)},look:()=>beep(90,.3,'sawtooth',.18),photo:()=>beep(1800,.07,'square',.12),yell:()=>{beep(900,.35,'triangle',.3);yell('¡Ay, Dios mío!')},combo:()=>[784,988,1319].forEach((f,i)=>setTimeout(()=>beep(f,.12,'triangle',.25),i*70)),gift:()=>[659,880,1175].forEach((f,i)=>setTimeout(()=>beep(f,.14,'sine',.3),i*80)),steal:()=>beep(280,.25,'sawtooth',.18),stomp:()=>beep(58,.22,'sine',.6),roar:()=>{beep(95,.6,'sawtooth',.35);beep(140,.5,'square',.12)},wave:()=>[392,523,659].forEach((f,i)=>setTimeout(()=>beep(f,.18,'triangle',.25),i*120)),boss:()=>[300,500,800].forEach((f,i)=>setTimeout(()=>beep(f,.25,'square',.2),i*90)),win:()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.3,'triangle'),i*130)),lose:()=>[330,262,196].forEach((f,i)=>setTimeout(()=>beep(f,.35,'sawtooth',.2),i*200))};
  const g=new Engine(ps,land?1200:800,land?800:1150,k=>snd[k]?.(),level()),x=cv.getContext('2d');let bg,bk=0,last=0,fin=false;
  const frame=now=>{if(!cv.isConnected)return;const dt=document.querySelector('#exit:not([hidden])')?0:Math.min(.05,last?(now-last)/1000:0);last=now;g.step(dt);if(mus&&!g.over&&(mt-=dt)<=0){const[f,l]=SONG[mi++%SONG.length],q=g.E.some(e=>e.k==='jefe')?.24:.31;mt+=l*q;beep(f/2,Math.min(.4,l*q*.8),'triangle',.075);if(l>=1)beep(f>700?98:f>580&&f<600?98:131,.12,'sine',.1)}
    const d=Math.min(devicePixelRatio||1,2),cw=Math.round(cv.clientWidth*d),ch=Math.round(cv.clientHeight*d);if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch}
    const k=Math.min(cw/g.W,ch/g.H);if(Math.abs(k-bk)>.01){bk=k;bg=room(g,k)}
    x.setTransform(1,0,0,1,0,0);x.fillStyle='#0d1236';x.fillRect(0,0,cw,ch);x.setTransform(k,0,0,k,(cw-g.W*k)/2,(ch-g.H*k)/2);x.save();x.beginPath();x.rect(0,0,g.W,g.H);x.clip();draw(x,g,bg);x.restore();
    if(g.over&&g.over.t<0&&!fin){fin=true;return done({win:g.over.win,wave:g.wave,score:g.score,P:g.P})}requestAnimationFrame(frame)};
  requestAnimationFrame(frame);return g}
// Floating joystick: starts wherever the thumb lands inside el
function joy(el,cb){el.innerHTML='<i></i><b></b>';const[a,b]=el.children;let id=null,ox,oy;const put=(e,x,y)=>{e.style.left=x+'px';e.style.top=y+'px'};
  const rest=()=>{id=null;const r=el.getBoundingClientRect();put(a,r.width/2,r.height*.62);put(b,r.width/2,r.height*.62);cb(0,0)};
  el.onpointerdown=e=>{e.preventDefault();if(id!==null)return;id=e.pointerId;try{el.setPointerCapture(id)}catch{}const r=el.getBoundingClientRect();ox=e.clientX-r.left;oy=e.clientY-r.top;put(a,ox,oy);put(b,ox,oy)};
  el.onpointermove=e=>{if(e.pointerId!==id)return;const r=el.getBoundingClientRect();let x=(e.clientX-r.left-ox)/52,y=(e.clientY-r.top-oy)/52;const l=hyp(x,y);if(l>1){x/=l;y/=l}put(b,ox+x*52,oy+y*52);cb(l<.18?0:x,l<.18?0:y)};
  el.onpointerup=el.onpointercancel=e=>{if(e.pointerId===id)rest()};rest()}
const PAD=k=>`<div id="joy"></div><button id="fire"><span id="lab">${CH[k].b}</span><small id="am"></small></button>`;
// Shows on the button how many chancletas are left. s: {n: ammo, m: max, f: coffee, o: gold}
const status=(k,s)=>{const b=document.getElementById('fire');if(!b)return;const c=CH[k],no=c.am&&!s.n;b.className=(no?'empty':'')+(s.o?' gold':'');document.getElementById('lab').textContent=no?(k==='papa'||k==='mama'?'Ya vuelve…':'¡Recógela!'):c.b;document.getElementById('am').textContent=(c.am?'●'.repeat(s.n)+'○'.repeat(Math.max(0,c.am-s.n)):'')+(s.f?' ¡Rápido!':'')};
const stat=p=>({n:p.ammo,f:p.fast>0,o:p.gold>0});
// Tap throws once, holding keeps throwing
const hold=(el,down,up)=>{el.onpointerdown=e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch{}down()};el.onpointerup=el.onpointercancel=el.onlostpointercapture=up};
// Picture of every character for a list of <canvas data-ch>
const faces=root=>root.querySelectorAll('canvas[data-ch]').forEach(c=>{c.width=c.height=180;const x=c.getContext('2d');x.translate(c.dataset.ch==='perro'?82:90,c.dataset.ch==='perro'?140:166);const z=c.dataset.ch==='perro'?1.750:c.dataset.ch==='nino'?1.950:1.500;x.scale(z,z);person(x,c.dataset.ch)});
const cards=(taken={},mine)=>`<div id="cast">${Object.entries(CH).map(([k,c])=>`<button data-c="${k}" class="${k===mine?'me':''}" ${taken[k]&&k!==mine?'disabled':''}><canvas data-ch="${k}"></canvas><b>${c.n}</b><span>${taken[k]&&k!==mine?'Ya elegido':c.p}</span></button>`).join('')}</div>`;
return{CH,Engine,run,joy,PAD,faces,cards,LAST,LV,levels,bindLevels,status,stat,hold,awards}})();
if(typeof module!=='undefined')module.exports=ARB;
