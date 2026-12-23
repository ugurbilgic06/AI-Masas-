// Ses örnekleri: üç sayma sesi, ardından "adım bitti". Tarayıcıda üretilir, dosya yok.
{let c=null;
const ac=()=>(c||=new (window.AudioContext||window.webkitAudioContext)());
function ton(t,f,sure,guc){const o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(guc,t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+sure);o.connect(g).connect(c.destination);o.start(t);o.stop(t+sure+0.05)}
function tik(t,f,guc){const n=Math.floor(c.sampleRate*0.07),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(n*0.12));const s=c.createBufferSource(),q=c.createBiquadFilter(),g=c.createGain();s.buffer=b;q.type="bandpass";q.frequency.value=f;q.Q.value=9;g.gain.value=guc;s.connect(q).connect(g).connect(c.destination);s.start(t);ton(t,f*0.5,0.05,guc*0.05)}
const SES={
 tahta:{say:t=>tik(t,1500,2.4),bitti:t=>{tik(t,900,2.6);tik(t+0.13,1350,2.6);ton(t+0.13,330,0.18,0.12)}},
 kalimba:{say:t=>{ton(t,659,0.35,0.22);ton(t,1318,0.18,0.05)},bitti:t=>[523,659,784,1047].forEach((f,i)=>{ton(t+i*0.11,f,0.6,0.2);ton(t+i*0.11,f*3,0.12,0.03)})},
 can:{say:t=>ton(t,1568,0.25,0.12),bitti:t=>[[1,0.22,1.4],[2.76,0.08,0.9],[5.4,0.03,0.5]].forEach(([k,g,s])=>ton(t,880*k,s,g))}};
document.addEventListener("click",async e=>{const b=e.target.closest(".dinle");if(!b)return;try{const x=ac();await x.resume();const t=x.currentTime+0.06,s=SES[b.dataset.ses];[0,0.42,0.84].forEach(d=>s.say(t+d));s.bitti(t+1.4);b.classList.add("cal");b.textContent="Çalıyor";clearTimeout(b._z);b._z=setTimeout(()=>{b.classList.remove("cal");b.textContent="Dinle"},2400)}catch(err){b.textContent="Çalmadı"}});}
