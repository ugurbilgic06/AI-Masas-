# Adım fotoğraflarını kataloğa işler: web/tarifler/adim/<tarif>-<sıra>.jpg olan adımlara "foto": true yazar
# (sıra 1'den başlar), dosyası olmayanlardan kaldırır. Çalıştırma: python3 sofrato/tasarim/adim_foto.py
import json, os, pathlib
K = pathlib.Path(__file__).resolve().parent.parent
yol = K / "web" / "tarifler.json"
d = json.loads(yol.read_text(encoding="utf-8"))
var = {f[:-4] for f in os.listdir(K / "web" / "tarifler" / "adim") if f.endswith(".jpg")}
n = 0
for t in d["tarifler"]:
    for i, a in enumerate(t.get("adimlar") or []):
        if f"{t['id']}-{i + 1}" in var:
            a["foto"] = True
            n += 1
        else:
            a.pop("foto", None)
yol.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(n, "adımda fotoğraf;", len(var), "dosya")
