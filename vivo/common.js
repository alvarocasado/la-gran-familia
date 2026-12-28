// Live mode only, on top of ../shared.js
const INKS=['#1a1440','#d9263e','#43b649','#e8a200','#7b2f7f','#8a4f22'];
const LANES=['#d9263e','#0d8a83','#7b2f7f','#c25a00','#1f5fbf','#b8377f','#4d7a1f','#8a4f22','#3b3f9c','#a1262f','#0b6e8f','#6b4fb3'];
// Drawings travel as [{c:ink index, p:[x,y,x,y...] in 0..1000}]
const paint=(cv,st)=>{const w=cv.width=cv.height=Math.round(cv.clientWidth*Math.min(devicePixelRatio||1,2))||600,x=cv.getContext('2d');x.lineCap=x.lineJoin='round';x.lineWidth=.014*w;for(const s of st){x.strokeStyle=INKS[s.c]||INKS[0];x.beginPath();for(let i=0;i<s.p.length;i+=2)x[i?'lineTo':'moveTo'](s.p[i]*w/1000,s.p[i+1]*w/1000);if(s.p.length<3)x.lineTo(s.p[0]*w/1000+.1,s.p[1]*w/1000);x.stroke()}};
// On localhost only, ?ps=PORT points at a test signalling server
const Q=new URLSearchParams(location.search);
const peerOpts=location.hostname==='localhost'&&Q.get('ps')?{host:'localhost',port:+Q.get('ps'),path:'/',secure:false,debug:0}:{debug:0};
const ROOM='lgf-navidad-';
const awake=()=>navigator.wakeLock?.request('screen').catch(()=>{});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)awake()});
