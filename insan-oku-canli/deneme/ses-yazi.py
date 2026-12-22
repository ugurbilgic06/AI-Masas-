# Koç araç komutunu sesli okuyor mu? gurultu-deneme.mjs'in SES klasörüne yazdığı yanıtları yazıya çevirir, altyazıyla yan yana basar.
#   pip install faster-whisper; python insan-oku-canli/deneme/ses-yazi.py klasor
import glob, json, re, sys
from faster_whisper import WhisperModel

IZ = re.compile(r"ekran\w*[ _]+yaz|metin|eşittir|parantez|tool|kod|code|print|karne|hafıza|fonksiyon|function", re.I)
model = WhisperModel("small", compute_type="int8", cpu_threads=4)
isaretli = 0
for yol in sorted(glob.glob(sys.argv[1] + "/*.wav")):
    parcalar, _ = model.transcribe(yol, language="tr", word_timestamps=True, beam_size=2, condition_on_previous_text=False)
    sozler = [w for p in parcalar for w in p.words]
    ses = "".join(w.word for w in sozler).strip()
    yazilar = json.load(open(yol[:-4] + ".json", encoding="utf8"))
    altyazi = "".join(d for _, d in yazilar).strip()
    iz = IZ.search(ses)
    isaretli += bool(iz)
    print(f"{'!!' if iz else '  '} {yol.split('/')[-1][:-4]}  ses {sozler[-1].end if sozler else 0:.1f} sn")
    print("      ses:     " + ses)
    print("      altyazı: " + altyazi)
    print("      altyazı parçaları (o ana dek gelen ses sn): " + " | ".join(f"{ms / 1000:.1f} {d.strip()[:24]}" for ms, d in yazilar[-6:]))
    print("      son sözler (ses sn): " + " ".join(f"{w.start:.1f}{w.word}" for w in sozler[-14:]))
print(f"işaretli yanıt: {isaretli}")
