// Atölyem'in kendi uygulaması içinde çalışan satın alma denemesi: abonelik ekranını açar, düğmeye basar ve satın almanın
// iPhone'un mağazasına (StoreKit) ulaşıp ulaşmadığını yazar. Mağaza Xcode'un sahte mağazasıdır (Urunler.storekit), para
// geçmez. Köprü, RevenueCat eklentisi ve teklifler gerçektir. Kullanım: calistir.sh
import StoreKit
import StoreKitTest
import WebKit
import XCTest

class SatinAlmaTemel: XCTestCase {
    enum Hata: Error { case webGorunumuYok }

    /// Satırlar hem kayda hem bilgisayardaki dosyaya yazılır: calistir.sh ekran görüntüsünün anını o dosyadan bilir.
    func yaz(_ s: String) {
        let satir = "SATINALMA \(s)\n"
        print(satir, terminator: "")
        fflush(stdout)
        let yol = "/tmp/satinalma-\(ProcessInfo.processInfo.environment["SIMULATOR_UDID"] ?? "yok").txt"
        if !FileManager.default.fileExists(atPath: yol) { FileManager.default.createFile(atPath: yol, contents: nil) }
        if let d = FileHandle(forWritingAtPath: yol) {
            d.seekToEndOfFile()
            d.write(Data(satir.utf8))
            d.closeFile()
        }
    }

    var enCok: Double { UIDevice.current.systemVersion.hasPrefix("18.") ? 150 : 40 }

    func bekle(_ saniye: Double) async throws {
        try await Task.sleep(nanoseconds: UInt64(saniye * 1_000_000_000))
    }

    @MainActor func bul(_ v: UIView) -> WKWebView? {
        if let w = v as? WKWebView { return w }
        for alt in v.subviews {
            if let w = bul(alt) { return w }
        }
        return nil
    }

    @MainActor func webGorunumu() async throws -> WKWebView {
        for _ in 0..<60 {
            for sahne in UIApplication.shared.connectedScenes {
                for pencere in (sahne as? UIWindowScene)?.windows ?? [] {
                    if let w = bul(pencere) { return w }
                }
            }
            try await bekle(0.5)
        }
        throw Hata.webGorunumuYok
    }

    @MainActor func js(_ web: WKWebView, _ kod: String) async -> String {
        await withCheckedContinuation { devam in
            web.evaluateJavaScript(kod) { sonuc, hata in
                devam.resume(returning: hata.map { "HATA \($0.localizedDescription)" } ?? "\(sonuc ?? "boş")")
            }
        }
    }

    /// Koşul "evet" dönene dek bekler; süre dolarsa false.
    @MainActor func olana(_ web: WKWebView, _ kosul: String, saniye: Int) async throws -> Bool {
        for _ in 0..<(saniye * 2) {
            if await js(web, "(\(kosul)) ? 'evet' : 'hayır'") == "evet" { return true }
            try await bekle(0.5)
        }
        return false
    }

    /// Sahte mağazayı kurar ve uygulamada abonelik ekranını açar.
    @MainActor func abonelikEkrani(pencereli: Bool) async throws -> (SKTestSession, WKWebView) {
        let magaza = try SKTestSession(contentsOf: Bundle(for: type(of: self)).url(forResource: "Urunler", withExtension: "storekit")!)
        magaza.resetToDefaultState()
        magaza.clearTransactions()
        magaza.disableDialogs = !pencereli
        let urunler = try await Product.products(for: ["atolyem_hoca_aylik", "atolyem_usta_aylik", "atolyem_hoca_yillik", "atolyem_ek_10", "atolyem_ek_30"])
        yaz("iOS \(UIDevice.current.systemVersion), sahte mağazada \(urunler.count) ürün")

        let web = try await webGorunumu()
        guard try await olana(web, "typeof window.__magazaHazir === 'function' && document.querySelector('header button.sure, header .ikon-dugme')", saniye: 40) else {
            yaz("uygulama açılmadı: \(await js(web, "document.body.innerText.slice(0, 200)"))")
            throw Hata.webGorunumuYok
        }
        _ = await js(web, "window.__magazaHazir()")
        _ = try await olana(web, "document.querySelector('header button.sure')", saniye: 20)
        yaz("abonelik ekranı: \(await js(web, "window.__bas('header button.sure', '')"))")
        let geldi = try await olana(web, "document.querySelectorAll('.teklif .plan').length >= 5", saniye: 60)
        yaz("teklifler \(geldi ? "geldi" : "gelmedi"): \(await js(web, "window.__durumOku()"))")
        return (magaza, web)
    }

    func islemler(_ m: SKTestSession) -> String {
        let hepsi = m.allTransactions()
        return hepsi.isEmpty ? "yok" : hepsi.map(\.productIdentifier).joined(separator: ", ")
    }
}

/// Satın alma penceresi açılıyor mu? Pencerenin görüntüsünü calistir.sh dışarıdan alır.
final class Pencere: SatinAlmaTemel {
    @MainActor func testPencere() async throws {
        let (magaza, web) = try await abonelikEkrani(pencereli: true)
        yaz("pencere: Hoca düğmesi \(await js(web, "window.__bas('.teklif > .dugme', 'Hoca ile devam et')"))")
        try await bekle(40)
        yaz("pencere: 40 sn sonra \(await js(web, "window.__durumOku()"))")
        yaz("pencere: işlem \(islemler(magaza))")
    }
}

/// Karşılaştırma: aynı ürün uygulamanın kodu ve RevenueCat olmadan alınır. Bu da bitmiyorsa takılan, benzeticinin mağazasıdır.
final class Dogrudan: SatinAlmaTemel {
    @MainActor func testDogrudan() async throws {
        let magaza = try SKTestSession(contentsOf: Bundle(for: type(of: self)).url(forResource: "Urunler", withExtension: "storekit")!)
        magaza.resetToDefaultState()
        magaza.clearTransactions()
        magaza.disableDialogs = true
        guard let urun = try await Product.products(for: ["atolyem_ek_10"]).first else { return yaz("doğrudan: ürün yok") }
        let bas = Date()
        let alim = Task { @MainActor in
            do {
                let sonuc = try await urun.purchase()
                self.yaz("doğrudan: \(Int(Date().timeIntervalSince(bas))) sn sonra yanıt \(String(describing: sonuc).prefix(60))")
            } catch { self.yaz("doğrudan: \(Int(Date().timeIntervalSince(bas))) sn sonra hata \(error)") }
        }
        while magaza.allTransactions().isEmpty, Date().timeIntervalSince(bas) < enCok { try await bekle(0.5) }
        yaz("doğrudan: \(Int(Date().timeIntervalSince(bas))) sn, StoreKit işlemleri \(islemler(magaza))")
        try await bekle(3)
        alim.cancel()
    }
}

/// Pencere onaylanmış sayılarak abonelik ve ek dakika alınır; alımın mağazaya düşmesi en çok 40 sn beklenir (iOS 18
/// benzeticisinde mağaza çok yavaş: 150 sn).
final class Alim: SatinAlmaTemel {
    @MainActor func testAlim() async throws {
        let (magaza, web) = try await abonelikEkrani(pencereli: false)
        for (ad, dugme) in [("abonelik", "Hoca ile devam et"), ("ek dakika", "10 dakika al")] {
            let once = magaza.allTransactions().count
            let bas = Date()
            yaz("\(ad): düğme \(await js(web, "window.__bas('.teklif > .dugme', '\(dugme)')"))")
            while magaza.allTransactions().count == once, Date().timeIntervalSince(bas) < enCok { try await bekle(0.5) }
            yaz("\(ad): \(Int(Date().timeIntervalSince(bas))) sn, StoreKit işlemleri \(islemler(magaza))")
            try await bekle(5)
            yaz("\(ad): ekran \(await js(web, "window.__durumOku()"))")
        }
        yaz("SONUÇ \(magaza.allTransactions().count) işlem")
    }
}
