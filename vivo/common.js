// Live mode only, on top of ../shared.js
// On localhost only, ?ps=PORT points at a test signalling server
const Q=new URLSearchParams(location.search);
const peerOpts=location.hostname==='localhost'&&Q.get('ps')?{host:'localhost',port:+Q.get('ps'),path:'/',secure:false,debug:0}:{debug:0};
const ROOM='lgf-navidad-';
const awake=()=>navigator.wakeLock?.request('screen').catch(()=>{});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)awake()});
