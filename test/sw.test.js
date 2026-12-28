const test=require('node:test'),assert=require('node:assert'),vm=require('vm'),fs=require('fs'),path=require('path');
// A tiny fake of the service worker world: one cache, a network that can be switched off
const world=()=>{const store=new Map(),on={},key=r=>typeof r==='string'?r:r.url,bare=u=>u.split('?')[0];let online=true;
  const cache={addAll:async l=>l.forEach(u=>store.set(u,'cached '+u)),put:async(r,res)=>store.set(key(r),'cached '+res.body),};
  const self={addEventListener:(t,f)=>on[t]=f,skipWaiting(){},clients:{claim:async()=>{}}};
  const ctx=vm.createContext({self,caches:{open:async()=>cache,keys:async()=>[],delete:async()=>{},match:async r=>store.get(key(r))},
    fetch:async r=>{if(!online)throw new TypeError('offline');return{ok:true,body:key(r),clone(){return this}}},Response:{error:()=>'error'}});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),ctx);
  const get=async(url,mode)=>{let p;on.fetch({request:{method:'GET',url,mode},respondWith:x=>p=x});const r=await p;return r.body||r};
  return{on,get,store,off:()=>online=false}};

test('Service worker: network first, then the kept copy when the wifi is gone',async()=>{
  const w=world();await new Promise(r=>w.on.install({waitUntil:p=>p.then(r)}));
  assert.equal(await w.get('shared.js?v=11'),'shared.js?v=11','online: straight from the network');
  w.off();
  assert.equal(await w.get('shared.js?v=12'),'cached shared.js?v=11','offline: the newest kept copy of the file');
  assert.equal(await w.get('arbol.js?v=3'),'cached arbol.js','offline: the copy kept at install');
  assert.equal(await w.get('https://x/?j=abc','navigate'),'cached ./','offline: a page opens the main page');
  assert.equal(await w.get('nada.js'),'error')});
