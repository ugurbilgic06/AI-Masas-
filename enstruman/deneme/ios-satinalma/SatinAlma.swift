// Müzik Hocam'ın kendi uygulaması içinde çalışan satın alma denemesi: abonelik ekranını açar, düğmeye basar, alımın
// iPhone'un mağazasına (StoreKit) düştüğüne ve uygulamanın planı açtığına bakar. Mağaza Xcode'un sahte mağazasıdır
// (Urunler.storekit), para geçmez; kabuk, köprü ve RevenueCat eklentisi gerçektir. Atölyem'in denemesinden. calistir.sh
import StoreKit
import StoreKitTest
import WebKit
import XCTest

class SatinAlmaTemel: XCTestCase {
    enum Hata: Error { case webGorunumuYok }

    /// Satırlar bilgisayardaki dosyaya da yazılır: calistir.sh ekran görüntüsünün anını o dosyadan bilir.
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
        for _ in 0..<80 {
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

    /// Koşul doğru olana dek bekler; süre dolarsa false.
    @MainActor func olana(_ web: WKWebView, _ kosul: String, saniye: Int) async throws -> Bool {
        for _ in 0..<(saniye * 2) {
            if await js(web, "(\(kosul)) ? 'evet' : 'hayır'") == "evet" { return true }
            try await bekle(0.5)
        }
        return false
    }

    /// Düğme görünene dek bekler ve basar.
    @MainActor func bas(_ web: WKWebView, _ secici: String, _ yazi: String) async throws -> String {
        var son = "yok"
        for _ in 0..<60 {
            son = await js(web, "window.__bas('\(secici)', '\(yazi)')")
            if son == "basıldı" { break }
            try await bekle(0.5)
        }
        return son
    }

    /// Sahte mağazayı kurar ve uygulamada abonelik ekranını açar.
    @MainActor func abonelikEkrani(pencereli: Bool) async throws -> (SKTestSession, WKWebView) {
        let magaza = try SKTestSession(contentsOf: Bundle(for: type(of: self)).url(forResource: "Urunler", withExtension: "storekit")!)
        magaza.resetToDefaultState()
        magaza.clearTransactions()
        magaza.disableDialogs = !pencereli
        let urunler = try await Product.products(for: ["enstruman_hoca_aylik", "enstruman_usta_aylik", "enstruman_hoca_yillik", "enstruman_ek_10", "enstruman_ek_30"])
        yaz("iOS \(UIDevice.current.systemVersion), sahte mağazada \(urunler.count) ürün")

        let web = try await webGorunumu()
        guard try await olana(web, "typeof window.__magazaHazir === 'function' && document.querySelector('#uygulama button')", saniye: 60) else {
            yaz("uygulama açılmadı: \(await js(web, "document.body.innerText.slice(0, 200)"))")
            throw Hata.webGorunumuYok
        }
        _ = await js(web, "window.__magazaHazir()")
        yaz("abonelik ekranı: \(try await bas(web, "button", "Ayarlar")), \(try await bas(web, "button", "Planları gör"))")
        let geldi = try await olana(web, "document.querySelectorAll('.teklif .plan').length === 5", saniye: 60)
        yaz("beş ürün \(geldi ? "geldi" : "GELMEDİ"): \(await js(web, "window.__durumOku()"))")
        return (magaza, web)
    }

    func islemler(_ m: SKTestSession) -> String {
        let hepsi = m.allTransactions()
        return hepsi.isEmpty ? "yok" : hepsi.map(\.productIdentifier).joined(separator: ", ")
    }
}

/// Pencere onaylanmış sayılarak önce ek dakika, sonra abonelik alınır; ikisinin de uygulamada açıldığına bakılır.
final class Alim: SatinAlmaTemel {
    @MainActor func testAlim() async throws {
        let (magaza, web) = try await abonelikEkrani(pencereli: false)
        for (ad, urun, plan, dugme, ayarlarda) in [
            ("ek dakika", "enstruman_ek_30", "30 dakika", "30 dakika al", "30 dk ek"),
            ("abonelik", "enstruman_usta_aylik", "Usta", "Abone ol", "65 dk / ay"),
        ] {
            let bas = Date()
            yaz("\(ad): plan \(try await self.bas(web, ".teklif .plan", plan)), düğme \(try await self.bas(web, ".teklif .al", dugme))")
            let alindi = try await olana(web, "JSON.parse(window.__durumOku()).alinan.includes('\(urun)')", saniye: 120)
            yaz("\(ad): \(alindi ? "ALINDI" : "ALINAMADI") (\(Int(Date().timeIntervalSince(bas))) sn), StoreKit işlemleri: \(islemler(magaza))")
            // Alım bitince uygulama abonelik ekranını kapatır, Ayarlar'a döner; süre orada görünür.
            let acildi = try await olana(web, "!document.querySelector('.teklif') && (document.querySelector('.bakiye')?.innerText || '').includes('\(ayarlarda)')", saniye: 30)
            yaz("\(ad): uygulamada \(acildi ? "AÇILDI" : "AÇILMADI") \(await js(web, "window.__durumOku()"))")
            if ad == "ek dakika" { _ = try await self.bas(web, "button", "Planları gör") }
        }
        yaz("SONUÇ \(magaza.allTransactions().count) işlem")
    }
}

/// Satın alma penceresi açılıyor mu? Görüntüsünü calistir.sh dışarıdan alır.
final class Pencere: SatinAlmaTemel {
    @MainActor func testPencere() async throws {
        let (magaza, web) = try await abonelikEkrani(pencereli: true)
        yaz("pencere: plan \(try await bas(web, ".teklif .plan", "Hoca, yıllık")), düğme \(try await bas(web, ".teklif .al", "Abone ol"))")
        try await bekle(30)
        yaz("pencere: 30 sn sonra \(await js(web, "window.__durumOku()")), işlem \(islemler(magaza))")
    }
}
