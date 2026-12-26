// Yerel deneme: RevenueCat GET /v1/subscribers/{id} taklidi. Yanıtlar rc-durum.json'dan, her istekte yeniden okunur.
// RevenueCat arızası: rc-hata.txt dosyasında "500" yazıyorsa hata, "asili" yazıyorsa hiç yanıt vermez, "yavas" yazıyorsa o anki kaydı
// 2,5 saniye sonra verir. Arkasından cihaz kimliği gelirse yalnız o cihazda ("500 <kimlik>").
// Google Play sayfası taklidi de burada: /play?id=<paket> yalnız play-yayin.txt'de adı yazan pakete 200 döner (yayında), yoksa 404.
import http from "node:http";
import fs from "node:fs";
http.createServer((req, res) => {
  const m = req.url.match(/^\/v1\/subscribers\/([^/?]+)/);
  fs.appendFileSync("sahte-rc.log", JSON.stringify({ t: Date.now(), url: req.url, auth: req.headers.authorization || null }) + "\n");
  if (req.url.startsWith("/play?")) {
    const id = new URL(req.url, "http://x").searchParams.get("id");
    const acik = fs.existsSync("play-yayin.txt") && fs.readFileSync("play-yayin.txt", "utf8").trim() === id;
    res.writeHead(acik ? 200 : 404, { "content-type": "text/html" });
    return res.end(acik ? `<html>${id}</html>` : "<html>Not Found</html>");
  }
  if (!m) { res.writeHead(404); return res.end("{}"); }
  const id = decodeURIComponent(m[1]);
  const [tur, kim] = fs.existsSync("rc-hata.txt") ? fs.readFileSync("rc-hata.txt", "utf8").trim().split(" ") : [];
  const ariza = !kim || kim === id ? tur : "";
  if (ariza === "asili") return;
  if (ariza && ariza !== "yavas") { res.writeHead(+ariza || 500); return res.end("{}"); }
  let durum = {};
  try { durum = JSON.parse(fs.readFileSync("rc-durum.json", "utf8")); } catch {}
  const s = durum[id] || { entitlements: {}, subscriptions: {}, non_subscriptions: {} };
  setTimeout(() => {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ request_date_ms: Date.now(), subscriber: { original_app_user_id: id, ...s } }));
  }, ariza ? 2500 : 0);
}).listen(8791, "127.0.0.1");
