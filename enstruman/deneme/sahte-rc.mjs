// Yerel deneme: RevenueCat GET /v1/subscribers/{id} taklidi. Yanıtlar rc-durum.json'dan, her istekte yeniden okunur.
import http from "node:http";
import fs from "node:fs";
http.createServer((req, res) => {
  const m = req.url.match(/^\/v1\/subscribers\/([^/?]+)/);
  fs.appendFileSync("sahte-rc.log", JSON.stringify({ t: Date.now(), url: req.url, auth: req.headers.authorization || null }) + "\n");
  if (!m) { res.writeHead(404); return res.end("{}"); }
  let durum = {};
  try { durum = JSON.parse(fs.readFileSync("rc-durum.json", "utf8")); } catch {}
  const id = decodeURIComponent(m[1]);
  const s = durum[id] || { entitlements: {}, subscriptions: {}, non_subscriptions: {} };
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ request_date_ms: Date.now(), subscriber: { original_app_user_id: id, ...s } }));
}).listen(8791, "127.0.0.1");
