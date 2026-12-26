// Yerel deneme: RevenueCat GET /v1/subscribers/{id} taklidi. Yanıtlar rc-durum.json'dan, her istekte yeniden okunur.
// Yanıt vermeme denemesi: kimliğin kaydına "_http": 503 yazılırsa o kodla döner, "_bekle": 20000 yazılırsa o kadar ms sonra yanıtlar.
// Google Play sayfası taklidi de burada: /play?id=<paket>, /play-yayin?id=<paket> çağrılana kadar 404 (kimliksiz çağrı yayından kaldırır).
import http from "node:http";
import fs from "node:fs";
let playde = "";
http.createServer((req, res) => {
  const u = new URL(req.url, "http://yerel");
  if (u.pathname === "/play-yayin") { playde = u.searchParams.get("id") || ""; return res.end("tamam"); }
  if (u.pathname === "/play") {
    const id = u.searchParams.get("id") || "";
    res.writeHead(id && id === playde ? 200 : 404, { "content-type": "text/html" });
    return res.end(id === playde ? `<title>Deneme</title><a href="/store/apps/details?id=${id}">${id}</a>` : "Not Found");
  }
  const m = req.url.match(/^\/v1\/subscribers\/([^/?]+)/);
  fs.appendFileSync("sahte-rc.log", JSON.stringify({ t: Date.now(), url: req.url, auth: req.headers.authorization || null }) + "\n");
  if (!m) { res.writeHead(404); return res.end("{}"); }
  let durum = {};
  try { durum = JSON.parse(fs.readFileSync("rc-durum.json", "utf8")); } catch {}
  const id = decodeURIComponent(m[1]);
  const { _http, _bekle, ...s } = durum[id] || { entitlements: {}, subscriptions: {}, non_subscriptions: {} };
  setTimeout(() => {
    res.writeHead(_http || 200, { "content-type": "application/json" });
    res.end(_http ? "{}" : JSON.stringify({ request_date_ms: Date.now(), subscriber: { original_app_user_id: id, ...s } }));
  }, _bekle || 0);
}).listen(8791, "127.0.0.1");
