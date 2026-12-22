import { createRequire } from "node:module"; import http from "node:http"; import { readFileSync, existsSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const T={html:"text/html; charset=utf-8",webp:"image/webp"};
const s=http.createServer((q,r)=>{const y="sayfa"+(q.url.split("?")[0]==="/"?"/index.html":q.url.split("?")[0]);if(!existsSync(y)){r.writeHead(404);return r.end()}r.writeHead(200,{"content-type":T[y.split(".").pop()]||"text/plain"});r.end(readFileSync(y))}).listen(8099);
let ok=0,kot=0;const bak=(ad,k,ek="")=>{k?ok++:kot++;console.log(k?"  tamam":"  KALDI",ad,k?"":ek)};
const sahte=({depo={},gec=0,yorum="available",dbYok=false,hataSay=0,yorumHata=""})=>{
  const D=new Map(Object.entries(depo));let ayni=0;window.__enCok=0;window.__yazma=[];window.__D=D;window.__yorum=[];let hata=hataSay;
  const snap=(id,d)=>({id,exists:!!d,data:()=>d&&Object.freeze(structuredClone(d)),metadata:{fromCache:false}});
  const db={doc:p=>({set:async d=>{ayni++;window.__enCok=Math.max(window.__enCok,ayni);await new Promise(r=>setTimeout(r,40));ayni--;if(hata>0){hata--;throw{code:"unavailable"}}D.set(p,structuredClone(d));window.__yazma.push(p)}}),
    collection:c=>({get:async()=>({docs:[...D].filter(([k])=>k.startsWith(c+"/")).map(([k,v])=>snap(k.split("/")[1],v)),metadata:{fromCache:false}})})};
  const co={canSendToClaude:async()=>yorum,anchorFor:async()=>({path:"h1",x:0,y:0}),sendToClaude:async a=>{if(yorumHata)throw{code:yorumHata};window.__yorum.push(a);return{threadId:"t",commentId:"c"}}};
  window.claude={use:async ad=>{await new Promise(r=>setTimeout(r,gec));return ad==="db"?(dbYok?null:db):ad==="comments"?(yorum==="yok"?null:co):null}}};
const t=await chromium.launch();
async function sayfa(sec,ek={}){const c=ek.c||await t.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,...ek.ctx});const p=await c.newPage();p.hatalar=[];p.on("pageerror",e=>p.hatalar.push(e.message));if(sec)await p.addInitScript(sahte,sec);await p.goto("http://localhost:8099/");await p.waitForTimeout(sec?.gec?50:150);return p}
const sec=(p,id)=>p.locator(`label:has(#${id})`).first().tap();
console.log("1 kayıt ve geri yükleme");
const gonder=async p=>{await p.tap("#gonder");await p.waitForTimeout(150);if(/Yine de/.test(await p.textContent("#gonder")))await p.tap("#gonder")};
{const p=await sayfa({});const D=()=>p.evaluate(()=>Object.fromEntries(window.__D));
 bak("on bir soru",await p.locator(".ilmek a").count()===11&&await p.textContent("#hoca .sn")==="Soru 5 / 11",await p.textContent("#hoca .sn"));bak("ayrıntı gizli",await p.locator("#ayrinti").isHidden());
 await sec(p,"gorunus-vitrin");bak("kendi parçaları gizli",await p.locator("#parca-urun").evaluate(e=>e.closest("label").hidden)&&!(await p.locator("#parca-isik").evaluate(e=>e.closest("label").hidden)));
 await sec(p,"parca-isik");await sec(p,"parca-yama");await sec(p,"hoca-ip");await sec(p,"goster-model");await sec(p,"ust-pahali");await sec(p,"ust-akici");await sec(p,"ust-sicak");await p.fill("#begeni-baska","Notion");await p.waitForTimeout(1300);
 let d=await D();bak("görünüş yazıldı",d["grup1/gorunus"]?.secim.gorunus==="vitrin",JSON.stringify(d["grup1/gorunus"]));bak("okunur metin",d["grup1/gorunus"]?.okunur==="Hangi görünüşle gidelim? Vitrin",d["grup1/gorunus"]?.okunur);
 bak("çoklu seçim",JSON.stringify(d["grup1/parca"]?.secim.parca)==='["isik","yama"]',JSON.stringify(d["grup1/parca"]));bak("en çok iki",JSON.stringify(d["grup1/ust"]?.secim.ust)==='["akici","sicak"]',JSON.stringify(d["grup1/ust"]));bak("serbest metin",d["grup1/begeni"]?.ek==="Notion");
 bak("aynı anda tek yazma",await p.evaluate(()=>window.__enCok)===1);bak("sayaç",/^6 \/ 11 yanıt/.test(await p.textContent("#durum")),await p.textContent("#durum"));
 // istememek
 await sec(p,"gorunus-olmasin-dergi");await sec(p,"gorunus-olmasin-vitrin");await p.waitForTimeout(250);d=await D();bak("istemezsem seçim kalkar",!(await p.isChecked("#gorunus-vitrin"))&&/Olmasın: Vitrin, Dergi/.test(d["grup1/gorunus"].okunur),d["grup1/gorunus"].okunur);
 await sec(p,"gorunus-vitrin");await p.waitForTimeout(250);bak("seçersem istemem kalkar",!(await p.isChecked("#gorunus-olmasin-vitrin"))&&await p.isChecked("#gorunus-olmasin-dergi"));
 // ikinci dokunuş
 await sec(p,"hoca-ip");await p.waitForTimeout(200);bak("ikinci dokunuş kaldırır",!(await p.isChecked("#hoca-ip"))&&JSON.stringify((await D())["grup1/hoca"].secim)==="{}");await sec(p,"hoca-ip");await p.waitForTimeout(200);bak("üçüncü dokunuş seçer",await p.isChecked("#hoca-ip"));
 // bugünkü defter
 await sec(p,"gorunus-defter");await p.waitForTimeout(150);bak("defterde ayrıntı çıkar",await p.locator("#ayrinti").isVisible()&&await p.textContent("#kapsam .sn")==="Soru 12 / 12",await p.textContent("#kapsam .sn"));await sec(p,"ayrinti-zemin-gitsin");await p.waitForTimeout(250);bak("ayrıntı okunur",/Krem zemin: gitsin/.test((await D())["grup1/ayrinti"]?.okunur),(await D())["grup1/ayrinti"]?.okunur);
 await sec(p,"gorunus-sahne");await p.waitForTimeout(400);d=await D();bak("sahnede ayrıntı düşer, ışık düşer",JSON.stringify(d["grup1/ayrinti"].secim)==="{}"&&JSON.stringify(d["grup1/parca"].secim.parca)==='["yama"]',JSON.stringify([d["grup1/ayrinti"],d["grup1/parca"]]));
 await sec(p,"parca-sen");await p.waitForTimeout(200);bak("hiçbiri ötekileri kaldırır",JSON.stringify((await D())["grup1/parca"].secim.parca)==='["sen"]');await sec(p,"parca-urun");await sec(p,"gorunus-vitrin");await p.waitForTimeout(250);
 await sec(p,"ekran-hepsi");await sec(p,"ekran-hic");await p.waitForTimeout(200);bak("hepsi ile hiçbiri birlikte olmaz",JSON.stringify((await D())["grup1/ekran"].secim.ekran)==='["hic"]');
 // gönderme
 await p.tap("#gonder");await p.waitForTimeout(200);bak("boş soru uyarısı",/soru boş/.test(await p.textContent("#durum"))&&await p.textContent("#gonder")==="Yine de gönder"&&(await p.evaluate(()=>window.__yorum.length))===0,await p.textContent("#durum"));
 await p.tap("#gonder");await p.waitForTimeout(800);const y=await p.evaluate(()=>window.__yorum);bak("sohbete gitti",y.length===1&&/Vitrin/.test(y[0].text)&&/6\/11/.test(y[0].text),JSON.stringify(y));bak("gönderim belgesi",await p.evaluate(()=>window.__D.get("gonderim/grup1")?.yanit)===6);bak("ulaştı yazısı, düğme kilitli",/Bana ulaştı/.test(await p.textContent("#durum"))&&await p.isDisabled("#gonder")&&await p.textContent("#gonder")==="Gönderildi",await p.textContent("#durum"));console.log(y[0]?.text);
 await sec(p,"yon-dik");await p.waitForTimeout(150);bak("değişince yeniden gönder",await p.isEnabled("#gonder")&&await p.textContent("#gonder")==="Yeniden gönder",await p.textContent("#gonder"));
 const depo=await D();bak("hata yok",!p.hatalar.length,p.hatalar.join());
 const p2=await sayfa({depo});await p2.waitForTimeout(200);bak("başka cihazda geri geldi",await p2.isChecked("#gorunus-vitrin")&&await p2.isChecked("#hoca-ip")&&await p2.isChecked("#gorunus-olmasin-dergi")&&await p2.inputValue("#begeni-baska")==="Notion");bak("açılışta yazma yok",(await p2.evaluate(()=>window.__yazma.length))===0);
 await sec(p2,"hoca-ip");await p2.waitForTimeout(200);bak("geri gelen yanıt da kaldırılır",!(await p2.isChecked("#hoca-ip")))}
console.log("2 kayıt geç gelirse");
{const p=await sayfa({gec:1500,depo:{"grup1/gorunus":{secim:{gorunus:"dergi"},ek:"",not:""},"grup1/hoca":{secim:{hoca:"usta"},ek:"",not:""}}});await sec(p,"gorunus-sahne");await p.waitForTimeout(2200);bak("dokunulan korunur",await p.isChecked("#gorunus-sahne")&&await p.evaluate(()=>window.__D.get("grup1/gorunus").secim.gorunus)==="sahne");bak("dokunulmayan gelir",await p.isChecked("#hoca-usta"))}
console.log("3 geçici hata");
{const p=await sayfa({hataSay:1});await sec(p,"gorunus-dokuma");await p.waitForTimeout(2600);bak("yeniden denedi",await p.evaluate(()=>window.__D.get("grup1/gorunus")?.secim.gorunus)==="dokuma",await p.textContent("#durum"))}
console.log("4 sohbet kapalı");
{const p=await sayfa({yorum:"no_session"});await sec(p,"gorunus-vitrin");await p.waitForTimeout(200);await gonder(p);await p.waitForTimeout(500);bak("tamam yaz der",/tamam/.test(await p.textContent("#durum")),await p.textContent("#durum"));bak("kopya gizli",await p.locator("#kopya").isHidden())}
console.log("5 onay verilmezse");
{const p=await sayfa({yorumHata:"consent_required"});await sec(p,"gorunus-vitrin");await p.waitForTimeout(200);await gonder(p);await p.waitForTimeout(500);bak("tamam yaz der",/tamam/.test(await p.textContent("#durum")),await p.textContent("#durum"))}
console.log("6 kayıt hiç yoksa");
{const p=await sayfa(null);await sec(p,"gorunus-vitrin");await gonder(p);await p.waitForTimeout(600);bak("kopya açılır",await p.locator("#kopya").isVisible()&&/Vitrin/.test(await p.inputValue("#kopya-metin")),await p.textContent("#durum"));bak("hata yok",!p.hatalar.length,p.hatalar.join())}
console.log("7 büyütme");
{const p=await sayfa({});await p.locator('.buyut[data-g="sahne"][data-i="1"]').tap();await p.waitForTimeout(500);bak("açıldı",await p.locator("dialog[open]").count()===1&&await p.textContent("#p-ad")==="Sahne");bak("derse kaydı",await p.textContent("#p-ote")==="Ana sayfa",await p.textContent("#p-ote"));await p.screenshot({path:"cik/s-pencere.png"});await p.tap("#p-ote");await p.waitForTimeout(700);bak("ana sayfaya geçti",await p.textContent("#p-ote")==="Canlı ders");await p.tap("#p-sec");await p.waitForTimeout(600);bak("seçildi ve kapandı",await p.isChecked("#gorunus-sahne")&&await p.locator("dialog[open]").count()===0)}
{const p=await sayfa({});await p.locator('.buyut[data-g="duzen"][data-i="0"]').tap();await p.waitForTimeout(500);bak("düzen açıldı, seçilmedi",await p.textContent("#p-ad")==="Kamera bütün ekranda"&&!(await p.isChecked("#duzen-tam")),await p.textContent("#p-ad"));await p.tap("#p-ote");await p.waitForTimeout(700);await p.tap("#p-ote");await p.waitForTimeout(700);bak("üçüncü yerleşim",await p.textContent("#p-ad")==="Çizim büyük, kamera küçük",await p.textContent("#p-ad"));await p.tap("#p-sec");await p.waitForTimeout(500);bak("düzen seçildi",await p.isChecked("#duzen-adim"))}
console.log("8 genişlikler ve dokunma alanı");
for(const w of [320,360,390,720,1280]){const p=await sayfa({},{ctx:{viewport:{width:w,height:800}}});const r=await p.evaluate(()=>({t:document.documentElement.scrollWidth-innerWidth,k:[...document.querySelectorAll("label:has(input[type=radio],input[type=checkbox]),button,summary")].filter(e=>e.offsetParent).map(e=>{const b=e.getBoundingClientRect();return[e.textContent.trim().slice(0,20),Math.round(b.width),Math.round(b.height)]}).filter(x=>x[1]<40||x[2]<44)}));bak(w+" px taşma yok",r.t<=0,r.t);bak(w+" px dokunma alanı",!r.k.length,JSON.stringify(r.k.slice(0,6)))}
console.log(ok,"tamam",kot,"kaldı");await t.close();s.close();
