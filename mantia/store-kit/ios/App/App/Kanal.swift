import Foundation
import Capacitor

/// Canlı okumanın yedek hattı. iOS 26'dan beri web görünümünde, uygulama arkadan dönünce yeni WebSocket "bağlanıyor"da
/// kalabiliyor: istek telefondan hiç çıkmaz, sonraki denemeler de takılır (WebKit 308073). Sayfa takılmayı görünce aynı
/// adresi bu eklentiyle, uygulamanın kendi ağ katmanından açar (uygulama/src/okuma/hat.ts).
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

    /// Hatların durumu yalnız ana sırada okunur ve değişir.
    private var hatlar: [Int: URLSessionWebSocketTask] = [:]
    private lazy var ag = URLSession(configuration: .ephemeral, delegate: Dinleyen(self), delegateQueue: .main)

    @objc func ac(_ call: CAPPluginCall) {
        guard let no = call.getInt("no"), let adres = call.getString("adres"), let url = URL(string: adres), ["ws", "wss"].contains(url.scheme) else {
            call.reject("adres")
            return
        }
        DispatchQueue.main.async {
            // Sayfa yeniden yüklendiyse numaralar baştan başlar: eskisi kapanır.
            self.hatlar.removeValue(forKey: no)?.cancel(with: .goingAway, reason: nil)
            let hat = self.ag.webSocketTask(with: url)
            hat.maximumMessageSize = 8 << 20
            hat.taskDescription = String(no)
            self.hatlar[no] = hat
            hat.resume()
            // Art arda gelen iletiler ve hemen ardından gelen kapanış sırayla okunsun diye birkaç okuma birden bekler.
            for _ in 0..<8 { self.oku(no, hat) }
            call.resolve()
        }
    }

    @objc func gonder(_ call: CAPPluginCall) {
        guard let no = call.getInt("no"), let d = call.getString("d") else { return }
        DispatchQueue.main.async { self.hatlar[no]?.send(.string(d)) { _ in } }
    }

    @objc func kapat(_ call: CAPPluginCall) {
        guard let no = call.getInt("no") else { return }
        DispatchQueue.main.async { self.hatlar.removeValue(forKey: no)?.cancel(with: .normalClosure, reason: nil) }
    }

    private func oku(_ no: Int, _ hat: URLSessionWebSocketTask) {
        hat.receive { [weak self] sonuc in
            guard let self, self.hatlar[no] === hat else { return }
            switch sonuc {
            case .success(let ileti):
                if case .string(let metin) = ileti { self.notifyListeners("hat", data: ["no": no, "an": "ileti", "d": metin]) }
                self.oku(no, hat)
            case .failure:
                self.kapandi(hat)
            }
        }
    }

    fileprivate func acildi(_ hat: URLSessionTask) {
        guard let no = numara(hat) else { return }
        notifyListeners("hat", data: ["no": no, "an": "acildi"])
    }

    fileprivate func kapandi(_ hat: URLSessionTask) {
        guard let no = numara(hat) else { return }
        hatlar.removeValue(forKey: no)
        notifyListeners("hat", data: ["no": no, "an": "kapandi"])
    }

    /// Sayfanın hâlâ kullandığı hattın numarası (kapatılan ya da yerine yenisi açılan hat için nil).
    private func numara(_ hat: URLSessionTask) -> Int? {
        guard let no = Int(hat.taskDescription ?? ""), hatlar[no] === hat else { return nil }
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
