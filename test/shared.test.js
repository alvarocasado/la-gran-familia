// Run with: node --test
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');

// shared.js is a browser script: give it just enough of a page to load, then read its names from the same realm
const ctx=vm.createContext({document:{querySelector:()=>null},addEventListener(){},setTimeout,localStorage:{getItem:()=>null,setItem(){}}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','shared.js'),'utf8'),ctx);
const S=vm.runInContext('({deal,seeded,impRound,IMPW,wears,smells})',ctx);
const names=n=>Array.from({length:n},(_,i)=>'P'+i);

test('La última hallaca: only the thief matches both kitchen clues, and the clues can find them',()=>{
  for(let n=4;n<=12;n++)for(let k=0;k<200;k++){
    const P=S.seeded('t'+n+'-'+k,()=>S.deal(names(n))),th=P.filter(p=>p.thief);
    assert.equal(th.length,1);
    const [t]=th,both=P.filter(p=>p.w===t.w&&p.s===t.s);
    assert.deepEqual(both,[t],'nobody else has both traits');
    assert.ok(P.some(p=>!p.thief&&p.w===t.w),'an innocent shares the clothes');
    assert.ok(P.some(p=>!p.thief&&p.s===t.s),'an innocent shares the smell');
    assert.ok(P.every(p=>p.clue&&p.al&&S.wears.includes(p.w)&&S.smells.includes(p.s)));
    const inn=P.filter(p=>!p.thief).map(p=>p.clue).join(' ');
    assert.ok(inn.includes(t.w)&&inn.includes(t.s),'innocents hold both kitchen clues')}});

test('La última hallaca: the same code deals the same on every phone',()=>{
  const a=S.seeded('abc|h|3',()=>S.deal(names(7))),b=S.seeded('abc|h|3',()=>S.deal(names(7)));
  assert.deepEqual(a,b)});

test('El impostor: same round on every phone, and the impostor never starts two rounds in a row',()=>{
  for(const n of[3,4,7,12])for(const s of['abc','x1y2z3','q']){let was=false;
    for(let r=1;r<=60;r++){const o=S.impRound(s,n,r);
      assert.deepEqual(o,S.impRound(s,n,r));
      assert.ok(o.x>=0&&o.x<n&&o.st>=0&&o.st<n);
      const now=o.x===o.st;assert.ok(!(was&&now),`round ${r}`);was=now}}});

test('El impostor: words do not repeat until all have come out',()=>{
  const seen=new Set();for(let r=1;r<=S.IMPW.length;r++){const o=S.impRound('abc',5,r);seen.add(o.w)}
  assert.equal(seen.size,S.IMPW.length)});

test('Teléfono dibujado: one drawing format paints at any size and place',()=>{
  const {ink,INKS}=vm.runInContext('({ink,INKS})',ctx),calls=[];
  const x=new Proxy({},{set:(o,k,v)=>(calls.push([k,v]),true),get:(o,k)=>(...a)=>calls.push([k,...a])});
  ink(x,[{c:1,p:[0,0,500,1000]},{c:99,w:1,p:[250,250]}],200,10,20);
  assert.deepEqual(calls.filter(c=>c[0]==='moveTo'||c[0]==='lineTo'),[['moveTo',10,20],['lineTo',110,220],['moveTo',60,70],['lineTo',60.1,70]]);
  assert.deepEqual(calls.filter(c=>c[0]==='strokeStyle').map(c=>c[1]),[INKS[1],INKS[0]],'unknown ink falls back to the first');
  assert.deepEqual(calls.filter(c=>c[0]==='lineWidth').map(c=>c[1]),[.014*200,.045*200],'thin by default, thick with w:1')});

test('Teléfono dibujado: phrases, normal and easy, never repeat until the list runs out',()=>{
  for(const k of ['phrases','easyPhrases']){const f=vm.runInContext(k,ctx),seen=new Set();let x;
    while(!seen.has(x=f()))seen.add(x);
    assert.ok(seen.size>=40,k+' has at least 40 phrases ('+seen.size+')')}});

test('Teléfono dibujado: the shared picture holds the whole chain and grows to fit it',async()=>{
  const texts=[],cv={getContext:()=>x,toBlob:f=>f('png')},x=new Proxy({},{get:(o,k)=>k in o?o[k]:(...a)=>{if(k==='fillText')texts.push(a[0]);if(k==='measureText')return{width:a[0].length*30}},set:(o,k,v)=>(o[k]=v,true)});
  ctx.document.createElement=()=>cv;
  const blob=await vm.runInContext('chainPic',ctx)('Un gato',[{n:'Ana',d:[{c:0,p:[0,0,1000,1000]}]},{n:'Beto',t:'Un perro con un sombrero muy grande y una bufanda roja larguísima'}]);
  assert.equal(blob,'png');
  for(const s of ['Teléfono dibujado','La frase secreta era','Un gato','Ana dibujó','Beto vio'])assert.ok(texts.includes(s),s);
  assert.ok(texts.filter(t=>/perro|bufanda|larguísima/.test(t)).length>1,'a long guess wraps onto more lines');
  assert.ok(cv.height>170+760,'tall enough for the drawing');delete ctx.document.createElement});

test('Exit box: hold() stops timers and the game clock, and they carry on where they were',()=>{
  let T=1000;const q=[];const c=vm.createContext({document:{querySelector:()=>null},addEventListener(){},localStorage:{getItem:()=>null,setItem(){}},
    Date:{now:()=>T},setTimeout:(f,ms)=>{const t={f,at:T+ms};q.push(t);return t},clearTimeout:t=>{const i=q.indexOf(t);if(i>=0)q.splice(i,1)}});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','shared.js'),'utf8'),c);
  const run=to=>{T=to;q.sort((a,b)=>a.at-b.at);while(q.length&&q[0].at<=T)q.shift().f()},{later,hold,now}=vm.runInContext('({later,hold,now})',c),fired=[];
  later(()=>fired.push('a'),500);const g0=now();
  run(1300);hold(true);assert.equal(q.length,0,'no timer waits while held');
  run(9000);assert.deepEqual(fired,[],'nothing fires while the box is open');assert.equal(now()-g0,300,'the game clock stood still');
  hold(false);run(9199);assert.deepEqual(fired,[]);run(9200);assert.deepEqual(fired,['a'],'fires after the 200 ms that were left');
  assert.equal(now()-g0,500)});
