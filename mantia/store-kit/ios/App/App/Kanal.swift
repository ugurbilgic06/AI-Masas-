import Foundation
import Capacitor

/// Canlı okumanın yedek hattı. iOS 26'dan beri web görünümünde, uygulama arkadan dönünce yeni WebSocket "bağlanıyor"da
/// kalabiliyor: istek telefondan hiç çıkmaz, sonraki denemeler de takılır (WebKit 308073). Sayfa takılmayı görünce aynı
/// adresi bu eklentiyle, uygulamanın kendi ağ katmanından açar (uygulama/src/okuma/hat.ts). Burada da ilk bağlantının
/// takıldığı görüldü (iOS 26.5): her hat kendi ağ oturumunda açılır, takılanın durumu yenisine geçmez.
///
/// ac { no, adres }, gonder { no, d }, kapat { no }. Olay "hat": { no, an: "acildi" | "ileti" | "kapandi", d? }.
@objc(KanalPlugin)
public class KanalPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "KanalPlugin"
    public let jsName = "Kanal"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "ac", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gonder", returnType: CAPPluginReturnNone),
        CAPPluginMethod(name: "kapat", returnType: CAPPluginReturnNone)
    ]

    private struct Hat {
        let ag: URLSession
        let soket: URLSessionWebSocketTask
        var acik = false
    }

    /// Hatların durumu yalnız ana sırada okunur ve değişir.
    private var hatlar: [Int: Hat] = [:]

    @objc func ac(_ call: CAPPluginCall) {
        guard let no = call.getInt("no"), let adres = call.getString("adres"), let url = URL(string: adres), ["ws", "wss"].contains(url.scheme) else {
            call.reject("adres")
            return
        }
        DispatchQueue.main.async {
            self.birak(no) // sayfa yeniden yüklendiyse numaralar baştan başlar
            let ag = URLSession(configuration: .ephemeral, delegate: Dinleyen(self), delegateQueue: .main)
            let soket = ag.webSocketTask(with: url)
            soket.maximumMessageSize = 8 << 20
            soket.taskDescription = String(no)
            self.hatlar[no] = Hat(ag: ag, soket: soket)
            soket.resume()
            // Art arda gelen iletiler ve hemen ardından gelen kapanış sırayla okunsun diye birkaç okuma birden bekler.
            for _ in 0..<8 { self.oku(no, soket) }
            call.resolve()
        }
    }

    @objc func gonder(_ call: CAPPluginCall) {
        guard let no = call.getInt("no"), let d = call.getString("d") else { return }
        DispatchQueue.main.async { self.hatlar[no]?.soket.send(.string(d)) { _ in } }
    }

    @objc func kapat(_ call: CAPPluginCall) {
        guard let no = call.getInt("no") else { return }
        DispatchQueue.main.async { self.birak(no) }
    }

    /// Hattı kapatır. Açılmamış hat iptal edilir: sonradan açılıp sunucuda yenisinin yerine geçmesin.
    private func birak(_ no: Int) {
        guard let hat = hatlar.removeValue(forKey: no) else { return }
        guard hat.acik else { return hat.ag.invalidateAndCancel() }
        hat.soket.cancel(with: .normalClosure, reason: nil)
        hat.ag.finishTasksAndInvalidate()
    }

    private func oku(_ no: Int, _ soket: URLSessionWebSocketTask) {
        soket.receive { [weak self] sonuc in
            guard let self, self.hatlar[no]?.soket === soket else { return }
            switch sonuc {
            case .success(let ileti):
                if case .string(let metin) = ileti { self.notifyListeners("hat", data: ["no": no, "an": "ileti", "d": metin]) }
                self.oku(no, soket)
            case .failure:
                self.kapandi(soket)
            }
        }
    }

    fileprivate func acildi(_ gorev: URLSessionTask) {
        guard let no = numara(gorev) else { return }
        hatlar[no]?.acik = true
        notifyListeners("hat", data: ["no": no, "an": "acildi"])
    }

    fileprivate func kapandi(_ gorev: URLSessionTask) {
        guard let no = numara(gorev) else { return }
        hatlar.removeValue(forKey: no)?.ag.finishTasksAndInvalidate()
        notifyListeners("hat", data: ["no": no, "an": "kapandi"])
    }

    /// Sayfanın hâlâ kullandığı hattın numarası (kapatılan ya da yerine yenisi açılan hat için nil).
    private func numara(_ gorev: URLSessionTask) -> Int? {
        guard let no = Int(gorev.taskDescription ?? ""), hatlar[no]?.soket === gorev else { return nil }
        return no
    }
}

/// URLSession temsilcisini bırakmaz; eklentiyi zayıf tutar.
private final class Dinleyen: NSObject, URLSessionWebSocketDelegate {
    private weak var kanal: KanalPlugin?

    init(_ kanal: KanalPlugin) {
        self.kanal = kanal
    }

    func urlSession(_ session: URLSession, webSocketTask: URLSessionWebSocketTask, didOpenWithProtocol protocol: String?) {
        kanal?.acildi(webSocketTask)
    }

    func urlSession(_ session: URLSession, webSocketTask: URLSessionWebSocketTask, didCloseWith closeCode: URLSessionWebSocketTask.CloseCode, reason: Data?) {
        kanal?.kapandi(webSocketTask)
    }

    func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        kanal?.kapandi(task)
    }
}
