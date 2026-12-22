// Mantia sunucusu uçtan uca (tarayıcısız): durum ve bölge kapıları, günlük burç, kişisel yorum ve uyum (abonelik
// kapısı ve önbellek), canlı okuma (kahve: sembol, yakın çekim, bekleyen zamanlayıcı, okuma özeti; tarot: uygulamanın
// çektiği kartlar; I Ching: çizgi), bölge kapısı, bildirim, veri silme, yönetim sayfası ve gelir monitörü.
// Önce: mantia/deneme/baslat.sh. Çalıştırma: node mantia/deneme/sunucu.mjs   (yaklaşık 1,5 dakika)
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { D, KOD, MODEL, SUNUCU, KARE, HARITA, HARITA2, al, ayarla, bekle, bugun, canli, d1, gonder, kok, kontrol, modelGunlugu, ozet } from "./ortak.mjs";

const eskiRc = (() => { try { return JSON.parse(readFileSync(`${D}/kayit/rc-durum.json`, "utf8")); } catch { return {}; } })();
try {
  // Yönetim sayfası kaydederken bütün ayarları saklar: yerel veritabanında kalmış eski ülke listesi yerine koddaki varsayılan yazılır.
  const kapaliUlke = readFileSync(new URL("../sunucu/worker.js", import.meta.url), "utf8").match(/kapali_ulke: "([^"]+)"/)[1];
  await ayarla({ satis_acik: "1", rc_ios: "appl_yerel_sahte", rc_android: "goog_yerel_sahte", kapali_ulke: kapaliUlke });
  await fetch(MODEL + "/ayar?bekle=1&metin_hata=0");

  console.log("Sağlık ve durum");
  const s = await al("/api/saglik");
  const surum = readFileSync(new URL("../sunucu/worker.js", import.meta.url), "utf8").match(/const SURUM = "([^"]+)"/)[1];
  kontrol(`sağlık ${surum}`, s.j?.ok && s.j.surum === surum, JSON.stringify(s.j));
  const ucretsiz = `deneme-ucretsiz-${kok}`;
  const d = await al(`/api/durum?cihaz=${ucretsiz}&platform=android&surum=1.0.0`);
  kontrol("ücretsiz plan, 3 dk", d.j?.plan === "ucretsiz" && d.j.kalan_sn === 180 && d.j.hak_sn === 180, JSON.stringify(d.j).slice(0, 200));
  kontrol("planlar plus/pro dakikası", d.j?.planlar?.plus_dk === 20 && d.j?.planlar?.pro_dk === 60, JSON.stringify(d.j?.planlar));
  kontrol("satış açık, dakika paketleri", d.j?.satis === true && d.j?.paketler?.mantia_dk_15 === 15 && d.j?.paketler?.mantia_dk_45 === 45, JSON.stringify(d.j?.paketler));
  kontrol("servis açık", d.j?.servis === true, d.j?.servis_neden);
  const tr = await al(`/api/durum?cihaz=${ucretsiz}&_ulke=TR`);
  kontrol("Türkiye kapalı, satış yok", tr.j?.bolge?.kapali === true && tr.j.satis === false && tr.j.rc === null, JSON.stringify(tr.j?.bolge));
  const digerKapali = await Promise.all(["RU", "BY", "MM", "AF", "CH"].map((u) => al(`/api/durum?cihaz=${ucretsiz}&_ulke=${u}`)));
  kontrol("Gemini'nin izin vermediği ülkeler ve İsviçre kapalı", digerKapali.every((x) => x.j?.bolge?.kapali === true), JSON.stringify(digerKapali.map((x) => x.j?.bolge?.kapali)));
  const pa = await al(`/api/durum?cihaz=${ucretsiz}&_ulke=US&_eyalet=PA&_sehir=Philadelphia`);
  kontrol("Pennsylvania: ücretli bölüm kapalı", pa.j?.bolge?.kapali === false && pa.j.bolge.ucretli_kapali === true && pa.j.satis === false, JSON.stringify(pa.j?.bolge));
  const bal = await al(`/api/durum?cihaz=${ucretsiz}&_ulke=US&_eyalet=MD&_sehir=Baltimore`);
  const ann = await al(`/api/durum?cihaz=${ucretsiz}&_ulke=US&_eyalet=MD&_sehir=Annapolis`);
  kontrol("Baltimore kapalı, Maryland'in geri kalanı açık", bal.j?.bolge?.ucretli_kapali === true && ann.j?.bolge?.ucretli_kapali === false && ann.j.satis === true);
  const ny = await al(`/api/durum?cihaz=${ucretsiz}&_ulke=US&_eyalet=NY&_sehir=New%20York`);
  const de = await al(`/api/durum?cihaz=${ucretsiz}&_ulke=DE`);
  kontrol("New York ve Almanya açık", ny.j?.bolge?.kapali === false && !ny.j.bolge.ucretli_kapali && de.j?.bolge?.kapali === false && !de.j.bolge.ucretli_kapali);
  const davet = await al(`/api/davet?cihaz=${ucretsiz}`);
  kontrol("davet kapalı", davet.j?.ok && davet.j.acik === false, JSON.stringify(davet.j));

  console.log("Günlük burç");
  d1(`DELETE FROM burc WHERE tarih = '${bugun}'`); // önceki denemenin üretimi sayılmasın
  d1(`DELETE FROM ip_gun WHERE gun = '${bugun}'; DELETE FROM gunluk WHERE gun = '${bugun}'`); // aynı gün önceki denemelerin süresi ağ ve gün sınırını doldurmasın
  const gunlukBas = (await modelGunlugu()).length - 1;
  const g1 = await al(`/api/gunluk?isaret=leo&tarih=${bugun}&dil=en`);
  kontrol("günlük burç yazıldı", g1.j?.ok && g1.j.metin?.length > 50 && g1.j.isaret === "leo", JSON.stringify(g1.j).slice(0, 160));
  kontrol("günlük burç önbelleğe açık", (g1.h.get("cache-control") || "").includes("public"), g1.h.get("cache-control"));
  const g2 = await al(`/api/gunluk?isaret=pisces&tarih=${bugun}&dil=en`);
  const gunlukIstek = (await modelGunlugu()).slice(gunlukBas).filter((x) => x.includes("metin gunluk") && x.includes("dil=English")).length;
  kontrol("ikinci burç aynı üretimden (tek model isteği)", g2.j?.ok && gunlukIstek === 1, "istek=" + gunlukIstek);
  const gModel = (await modelGunlugu()).slice(gunlukBas).find((x) => x.includes("metin gunluk"));
  kontrol("gök verisi sunucudan (istemciden değil)", gModel && !/gok=0kr/.test(gModel), gModel);
  const gEs = await al(`/api/gunluk?isaret=leo&tarih=${bugun}&dil=es`);
  kontrol("İspanyolca burç ayrı üretim", gEs.j?.ok && (await modelGunlugu()).slice(gunlukBas).some((x) => x.includes("metin gunluk") && x.includes("dil=Spanish")));
  const gTr = await al(`/api/gunluk?isaret=leo&tarih=${bugun}&dil=de&_ulke=TR`);
  kontrol("kapalı ülkede yeni üretim yok", gTr.http === 403, String(gTr.http));
  const gEski = await al(`/api/gunluk?isaret=leo&tarih=2020-01-01&dil=en`);
  kontrol("eski tarih reddedilir", gEski.http === 400);

  console.log("Kişisel yorum ve uyum");
  const yorumGovde = (cihaz) => ({ cihaz, tarih: bugun, harita: HARITA, transit: "Venus conjunct Midheaven (0.4°, applying)", gok: "Moon in Taurus", dil: "en", platform: "android", surum: "1.0.0" });
  const y0 = await gonder("/api/yorum", yorumGovde(ucretsiz));
  kontrol("ücretsiz planda kişisel yorum yok (402)", y0.http === 402 && y0.j?.kod === "abonelik", JSON.stringify(y0.j));
  const abone = `deneme-plus-${kok}`;
  const rc = { ...eskiRc, [abone]: { entitlements: { plus: { expires_date: new Date(Date.now() + 25 * 86400e3).toISOString(), purchase_date: new Date(Date.now() - 5 * 86400e3).toISOString(), product_identifier: "mantia_plus_aylik" } }, subscriptions: { mantia_plus_aylik: { is_sandbox: true } }, non_subscriptions: {} } };
  writeFileSync(`${D}/kayit/rc-durum.json`, JSON.stringify(rc));
  const dp = await al(`/api/durum?cihaz=${abone}&yokla=1&platform=ios&surum=1.0.0`);
  kontrol("Plus abonesi: 20 dk", dp.j?.plan === "plus" && dp.j.hak_sn === 1200, JSON.stringify(dp.j).slice(0, 200));
  const y1 = await gonder("/api/yorum", yorumGovde(abone));
  kontrol("kişisel yorum yazıldı", y1.j?.ok && y1.j.metin?.length > 60 && !!y1.j.baslik, JSON.stringify(y1.j).slice(0, 160));
  const yOnce = (await modelGunlugu()).filter((x) => x.includes("metin yorum")).length;
  const y2 = await gonder("/api/yorum", yorumGovde(abone));
  const ySonra = (await modelGunlugu()).filter((x) => x.includes("metin yorum")).length;
  kontrol("aynı gün aynı yorum önbellekten", y2.j?.metin === y1.j?.metin && yOnce === ySonra, `${yOnce}→${ySonra}`);
  const yPa = await gonder("/api/yorum?_ulke=US&_eyalet=PA", yorumGovde(abone));
  kontrol("Pennsylvania'da kişisel yorum kapalı", yPa.http === 403 && yPa.j?.kod === "bolge", JSON.stringify(yPa.j));
  const yKisa = await gonder("/api/yorum", { ...yorumGovde(abone), harita: "Sun Leo" });
  kontrol("doğum bilgisi yoksa yorum yok", yKisa.http === 400 && yKisa.j?.kod === "profil");
  const u1 = await gonder("/api/uyum", { cihaz: abone, a: HARITA, b: HARITA2, iliski: "partner", dil: "en" });
  kontrol("uyum yorumu yazıldı", u1.j?.ok && u1.j.metin?.length > 60, JSON.stringify(u1.j).slice(0, 160));
  await fetch(MODEL + "/ayar?metin_hata=1");
  const uHata = await gonder("/api/uyum", { cihaz: abone, a: HARITA, b: HARITA2, iliski: "friend", dil: "en" });
  await fetch(MODEL + "/ayar?metin_hata=0");
  kontrol("model hatasında açık neden", uHata.j?.ok === false && uHata.j.kod === "model" && /try again/.test(uHata.j.neden || ""), JSON.stringify(uHata.j));
  const yorumKayit = d1(`SELECT tur, COUNT(*) AS n FROM yorum WHERE cihaz = '${abone}' GROUP BY tur ORDER BY tur`);
  kontrol("yorumlar cihaz başına saklandı", JSON.stringify(yorumKayit) === JSON.stringify([{ tur: "gun", n: 1 }, { tur: "uyum", n: 1 }]), JSON.stringify(yorumKayit));

  // Buradan numerolojiye kadar yorumu yazılmayan düzen: rehber araçlarla kendi okur (not_acik 0; model yazamayınca da böyle
  // sürer). Yorumu yazılıp anlatılan düzenin denemeleri yorumlar.mjs'te.
  await ayarla({ not_acik: "0" });
  console.log("Canlı okuma: kahve");
  const kc = `deneme-kahve-${kok}`;
  const k = await canli({ cihaz: kc, tur: "kahve", rehber: "orion", niyet: "Will I find my way at work?", baglam: HARITA + "\nToday's transits: Venus conjunct Midheaven\nSky now: Moon in Taurus" });
  const hz = await k.bekleHazir();
  kontrol("okuma açıldı (mantia.hazir)", !!hz && hz.kalan_sn === 180, JSON.stringify(k.durdu || hz));
  kontrol("rehber selamladı", await k.bekleYanit(1));
  const mg1 = await modelGunlugu();
  const okumaSatiri = mg1.filter((x) => x.includes(" okuma ")).at(-1) || "";
  kontrol("talimat: kahve, Orion, eğlence, YZ, kriz hattı, bağlam", /okuma kahve rehber=Orion eglence=true yz=true kriz=true baglam=true/.test(okumaSatiri), okumaSatiri);
  const ayarSatiri = mg1.filter((x) => x.includes("session.update")).at(-1) || "";
  kontrol("7 araç ve Orion'un sesi (Charon)", /araclar=show_on_screen,ask_for_closeup,set_timer,save_symbol,save_card,save_line,finish_reading/.test(ayarSatiri) && /ses=Charon/.test(ayarSatiri), ayarSatiri);
  const selam = mg1.filter((x) => x.includes("response.create")).at(-1) || "";
  kontrol("selam: Mantia'nın YZ rehberi olarak tanıtır", /introduce yourself as Orion, Mantia's AI guide/.test(selam), selam);
  await bekle(5200);
  k.konus();
  const yaz = await k.bekleArac("yaz");
  const sembol = await k.bekleArac("sembol");
  kontrol("ekran notu ve sembol", yaz?.metin === "Bird near the rim" && sembol?.metin === "Bird near the rim" && sembol?.anlam === "News is on its way", JSON.stringify(k.arac));
  kontrol("altyazı geliyor", k.altyazi.length > 20, k.altyazi.slice(0, 80));
  await bekle(5600);
  k.konus();
  const yakin = await k.bekleArac("yakin");
  kontrol("yakın çekim isteği", !!yakin, JSON.stringify(k.arac.map((x) => x.ad)));
  k.ws.send(JSON.stringify({ type: "yakin", d: KARE }));
  await bekle(800);
  kontrol("yakın çekim modele resim olarak gitti", (await modelGunlugu()).some((x) => /oge message input_image:\d+KB/.test(x)));
  await bekle(4800);
  k.konus();
  const zaman = await k.bekleArac("zamanlayici");
  kontrol("bekleyen zamanlayıcı (3 dk)", zaman?.sn === 180 && zaman.bekle === true && zaman.etiket === "Cup cooling", JSON.stringify(zaman));
  await bekle(5600);
  k.konus();
  const bitti = await k.bekleArac("bitti");
  kontrol("okuma özeti deftere", (bitti?.metin || "").startsWith("Your cup shows movement"), JSON.stringify(bitti));
  await bekle(1500);
  await k.kapat();
  kontrol("bitir: mantia.durdu", !!k.durdu, JSON.stringify(k.durdu));
  await bekle(1500);
  const ot = d1(`SELECT okuma, rehber, yanit, bulunan, kapanis, dil, platform, sure_sn, kare, yakin FROM oturum WHERE cihaz = '${kc}'`)[0];
  let bulunan = {};
  try { bulunan = JSON.parse(ot?.bulunan || "{}"); } catch {}
  kontrol("oturum kaydı: kahve/orion, yanıtlar, bulunanlar", ot?.okuma === "kahve" && ot.rehber === "orion" && ot.yanit >= 5 && ot.dil === "en" && ot.yakin === 1 && bulunan.sembol === 1 && bulunan.ozet === true, JSON.stringify(ot));
  const dk = await al(`/api/durum?cihaz=${kc}`);
  kontrol("kullanılan süre ücretsiz hakdan düştü", dk.j?.kalan_sn < 180 && dk.j.kalan_sn >= 180 - (ot?.sure_sn || 0) - 1, `kalan=${dk.j?.kalan_sn} sure=${ot?.sure_sn}`);

  console.log("Canlı okuma: tarot (uygulamanın çektiği kartlar)");
  const tc = `deneme-tarot-${kok}`;
  const t = await canli({ cihaz: tc, tur: "tarot", rehber: "nova", acilim: "uclu", cekilen: "tower:0:past,star:0:present,three-of-cups:1:future", niyet: "New job?" });
  kontrol("tarot açıldı", !!(await t.bekleHazir()));
  await t.bekleYanit(1);
  const tSelam = (await modelGunlugu()).filter((x) => x.includes("response.create")).at(-1) || "";
  kontrol("selam: kartlar çekildi, soruyu sorar", /their cards are dr/.test(tSelam), tSelam);
  const tOkuma = (await modelGunlugu()).filter((x) => x.includes(" okuma ")).at(-1) || "";
  kontrol("tarot talimatı ve Nova (Zephyr)", /okuma tarot rehber=Nova/.test(tOkuma) && (await modelGunlugu()).filter((x) => x.includes("session.update")).at(-1).includes("ses=Zephyr"), tOkuma);
  await bekle(5200);
  t.konus();
  const tYaz = await t.bekleArac("yaz");
  await bekle(600);
  const kartCikti = (await modelGunlugu()).filter((x) => x.includes("arac_cikti")).slice(-2).join(" | ");
  kontrol("çekilmiş kartta save_card gerekmez (kart olayı yok)", !!tYaz && !t.arac.some((x) => x.ad === "kart") && kartCikti.includes("not_needed"), kartCikti);
  await t.kapat();

  console.log("Canlı okuma: I Ching");
  const ic = `deneme-iching-${kok}`;
  const ich = await canli({ cihaz: ic, tur: "iching", rehber: "selene" });
  kontrol("I Ching açıldı", !!(await ich.bekleHazir()));
  await ich.bekleYanit(1);
  await bekle(5200);
  ich.konus();
  const cizgi = await ich.bekleArac("cizgi");
  kontrol("çizgi kaydı (7)", cizgi?.deger === 7, JSON.stringify(ich.arac));
  await ich.kapat();

  console.log("Kaldığın yerden devam (Uğur 21 Ara)");
  const dv = await canli({
    cihaz: `deneme-devam-${kok}`, tur: "kahve", rehber: "selene", devam: "1", dondu: "7", semboller: "Bird near the rim",
    ozet: '- Guide: "I can see a bird near the rim, that often points to news."\n- Symbol saved: Bird near the rim (News is on its way).\n- Guide: "Now turn the cup slowly toward the handle."',
  });
  kontrol("devam açıldı", !!(await dv.bekleHazir()));
  kontrol("rehber geri dönene önce konuşur", await dv.bekleYanit(1));
  const dvGunluk = await modelGunlugu();
  const donus = dvGunluk.filter((x) => x.includes("donus-notu")).at(-1) || "";
  kontrol("talimat: 7 dk sonra dönüş, iz (2 rehber satırı, sembol)", /ozet=2satir/.test(donus) && /sure=7 minutes/.test(donus) && /sembol=true/.test(donus), donus);
  const dvSelam = dvGunluk.filter((x) => x.includes("response.create")).at(-1) || "";
  kontrol("selam yok: tekrar hoş geldin, kaldığı yer", /come back to continue/.test(dvSelam) && !/introduce yourself as/.test(dvSelam), dvSelam);
  await dv.kapat();
  const dz = await canli({ cihaz: `deneme-devamsiz-${kok}`, tur: "kahve", ozet: '- Guide: "x"', dondu: "5" });
  await dz.bekleHazir();
  await dz.bekleYanit(1);
  const dzSelam = (await modelGunlugu()).filter((x) => x.includes("response.create")).at(-1) || "";
  kontrol("devam yokken iz ve dönüş yok sayılır (olağan selam)", /introduce yourself as/.test(dzSelam), dzSelam);
  await dz.kapat();

  console.log("Rehberin hafızası ve defterden devam (Mirac 21 Ara)");
  const HAFIZA = '- 2 days ago: Tarot reading (they asked: "Will I get the new job?"); cards The Star (present); summary "Hope returning after a hard stretch."\n- 3 weeks ago: Coffee cup reading; symbols Bird, Key';
  const hf = await canli({ cihaz: `deneme-hafiza-${kok}`, tur: "kahve", rehber: "selene", hafiza: HAFIZA });
  kontrol("hafızalı okuma açıldı", !!(await hf.bekleHazir()));
  kontrol("hafızalı rehber selamladı", await hf.bekleYanit(1));
  const hfGunluk = await modelGunlugu();
  const hfNot = hfGunluk.filter((x) => x.includes("hafiza-notu")).at(-1) || "";
  kontrol("talimat: hafıza (2 okuma, tarot)", /satir=2/.test(hfNot) && /tarot=true/.test(hfNot), hfNot);
  const hfSelam = hfGunluk.filter((x) => x.includes("response.create")).at(-1) || "";
  kontrol("selam: tanıdık rehber, uzun tanıtım yok", /read for before/.test(hfSelam) && !/introduce yourself as/.test(hfSelam), hfSelam);
  await hf.kapat();
  const ud = await canli({
    cihaz: `deneme-uzun-${kok}`, tur: "tarot", rehber: "selene", devam: "1", dondu: "4320", kartlar: "star:0:present",
    ozet: '- Guide: "The Star sits at the heart of your spread."\n- The summary saved at the end of that reading: "Hope returning after a hard stretch."',
  });
  kontrol("defterden devam açıldı (3 gün sonra)", !!(await ud.bekleHazir()));
  kontrol("rehber geri dönene önce konuşur (3 gün)", await ud.bekleYanit(1));
  const udGunluk = await modelGunlugu();
  const udNot = udGunluk.filter((x) => x.includes("uzun-donus")).at(-1) || "";
  kontrol("talimat: 3 gün sonra dönüş, özet var, okuma bitmiş sayılmaz", /sure=3 days/.test(udNot) && /ozet=true/.test(udNot) && /bitti=false/.test(udNot), udNot);
  const udSelam = udGunluk.filter((x) => x.includes("response.create")).at(-1) || "";
  kontrol("selam: 3 gün önceki okumaya hoş geldin", /from 3 days ago/.test(udSelam), udSelam);
  await ud.kapat();
  const yil = await canli({ cihaz: `deneme-yil-${kok}`, tur: "kahve", devam: "1", dondu: "9999999", ozet: '- Guide: "x"' });
  await yil.bekleHazir();
  await bekle(1200);
  const yilNot = (await modelGunlugu()).filter((x) => x.includes("uzun-donus") && x.includes("baglanti=")).at(-1) || "";
  kontrol("7 haneli ara yok sayılır (uzun dönüş notu yok)", yilNot === udNot, yilNot);
  await yil.kapat();

  await ayarla({ not_acik: "1" });
  console.log("Sesli numeroloji (Mirac 21 Ara)");
  const sy = await canli({ cihaz: `deneme-sayi-${kok}`, tur: "sayi", rehber: "orion", baglam: "Numbers (calculated by the app):\nLife Path 7, Birthday 3. Name numbers: missing, the full birth name isn't saved.\nPersonal year 9 (2026), personal month 3, personal day 5 (today)." });
  kontrol("numeroloji okuması açıldı", !!(await sy.bekleHazir()));
  kontrol("numerolojide rehber selamladı", await sy.bekleYanit(1));
  const syNot = (await modelGunlugu()).filter((x) => x.includes("sayi-notu")).at(-1) || "";
  kontrol("talimat: numeroloji yöntemi ve sayılar", /yasam=true/.test(syNot) && /yontem=true/.test(syNot), syNot);
  await sy.kapat();

  console.log("El falı (Mirac 21 Ara): ayrı onay, IL/TX/WA'da kapalı");
  const elC = `deneme-el-${kok}`;
  // Yerel wrangler'ın varsayılan konumu Austin, Texas (el falı kapalı); açık yer olarak California taklit edilir.
  const CA = { _ulke: "US", _eyalet: "CA", _sehir: "Los Angeles" };
  const elOnaysiz = await canli({ cihaz: elC, tur: "el", rehber: "selene", ...CA });
  await elOnaysiz.bekleHazir(4000);
  kontrol("el falı onaysız açılmaz", elOnaysiz.durdu?.kod === "el_onay" && !elOnaysiz.hazir, JSON.stringify(elOnaysiz.durdu));
  await elOnaysiz.kapat();
  const elIl = await canli({ cihaz: elC, tur: "el", el_onay: "1", _ulke: "US", _eyalet: "IL", _sehir: "Chicago" });
  await elIl.bekleHazir(4000);
  kontrol("el falı Illinois'te kapalı", elIl.durdu?.kod === "bolge_el" && !elIl.hazir, JSON.stringify(elIl.durdu));
  await elIl.kapat();
  const kahveIl = await canli({ cihaz: elC, tur: "kahve", _ulke: "US", _eyalet: "IL", _sehir: "Chicago" });
  kontrol("Illinois'te kahve falı açık", !!(await kahveIl.bekleHazir()), JSON.stringify(kahveIl.durdu));
  await kahveIl.kapat();
  const elTx = await al(`/api/durum?cihaz=${elC}&_ulke=US&_eyalet=TX&_sehir=Austin`);
  const elCa = await al(`/api/durum?cihaz=${elC}&_ulke=US&_eyalet=CA&_sehir=Los%20Angeles`);
  kontrol("durum: Texas'ta el falı kapalı, California'da açık", elTx.j?.bolge?.el_kapali === true && elTx.j.bolge.ucretli_kapali === false && elCa.j?.bolge?.el_kapali === false, JSON.stringify([elTx.j?.bolge, elCa.j?.bolge]));
  const el = await canli({ cihaz: elC, tur: "el", el_onay: "1", rehber: "selene", niyet: "What does my heart line say?", ...CA });
  kontrol("el falı onayla açıldı", !!(await el.bekleHazir()));
  kontrol("el falında rehber selamladı", await el.bekleYanit(1));
  const elNot = (await modelGunlugu()).filter((x) => x.includes("el-notu")).at(-1) || "";
  kontrol("talimat: el falı yöntemi, yalnız el, ömür okunmaz, genel avuç yasağı yok", /yontem=true/.test(elNot) && /el=true/.test(elNot) && /yasak=false/.test(elNot) && /omur=true/.test(elNot), elNot);
  await el.kapat();
  const kahveNot = (await modelGunlugu()).filter((x) => /\bokuma kahve\b/.test(x)).at(-1) || "";
  kontrol("kahve falında avuç ve yüz yasağı sürüyor (talimat)", /avuc=true/.test(kahveNot), kahveNot);

  // Kriz kuralı: rehber kişinin bulunduğu ülkedeki hattı söyler; listede olmayan ülkede yerel acil hattı.
  const krizHatti = async (ulke) => {
    const c = await canli({ cihaz: `deneme-kriz-${ulke}-${kok}`, tur: "harita", _ulke: ulke });
    await c.bekleHazir();
    await c.kapat();
    return (await modelGunlugu()).filter((x) => x.includes("kriz-hatti")).at(-1) || "";
  };
  const krizler = [await krizHatti("DE"), await krizHatti("CA"), await krizHatti("ZA")];
  kontrol("kriz kuralı kişinin ülkesindeki hattı söyler", /0800 111 0 111/.test(krizler[0]) && !/988/.test(krizler[0]) && /988/.test(krizler[1]) && !/Samaritans/.test(krizler[1]) && /elsewhere local emergency/.test(krizler[2]), krizler.join(" | "));

  console.log("Bölge kapısı ve oturum kuralları");
  const bk = await canli({ cihaz: `deneme-bolge-${kok}`, tur: "kahve", _ulke: "TR" });
  await bk.bekleHazir(4000);
  kontrol("Türkiye'den canlı okuma kapalı", bk.durdu?.kod === "bolge" && !bk.hazir, JSON.stringify(bk.durdu));
  await bk.kapat();
  const kotaC = `deneme-kota-${kok}`;
  d1(`INSERT INTO cihaz (id, ilk, son, kullanilan_sn) VALUES ('${kotaC}', ${Date.now()}, ${Date.now()}, 175)`);
  const kt = await canli({ cihaz: kotaC, tur: "cay" });
  await kt.bekleHazir(4000);
  kontrol("ücretsiz süre bitince kota", kt.durdu?.kod === "kota" && /free live minutes/.test(kt.durdu.neden || ""), JSON.stringify(kt.durdu));
  await kt.kapat();

  console.log("Mağaza incelemesi (Google Play inceleme kodu)");
  d1("DELETE FROM metin_sayac WHERE anahtar LIKE 'inceleme:%'");
  // Aynı gün ikinci çalıştırmada önceki inceleme cihazları toplam tavana sayılmasın (yalnız yerel deneme veritabanı).
  d1("DELETE FROM inceleme");
  const incC = `deneme-inceleme-${kok}`;
  const incKod = "MNTA-TEST-7Q2K-9XWD";
  await ayarla({ inceleme_kod: "-" });
  const incKapali = await gonder("/api/inceleme", { cihaz: incC, kod: incKod, platform: "android" });
  kontrol("inceleme kodu ayarsızken kapalı", incKapali.http === 403 && incKapali.j?.kod === "kapali", JSON.stringify(incKapali.j));
  await ayarla({ inceleme_kod: createHash("sha256").update(incKod.replace(/[^A-Z0-9]/g, "")).digest("hex"), inceleme_dk: "60", inceleme_toplam_dk: "120" });
  const incYanlis = await gonder("/api/inceleme", { cihaz: incC, kod: "MNTA-TEST-0000-0000", platform: "android" });
  kontrol("yanlış inceleme kodu", incYanlis.http === 403 && incYanlis.j?.kod === "yanlis", JSON.stringify(incYanlis.j));
  const incIos = await gonder("/api/inceleme", { cihaz: incC, kod: incKod, platform: "ios" });
  kontrol("iPhone'da inceleme kodu yok (Apple 3.1.1)", incIos.http === 403 && incIos.j?.kod === "kapali", JSON.stringify(incIos.j));
  const incDogru = await gonder("/api/inceleme", { cihaz: incC, kod: " mnta test 7q2k 9xwd ", platform: "android" });
  kontrol("doğru kod (küçük harf, boşluklu) Pro'yu açar", incDogru.j?.ok && incDogru.j.plan === "pro" && incDogru.j.inceleme === true && incDogru.j.kalan_sn === 3600, JSON.stringify(incDogru.j).slice(0, 200));
  const incDurum = await al(`/api/durum?cihaz=${incC}&platform=android`);
  kontrol("durum: inceleme cihazı Pro, dakikalar yarın yenilenir", incDurum.j?.plan === "pro" && incDurum.j.donem === "inceleme" && incDurum.j.yenilenme > Date.now(), JSON.stringify(incDurum.j).slice(0, 200));
  const incYorum = await gonder("/api/yorum", yorumGovde(incC));
  kontrol("inceleme cihazı kişisel yorumu açar", incYorum.j?.ok === true, JSON.stringify(incYorum.j).slice(0, 160));
  d1(`INSERT INTO oturum (id, cihaz, okuma, basla, bitis, sure_sn) VALUES ('inc-${kok}', '${incC}', 'kahve', ${Date.now() - 60000}, ${Date.now()}, 3590)`);
  const incKota = await canli({ cihaz: incC, tur: "kahve" });
  await incKota.bekleHazir(4000);
  kontrol("günlük inceleme dakikası bitince kota", incKota.durdu?.kod === "kota" && /review minutes/.test(incKota.durdu.neden || ""), JSON.stringify(incKota.durdu));
  await incKota.kapat();
  await ayarla({ inceleme_toplam_dk: "61" });
  const incC2 = `deneme-inceleme2-${kok}`;
  const incIkinci = await gonder("/api/inceleme", { cihaz: incC2, kod: incKod, platform: "android" });
  kontrol("bütün inceleme cihazlarının günlük toplam tavanı", incIkinci.j?.ok && incIkinci.j.kalan_sn === 70, JSON.stringify(incIkinci.j).slice(0, 160));
  await gonder("/api/sil", { cihaz: incC2 });
  const incSilindi = await al(`/api/durum?cihaz=${incC2}`);
  kontrol("veri silme inceleme erişimini kaldırır", incSilindi.j?.plan === "ucretsiz" && !incSilindi.j.inceleme, JSON.stringify(incSilindi.j).slice(0, 160));
  // Play erişimi konumdan bağımsız ister: inceleme cihazında ücretli bölümün kapalı olduğu yer açılır, satış yine kapalı.
  await ayarla({ inceleme_toplam_dk: "120" });
  const incC4 = `deneme-inceleme4-${kok}`;
  const incPa = await gonder("/api/inceleme?_ulke=US&_eyalet=PA", { cihaz: incC4, kod: incKod, platform: "android" });
  kontrol("Pennsylvania'da inceleme kodu açılır, satış kapalı", incPa.j?.ok && incPa.j.bolge?.ucretli_kapali === false && incPa.j.bolge?.inceleme === true && incPa.j.satis === false, JSON.stringify(incPa.j?.bolge));
  const incPaCanli = await canli({ cihaz: incC4, tur: "kahve", _ulke: "US", _eyalet: "PA" });
  kontrol("Pennsylvania'da inceleme cihazı canlı okumaya girer", !!(await incPaCanli.bekleHazir()), JSON.stringify(incPaCanli.durdu));
  await incPaCanli.kapat();
  const digerPa = await canli({ cihaz: `deneme-pa-${kok}`, tur: "kahve", _ulke: "US", _eyalet: "PA" });
  await digerPa.bekleHazir(4000);
  kontrol("Pennsylvania'da başka cihaz yine kapalı", digerPa.durdu?.kod === "bolge", JSON.stringify(digerPa.durdu));
  await digerPa.kapat();
  const incTr = await al(`/api/durum?cihaz=${incC4}&_ulke=TR`);
  kontrol("kapalı ülkede inceleme cihazı varsayılanla kapalı kalır", incTr.j?.bolge?.kapali === true, JSON.stringify(incTr.j?.bolge));
  await ayarla({ inceleme_bolge: "hepsi" });
  const incTr2 = await al(`/api/durum?cihaz=${incC4}&_ulke=TR`);
  const incTrCanli = await canli({ cihaz: incC4, tur: "kahve", _ulke: "TR" });
  kontrol("inceleme_bolge=hepsi: kapalı ülkede yalnız inceleme cihazı açılır", incTr2.j?.bolge?.kapali === false && incTr2.j.satis === false && !!(await incTrCanli.bekleHazir()), JSON.stringify(incTr2.j?.bolge));
  await incTrCanli.kapat();
  await ayarla({ inceleme_bolge: "ucretli" });
  const incC3 = `deneme-inceleme3-${kok}`;
  let incSon = null;
  for (let i = 0; i < 11; i++) incSon = await gonder("/api/inceleme", { cihaz: incC3, kod: `MNTA-YANLIS-${i}0000`, platform: "android" });
  kontrol("cihaz başına deneme sınırı", incSon.http === 429 && incSon.j?.kod === "cok", JSON.stringify(incSon.j));
  await ayarla({ inceleme_kod: "-", inceleme_toplam_dk: "120" });
  const incKapandi = await al(`/api/durum?cihaz=${incC}`);
  kontrol("kod kapatılınca inceleme cihazı ücretsize döner", incKapandi.j?.plan === "ucretsiz" && !incKapandi.j.inceleme, JSON.stringify(incKapandi.j).slice(0, 160));

  console.log("Süre tavanları: ücretsiz denemeler ve parası ödenmiş dakika");
  {
    // Satın alınan paket (abonelik yok), abone ve ücretsiz cihaz; hepsi aynı ağdan.
    const paketli = `deneme-paketli-${kok}`, uye = `deneme-tavanuye-${kok}`, parasiz = `deneme-parasiz-${kok}`, biten = `deneme-suresiz-${kok}`;
    const RC = `${D}/kayit/rc-durum.json`;
    writeFileSync(RC, JSON.stringify({
      ...JSON.parse(readFileSync(RC, "utf8") || "{}"),
      [paketli]: { entitlements: {}, subscriptions: {}, non_subscriptions: { mantia_dk_15: [{ id: `rc_${paketli}`, purchase_date: new Date().toISOString(), is_sandbox: true, store: "app_store" }] } },
      [uye]: {
        entitlements: { plus: { expires_date: new Date(Date.now() + 20 * 86400e3).toISOString(), purchase_date: new Date(Date.now() - 86400e3).toISOString(), product_identifier: "mantia_plus_aylik" } },
        subscriptions: { mantia_plus_aylik: { is_sandbox: true } }, non_subscriptions: {},
      },
    }));
    // Okumaya girmeyi dener: "hazir" ya da ret kodu ve nedeni.
    const gir = async (cihaz, ms = 0) => {
      const c = await canli({ cihaz, tur: "harita", rehber: "orion" });
      const h = await c.bekleHazir();
      if (h && ms) await bekle(ms);
      await c.kapat();
      await bekle(300);
      return h ? "hazir" : `${c.durdu?.kod}: ${c.durdu?.neden}`;
    };
    const dur = async (cihaz, yokla = false) => (await al(`/api/durum?cihaz=${cihaz}${yokla ? "&yokla=1" : ""}`)).j || {};
    const agSayaci = () => Object.fromEntries(d1(`SELECT CASE ip WHEN '*' THEN 'hepsi' ELSE 'ag' END AS k, SUM(sn) AS sn FROM ip_gun WHERE gun = '${bugun}' GROUP BY 1`).map((x) => [x.k, x.sn]));
    const p0 = await dur(paketli, true), u0 = await dur(uye, true);
    kontrol("paket ve abonelik işlendi", p0.plan === "ucretsiz" && p0.paket_sn === 900 && u0.plan === "plus", JSON.stringify([p0.plan, p0.paket_sn, u0.plan]));

    await ayarla({ ip_gunluk_sn: "0" });
    const ag = [await gir(parasiz), await gir(paketli), await gir(uye)];
    kontrol("ağın ücretsiz süresi dolu: ücretsiz giremez, paketi olan ve abone girer", ag[0].startsWith("ip_tavan") && ag[1] === "hazir" && ag[2] === "hazir", ag.join(" | "));

    await ayarla({ ip_gunluk_sn: "900", gunluk_tavan_sn: "0" });
    const gd = await Promise.all([dur(parasiz), dur(paketli), dur(uye)]);
    kontrol("günün ücretsiz okumaları dolu: durum yalnız ücretsizde kapalı", gd[0].servis === false && gd[0].servis_neden === "yogun" && gd[1].servis === true && gd[2].servis === true, JSON.stringify(gd.map((x) => x.servis)));
    const gt = [await gir(parasiz), await gir(paketli), await gir(uye)];
    kontrol("günün ücretsiz okumaları dolu: paketi olan ve abone girer", gt[0] === "gunluk_tavan: Today's free live readings are all taken. New ones open tomorrow." && gt[1] === "hazir" && gt[2] === "hazir", gt.join(" | "));
    d1(`INSERT INTO cihaz (id, ilk, son, kullanilan_sn) VALUES ('${biten}', ${Date.now()}, ${Date.now()}, 180)`);
    const bt = await dur(biten);
    kontrol("ücretsiz dakikası bitmiş olan 'yarın dene' değil plan ekranını görür", bt.kalan_sn === 0 && bt.servis === true && (await gir(biten)).startsWith("kota"), JSON.stringify([bt.kalan_sn, bt.servis]));

    await ayarla({ gunluk_tavan_sn: "18000", odemeli_tavan_sn: "0" });
    const gv = [await gir(parasiz), await gir(paketli), await gir(uye)];
    kontrol("güvenlik tavanı herkesi durdurur", gv.every((x) => x.startsWith("gunluk_tavan")) && gv[2].includes("very busy"), gv.join(" | "));

    // Sayaçlar: abonelik ve paket dakikası ücretsiz sayaçlara yazılmaz, ücretsiz dakika hem ağa hem toplama yazılır.
    await ayarla({ odemeli_tavan_sn: "180000", ucretsiz_sn: "0" });
    const s0 = agSayaci(), pk0 = (await dur(paketli)).paket_sn;
    await gir(paketli, 2600);
    await gir(uye, 1600);
    const s1 = agSayaci(), pk1 = (await dur(paketli)).paket_sn;
    kontrol("paket ve abonelik dakikası ücretsiz sayaca yazılmaz, paketten düşer", JSON.stringify(s0) === JSON.stringify(s1) && pk1 < pk0, JSON.stringify([s0, s1, pk0, pk1]));
    await ayarla({ ucretsiz_sn: "180" });
    await gir(parasiz, 2600);
    const s2 = agSayaci();
    kontrol("ücretsiz dakika ağ ve toplam sayacına yazılır", s2.ag - s1.ag >= 2 && s2.hepsi - s1.hepsi === s2.ag - s1.ag, JSON.stringify([s1, s2]));

    // Anahtarda bütçe azalınca ücretsiz denemeler durur, parası ödenmiş dakika sürer (yönetim sayfası açılınca da ölçülür).
    const butce = async (usd) => {
      await fetch(`${MODEL}/butce?kalan=${usd}`);
      await (await fetch(`${SUNUCU}/yonetim?kod=${encodeURIComponent(KOD)}`)).text();
    };
    await butce(3);
    const az = await Promise.all([dur(parasiz), dur(paketli), dur(uye)]);
    const azGir = [await gir(parasiz), await gir(paketli), await gir(uye)];
    const azPanel = (await al("/api/panel-ozet?_ip=178.105.28.169")).j?.butce;
    await butce(19.58);
    kontrol("bütçe azalınca yalnız ücretsiz denemeler durur", az[0].servis_neden === "yogun" && az[1].servis && az[2].servis && azGir[0].startsWith("gunluk_tavan") && azGir[1] === "hazir" && azGir[2] === "hazir", JSON.stringify([az.map((x) => x.servis), azGir]));
    kontrol("bütçe gelince ücretsiz denemeler açılır", (await gir(parasiz)) === "hazir");
    kontrol("panel özeti: anahtarda kalan bütçe", azPanel?.kalan_usd === 3 && azPanel.limit_usd === 20 && Date.now() - azPanel.olcum_ts < 60e3, JSON.stringify(azPanel));
  }

  console.log("Bildirim, silme, yönetim");
  const b = await gonder("/api/bildir", { cihaz: kc, neden: "korkutucu", not: "The guide sounded too certain.", tur: "kahve", okuma_suruyor: false, notlar: [{ t: 12, metin: "Bird near the rim" }], platform: "android", surum: "1.0.0" });
  kontrol("bildirim alındı", b.j?.ok === true);
  const bk2 = d1("SELECT veri FROM kayit WHERE tur = 'bildirim' ORDER BY zaman DESC LIMIT 1")[0];
  kontrol("bildirim son okumayla eşleşti", bk2 && JSON.parse(bk2.veri).oturum?.okuma === "kahve" && JSON.parse(bk2.veri).neden === "korkutucu", bk2?.veri?.slice(0, 160));
  const sil = await gonder("/api/sil", { cihaz: abone });
  const kalanYorum = d1(`SELECT COUNT(*) AS n FROM yorum WHERE cihaz = '${abone}'`)[0].n;
  kontrol("veri silme: yorumlar silindi", sil.j?.ok && kalanYorum === 0, `n=${kalanYorum}`);
  const yon = await fetch(`${SUNUCU}/yonetim?kod=${encodeURIComponent(KOD)}`);
  const yonHtml = await yon.text();
  kontrol("yönetim sayfası", yon.status === 200 && yonHtml.includes("Mantia yönetim") && yonHtml.includes("Mantia Plus: aylık dakika") && yonHtml.includes("kahve"), String(yon.status));
  const yasak = await fetch(`${SUNUCU}/yonetim?kod=yanlis`);
  kontrol("yönetim kodsuz kapalı", yasak.status === 403);
  const mon = await al(`/yonetim/monitor.json?kod=${encodeURIComponent(KOD)}`);
  kontrol("gelir monitörü (USD, okuma ve yorum maliyeti)", mon.j?.son7 && mon.j.son7.dk > 0 && mon.j.son7.metin_usd > 0 && "gelir_usd" in mon.j.son7, JSON.stringify(mon.j?.son7 || mon.j).slice(0, 200));
  const site = await fetch(`${SUNUCU}/privacy`);
  kontrol("gizlilik sayfası", site.status === 200 && (await site.text()).includes("Mantia"), String(site.status));
  const tanitimTr = await fetch(`${SUNUCU}/?_ulke=TR`);
  const tanitimTrHtml = await tanitimTr.text();
  kontrol("kapalı ülkeden tanıtım sayfası yerine yalın not", tanitimTr.status === 451 && tanitimTrHtml.includes("isn't available in your country"), String(tanitimTr.status));
  const baglantiTr = await fetch(`${SUNUCU}/i/deneme?_ulke=TR`, { redirect: "manual" });
  kontrol("kapalı ülkeden tanıtım bağlantısı mağazaya gitmez", baglantiTr.status === 451, String(baglantiTr.status));
  const tanitimDe = await fetch(`${SUNUCU}/?_ulke=DE`);
  kontrol("açık ülkeden tanıtım sayfası", tanitimDe.status === 200 && (await tanitimDe.text()).includes("Mantia"), String(tanitimDe.status));
  // Mağaza açılınca: telefon kampanya koduyla mağazaya gider, bilgisayardaki sayfada mağaza düğmeleri çıkar.
  const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148", MASAUSTU = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15";
  const git = (yol, ua) => fetch(`${SUNUCU}${yol}`, { redirect: "manual", headers: { "User-Agent": ua } });
  const kapaliyken = await git("/i/deneme?_ulke=DE", IPHONE);
  kontrol("mağaza kapalıyken bağlantı tanıtım sayfasını açar", kapaliyken.status === 200 && (await kapaliyken.text()).includes("Coming soon to the App Store and Google Play"), String(kapaliyken.status));
  await ayarla({ magaza_ios: 1 });
  const iosGit = await git("/i/deneme?_ulke=DE", IPHONE);
  kontrol("App Store açılınca iPhone uygulama sayfasına gider", iosGit.status === 302 && /^https:\/\/apps\.apple\.com\/app\/id6850153082/.test(iosGit.headers.get("location") || ""), String(iosGit.headers.get("location")));
  const tekMagaza = await (await git("/indir?_ulke=DE", MASAUSTU)).text();
  kontrol("sayfada açık mağazanın düğmesi, ötekinin yakında yazısı", tekMagaza.includes('href="https://apps.apple.com/app/id6850153082"') && tekMagaza.includes("Coming soon to Google Play") && !tekMagaza.includes("Coming soon to the App Store"), tekMagaza.match(/<div class="magaza">.*?<\/div>/)?.[0]);
  await ayarla({ magaza_android: 1 });
  const ikiMagaza = await (await git("/indir?_ulke=DE", MASAUSTU)).text();
  kontrol("iki mağaza açıkken iki düğme", ikiMagaza.includes("Get it on the App Store") && ikiMagaza.includes("https://play.google.com/store/apps/details?id=com.vardan.mantia&amp;referrer=") && !ikiMagaza.includes("Coming soon"), ikiMagaza.match(/<div class="magaza">.*?<\/div>/)?.[0]);
  await ayarla({ magaza_ios: 0, magaza_android: 0 });
  const gizlilikTr = await fetch(`${SUNUCU}/privacy?_ulke=TR`);
  kontrol("gizlilik sayfası kapalı ülkeden de okunur", gizlilikTr.status === 200, String(gizlilikTr.status));

  // Vardan paneli: günlük kullanım özeti (yalnız izinli IPv4; yalnız toplu sayılar, Türkiye günü).
  const trGun = (t = Date.now()) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10);
  d1("DELETE FROM acilis_sayac");
  d1("DELETE FROM metin_sayac WHERE anahtar LIKE 'acilis:%'");
  const panelYok = await fetch(`${SUNUCU}/api/panel-ozet`);
  kontrol("panel özeti: izinsiz adrese 404", panelYok.status === 404, String(panelYok.status));
  const panelBaska = await fetch(`${SUNUCU}/api/panel-ozet?_ip=1.2.3.4`);
  kontrol("panel özeti: başka IP'ye 404", panelBaska.status === 404, String(panelBaska.status));
  const panel = await al("/api/panel-ozet?_ip=178.105.28.169");
  const pj = panel.j || {};
  const bugunTr = trGun();
  const pg = pj.gunler || [];
  const pb = pg.find((g) => g.gun === bugunTr);
  const bolumler = Object.keys(pj.adlar || {});
  kontrol(
    "panel özeti: biçim (v2, ölçüm başı, günler eskiden yeniye ve bugün sonda, açılış bildirilmeden aktif/yeni null, hesap alanı yok, ekip dahil)",
    panel.http === 200 && pj.v === 2 && pj.olcum_bas === "2026-12-21" && pj.ekip_dahil === true && Number.isFinite(pj.olcum_ts) && pg.length >= 1 && pg.length <= 35 &&
      pg.at(-1).gun === bugunTr && pg.every((g, i) => i === 0 || pg[i - 1].gun < g.gun) && pg.every((g) => g.aktif === null && g.yeni === null && !("kayit" in g)),
    JSON.stringify(pj).slice(0, 240)
  );
  kontrol(
    "panel özeti: bölüm anahtarları ve Türkçe adları",
    bolumler.length >= 7 && bolumler.length <= 12 && bolumler.every((a) => /^[a-z0-9_]{2,30}$/.test(a) && pj.adlar[a].length <= 30) && !!pb && bolumler.every((a) => a in pb.kullanim),
    bolumler.join(",")
  );
  const pk = pb?.kullanim || {};
  kontrol(
    "panel özeti: bugünkü kahve, tarot, I Ching, numeroloji, el falı ve kişisel yorumlar sayıldı",
    pk.kahve?.adet >= 1 && pk.kahve.kisi >= 1 && pk.kahve.dakika > 0 && pk.tarot?.adet >= 1 && pk.iching?.adet >= 1 && pk.numeroloji?.adet >= 1 && pk.el_fali?.adet >= 1 &&
      pk.kisisel_gunluk?.adet >= 1 && pk.kisisel_gunluk.dakika === null && pk.uyum?.adet >= 1,
    JSON.stringify(pk).slice(0, 300)
  );
  const panelMetin = JSON.stringify(pj);
  kontrol("panel özeti: cihaz kimliği ya da IP yok", !panelMetin.includes(`-${kok}`) && !panelMetin.includes("deneme-") && !panelMetin.includes("178.105"), panelMetin.slice(0, 120));
  // Saatlik iş biten günleri sayı olarak saklar: üç gün sonrasının 02.07'si (TR) taklit edilir; bugünün kaydı canlı hesapla aynı olmalı.
  const sonraki = Date.parse(`${bugunTr}T02:07:00+03:00`) + 3 * 86400e3;
  await fetch(`${SUNUCU}/cdn-cgi/handler/scheduled?cron=*+*+*+*+*&time=${sonraki}`);
  await bekle(2000);
  const saklanan = d1(`SELECT gun, veri FROM panel_gun WHERE gun >= '${bugunTr}' ORDER BY gun`);
  d1(`DELETE FROM panel_gun WHERE gun >= '${bugunTr}'`);
  kontrol(
    "panel özeti: biten günlerin sayıları saklanır (bugünün kaydı canlı hesapla aynı)",
    saklanan.length === 3 && saklanan[0].gun === bugunTr && saklanan[0].veri === JSON.stringify(pk),
    JSON.stringify(saklanan.map((r) => r.gun))
  );

  // Günlük açılış sayacı: kimliksiz POST /api/acilis; panelde platform başına aktif ve yeni (Türkiye günü).
  const acilis = (govde) => gonder("/api/acilis", govde);
  const kotu = await acilis({ yeni: true, platform: "windows" });
  const bos = await acilis({});
  kontrol("açılış: bilinmeyen platform reddedilir", kotu.http === 400 && bos.http === 400, `${kotu.http} ${bos.http}`);
  const ilkler = [
    await acilis({ yeni: true, platform: "ios" }),
    await acilis({ yeni: false, platform: "ios" }),
    await acilis({ yeni: false, platform: "android" }),
    await acilis({ yeni: "evet", platform: "android" }),
    await acilis({ yeni: true, platform: "web" }),
  ];
  kontrol("açılış: uygulamadan gelen bildirim kabul edilir", ilkler.every((r) => r.http === 200 && r.j?.ok === true), JSON.stringify(ilkler.map((r) => r.http)));
  const panelAc = async () => ((await al("/api/panel-ozet?_ip=178.105.28.169")).j?.gunler || []).find((g) => g.gun === bugunTr) || {};
  const a1 = await panelAc();
  kontrol(
    "açılış: panelde bugünün aktif ve yeni sayıları (platform başına; yalnız true yeni sayılır)",
    JSON.stringify(a1.aktif) === JSON.stringify({ ios: 2, android: 2, web: 1 }) && JSON.stringify(a1.yeni) === JSON.stringify({ ios: 1, android: 0, web: 1 }),
    JSON.stringify([a1.aktif, a1.yeni])
  );
  // Ağ başına günlük sınır (5 bildirim sayıldı): sınır 6 iken bir tane daha sayılır, sonrakiler sessizce sayılmaz; 0 sayacı kapatır.
  await ayarla({ acilis_ag: "6" });
  const sinirda = [await acilis({ yeni: false, platform: "ios" }), await acilis({ yeni: true, platform: "ios" })];
  await ayarla({ acilis_ag: "0" });
  const kapali = await acilis({ yeni: true, platform: "android" });
  await ayarla({ acilis_ag: "100" });
  const a2 = await panelAc();
  kontrol(
    "açılış: aynı ağdan günlük sınırın üstü ve kapalı sayaç sayılmaz (uygulamaya yine ok döner)",
    sinirda.every((r) => r.j?.ok === true) && kapali.j?.ok === true && JSON.stringify(a2.aktif) === JSON.stringify({ ios: 3, android: 2, web: 1 }) &&
      JSON.stringify(a2.yeni) === JSON.stringify({ ios: 1, android: 0, web: 1 }),
    JSON.stringify([a2.aktif, a2.yeni])
  );
  const sutunlar = d1("PRAGMA table_info(acilis_sayac)").map((r) => r.name);
  const satirlar = d1("SELECT * FROM acilis_sayac");
  kontrol(
    "açılış: tabloda yalnız gün, platform ve iki sayı var (cihaz kimliği, IP yok)",
    JSON.stringify(sutunlar) === JSON.stringify(["gun", "platform", "aktif", "yeni"]) && satirlar.every((r) => r.gun === bugunTr),
    JSON.stringify(sutunlar)
  );
  d1("DELETE FROM acilis_sayac");
  d1("DELETE FROM metin_sayac WHERE anahtar LIKE 'acilis:%'");

  // Model yoğunken: geçici ret 2 ve 4 sn sonra yeniden denenir; olmazsa uygulama "yoğun" der ve dakika işlemez.
  {
    const red = (q) => fetch(`${MODEL}/red?${q}`);
    const kadar = async (kosul, ms) => { for (const t = Date.now(); !kosul() && Date.now() - t < ms; ) await bekle(100); return !!kosul(); };
    const okumaAc = (ad, ek = {}) => canli({ cihaz: `yogun-${ad}-${kok}-0000000000`, tur: "tarot", rehber: "selene", ...ek });
    const harcanan = (ad) => d1(`SELECT kullanilan_sn FROM cihaz WHERE id = 'yogun-${ad}-${kok}-0000000000'`)[0]?.kullanilan_sn;
    await red("durum=429&kac=1");
    const y1 = await okumaAc("bir");
    kontrol("yoğunluk: bir kez geri çeviren modele yeniden bağlanır", await kadar(() => y1.hazir, 8000) && !y1.durdu, JSON.stringify(y1.durdu));
    y1.ws.close();
    await red("durum=429&kac=9");
    const [y2, y3] = await Promise.all([okumaAc("yeni"), okumaAc("suren", { devam: "1" })]);
    await kadar(() => y2.durdu && y3.durdu, 12000);
    kontrol("yoğunluk: yeni okuma 'yogun' koduyla biter", y2.durdu?.kod === "yogun" && /very busy/.test(y2.durdu.neden), JSON.stringify(y2.durdu));
    kontrol("yoğunluk: süren okumada telefon denemeyi sürdürür", y3.durdu?.kod === "yukari_429", JSON.stringify(y3.durdu));
    await red("durum=402&kac=1&govde=openrouter_key_limit");
    const t4 = Date.now();
    const y4 = await okumaAc("butce");
    kontrol("yoğunluk: bütçe bitince beklemeden biter", await kadar(() => y4.durdu, 8000) && y4.durdu.kod === "yogun" && Date.now() - t4 < 1900, `${JSON.stringify(y4.durdu)} ${Date.now() - t4} ms`);
    await red("kac=0");
    await bekle(500);
    kontrol("yoğunluk: bağlanamayan okuma dakika harcamaz", harcanan("yeni") === 0 && harcanan("suren") === 0 && harcanan("butce") === 0, `${harcanan("yeni")} ${harcanan("suren")} ${harcanan("butce")}`);
  }
} finally {
  await fetch(MODEL + "/red?kac=0").catch(() => {});
  writeFileSync(`${D}/kayit/rc-durum.json`, JSON.stringify(eskiRc));
  await ayarla({ satis_acik: "0", not_acik: "1", inceleme_kod: "-", acilis_ag: "100", ucretsiz_sn: "180", ip_gunluk_sn: "900", gunluk_tavan_sn: "18000", odemeli_tavan_sn: "180000" }).catch(() => {});
  await fetch(MODEL + "/ayar?bekle=1&metin_hata=0").catch(() => {});
}
ozet();
