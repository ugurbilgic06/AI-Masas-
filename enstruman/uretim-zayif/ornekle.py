# Şüpheci denetim örneklemi: partiden rastgele (tohumlu, yeniden üretilebilir) 10 çalgı seçer.
#   python3 enstruman/uretim-zayif/ornekle.py PARTI
import json, pathlib, random, sys

p = int(sys.argv[1])
ids = [c["id"] for k in json.loads((pathlib.Path(__file__).parent / "paketler.json").read_text(encoding="utf-8")) if k["parti"] == p for c in k["calgilar"]]
print(" ".join(sorted(random.Random(f"parti-{p}").sample(ids, min(10, len(ids))))))
