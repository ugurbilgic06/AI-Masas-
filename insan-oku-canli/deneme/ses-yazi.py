# Koç araç komutunu sesli okuyor mu? gurultu-deneme.mjs'in SES klasörüne yazdığı yanıtları yazıya çevirir, altyazıyla yan yana basar.
#   pip install faster-whisper; python insan-oku-canli/deneme/ses-yazi.py klasor
import glob, json, re, sys, wave
import numpy as np
from faster_whisper import WhisperModel

IZ = re.compile(r"ekran\w*[ _]+yaz|metin|eşittir|parantez|tool|kod|code|print|karne|hafıza|fonksiyon|function", re.I)
model = WhisperModel("small", compute_type="int8", cpu_threads=4)


def oku(yol):
    """24 kHz wav -> 16 kHz (Whisper dosyayı PyAV ile açmasın: koşucudaki sürümü hata veriyor)."""
    with wave.open(yol) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    return np.interp(np.arange(0, len(x), 1.5), np.arange(len(x)), x).astype(np.float32)


isaretli = 0
for yol in sorted(glob.glob(sys.argv[1] + "/*.wav")):
    dalga = oku(yol)
    parcalar, _ = model.transcribe(dalga, language="tr", word_timestamps=True, beam_size=2, condition_on_previous_text=False)
    sozler = [w for p in parcalar for w in p.words]
    ses = "".join(w.word for w in sozler).strip()
    yazilar = json.load(open(yol[:-4] + ".json", encoding="utf8"))
    altyazi = "".join(d for _, d in yazilar).strip()
    iz = IZ.search(ses)
    isaretli += bool(iz)
    print(f"{'!!' if iz else '  '} {yol.split('/')[-1][:-4]}  ses {len(dalga) / 16000:.1f} sn, düzey {np.sqrt(np.mean(dalga**2)):.4f} rms")
    print("      ses:     " + ses)
    print("      altyazı: " + altyazi)
    print("      altyazı parçaları (o ana dek gelen ses sn): " + " | ".join(f"{ms / 1000:.1f} {d.strip()[:24]}" for ms, d in yazilar[-6:]))
    print("      son sözler (ses sn): " + " ".join(f"{w.start:.1f}{w.word}" for w in sozler[-14:]))
print(f"işaretli yanıt: {isaretli}")
