# Örneklem dışında kalan, nota adımı olan ders sahiplerini listeler (ek parmak ve nota denetimi için).
#   python3 enstruman/uretim-zayif/notali.py PARTI
import json, pathlib, subprocess, sys

B = pathlib.Path(__file__).resolve().parent
p = int(sys.argv[1])
orn = set(subprocess.run([sys.executable, str(B / "ornekle.py"), str(p)], capture_output=True, text=True).stdout.split())
for k in json.loads((B / "paketler.json").read_text(encoding="utf-8")):
    for c in k["calgilar"] if k["parti"] == p else []:
        y = B / "dersler" / f"{c['id']}.json"
        if c["id"] not in orn and y.exists():
            d = json.loads(y.read_text(encoding="utf-8"))["dersler"]
            if any(a["tur"] in ("nota", "bul") for x in d for a in x["adimlar"]):
                print(c["id"], end=" ")
print()
