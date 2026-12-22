"""iPhone denemesinin yerel kapıları (kabuk.sh açar, okuma.js bağlanır).
9777  bağlantıyı alır, hiç yanıt vermez: takılan WebSocket'in yapay karşılığı.
9778  60 numaralı ileti alır; 300 numaralı ileti yollar ve hemen kapatır: uygulamanın hattı sırayı koruyor, son iletiyi kaçırmıyor mu."""
import base64
import hashlib
import socket
import struct
import threading


def sus():
    s = socket.create_server(("127.0.0.1", 9777))
    tut = []
    while True:
        tut.append(s.accept())


def oku(f):
    n = f.read(2)[1] & 127
    if n == 126:
        n = struct.unpack(">H", f.read(2))[0]
    maske = f.read(4)
    return bytes(x ^ maske[i % 4] for i, x in enumerate(f.read(n)))


def numarala(c):
    f = c.makefile("rb")
    anahtar = b""
    while satir := f.readline().strip():
        if satir.lower().startswith(b"sec-websocket-key:"):
            anahtar = satir.split(b":", 1)[1].strip()
    kabul = base64.b64encode(hashlib.sha1(anahtar + b"258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest())
    c.sendall(b"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + kabul + b"\r\n\r\n")
    sirali = sum(oku(f).split(b" ")[0] == b"%d" % i for i in range(60))
    hepsi = b""
    for i in range(300):
        d = b"%d %d " % (i, sirali) + b"x" * 6000
        hepsi += b"\x81\x7e" + struct.pack(">H", len(d)) + d
    c.sendall(hepsi + b"\x88\x02\x03\xe8")
    f.read()
    c.close()


threading.Thread(target=sus, daemon=True).start()
sunucu = socket.create_server(("127.0.0.1", 9778))
while True:
    threading.Thread(target=numarala, args=(sunucu.accept()[0],), daemon=True).start()
