// Run with: node --test
const test=require('node:test'),assert=require('node:assert/strict');
const {Engine,CH}=require('../arbol.js'),hyp=Math.hypot;

// A simple player: keeps throwing, picks up its own chancletas and circles the tree
const play=(chs,lv=1)=>{const g=new Engine(chs.map(ch=>({name:'',ch})),1200,800,()=>{},lv);let t=0;
  while(!(g.over&&g.over.t<0)&&t<900){
    for(const p of g.P){p.hold=true;let tx=g.T.x+Math.cos(t*.5+p.i)*150,ty=g.T.y+Math.sin(t*.5+p.i)*120;
      const c=p.c.am&&!p.ammo&&g.C.find(c=>c.s==='floor'&&c.p===p&&!c.under);if(c){tx=c.x;ty=c.y}
      g.input(p.i,(tx-p.x)/60,(ty-p.y)/60)}
    g.step(1/30);t+=1/30;
    assert.ok(g.tree>=0&&g.tree<=100);
    for(const o of[...g.P,...g.E])assert.ok(Number.isFinite(o.x)&&Number.isFinite(o.y))}
  return{g,t}};

test('Salva el árbol: every character can finish a game alone',()=>{
  for(const ch of Object.keys(CH)){const{g,t}=play([ch]);
    assert.ok(g.over,`${ch} finished`);assert.ok(t<600,`${ch} took ${Math.round(t)} s`);
    assert.ok(g.over.win||g.tree===0)}});

test('Salva el árbol: a full family of 10 finishes too',()=>{
  const{g}=play(Object.keys(CH));assert.ok(g.over);assert.ok(g.wave>=1)});

test('Salva el árbol: a game that ends in a win reached the last wave',()=>{
  const{g}=play(['mama']);if(g.over.win)assert.equal(g.wave,require('../arbol.js').LAST)});
