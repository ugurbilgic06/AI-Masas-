// Mantia'nın kendi uygulaması içinde çalışan satın alma denemesi: plan ekranını açar, düğmeye basar, alımın iPhone'un
// mağazasına (StoreKit) düştüğüne ve uygulamanın planı açtığına bakar. Mağaza Xcode'un sahte mağazasıdır (Urunler.storekit),
// para geçmez; kabuk, köprü ve RevenueCat eklentisi gerçektir. Müzik Hocam'ın denemesinden uyarlandı. calistir.sh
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
    @MainActor func bas(_ web: WKWebView, _ secici: String, _ yazi: String = "") async throws -> String {
        var son = "yok"
        for _ in 0..<60 {
            son = await js(web, "window.__bas('\(secici)', '\(yazi)')")
            if son == "basıldı" { break }
            try await bekle(0.5)
        }
        return son
    }

    /// Sahte mağazayı kurar ve uygulamada plan ekranını açar.
    @MainActor func planEkrani(pencereli: Bool) async throws -> (SKTestSession, WKWebView) {
        let magaza = try SKTestSession(contentsOf: Bundle(for: type(of: self)).url(forResource: "Urunler", withExtension: "storekit")!)
        magaza.resetToDefaultState()
        magaza.clearTransactions()
        magaza.disableDialogs = !pencereli
        let urunler = try await Product.products(for: ["mantia_plus_aylik", "mantia_plus_yillik", "mantia_pro_aylik", "mantia_pro_yillik", "mantia_dk_15", "mantia_dk_45"])
        yaz("iOS \(UIDevice.current.systemVersion), sahte mağazada \(urunler.count) ürün")

        let web = try await webGorunumu()
        guard try await olana(web, "typeof window.__magazaHazir === 'function' && document.querySelector('#uygulama button')", saniye: 60) else {
            yaz("uygulama açılmadı: \(await js(web, "document.body.innerText.slice(0, 200)"))")
            throw Hata.webGorunumuYok
        }
        _ = await js(web, "window.__magazaHazir()")
        yaz("plan ekranı: \(try await bas(web, "button.cip.dakika"))")
        let geldi = try await olana(web, "document.querySelectorAll('.teklif .plan').length === 2 && document.querySelector('.satin-al:not(:disabled)')", saniye: 60)
        yaz("aylık planlar \(geldi ? "geldi" : "GELMEDİ"): \(await js(web, "window.__durumOku()"))")
        return (magaza, web)
    }

    func islemler(_ m: SKTestSession) -> String {
        let hepsi = m.allTransactions()
        return hepsi.isEmpty ? "yok" : hepsi.map(\.productIdentifier).joined(separator: ", ")
    }

    /// Düğmeye basar, alımın mağazaya düştüğünü ve uygulamanın süreyi açtığını yazar.
    @MainActor func al(_ web: WKWebView, _ magaza: SKTestSession, _ ad: String, _ urun: String, dugme: String, kalan: String) async throws {
        let bas = Date()
        yaz("\(ad): düğme \(try await self.bas(web, ".teklif .satin-al", dugme))")
        let alindi = try await olana(web, "JSON.parse(window.__durumOku()).alinan.includes('\(urun)')", saniye: 120)
        yaz("\(ad): \(alindi ? "ALINDI" : "ALINAMADI") (\(Int(Date().timeIntervalSince(bas))) sn), StoreKit işlemleri: \(islemler(magaza))")
        // Alım bitince uygulama plan ekranını kendisi kapatır; süre, ekran yeniden açılınca orada görünür.
        let kapandi = try await olana(web, "!document.querySelector('.teklif')", saniye: 30)
        _ = try await self.bas(web, "button.cip.dakika")
        let acildi = try await olana(web, "(document.querySelector('.abonelik .kalan')?.innerText || '').trim().startsWith('\(kalan)')", saniye: 30)
        yaz("\(ad): uygulamada \(kapandi && acildi ? "AÇILDI" : "AÇILMADI") \(await js(web, "window.__durumOku()"))")
    }
}

/// Pencere onaylanmış sayılarak önce Plus, sonra 15 dakikalık paket alınır; ikisinin de uygulamada açıldığına bakılır.
final class Alim: SatinAlmaTemel {
    @MainActor func testAlim() async throws {
        let (magaza, web) = try await planEkrani(pencereli: false)
        try await al(web, magaza, "abonelik", "mantia_plus_aylik", dugme: "Subscribe for", kalan: "20")
        yaz("dakika paneli: \(try await bas(web, ".plan-eylem button", "Add minutes"))")
        try await al(web, magaza, "dakika paketi", "mantia_dk_15", dugme: "Buy 15 minutes", kalan: "35")
        yaz("SONUÇ \(magaza.allTransactions().count) işlem")
    }
}

/// Satın alma penceresi açılıyor mu? Görüntüsünü calistir.sh dışarıdan alır.
final class Pencere: SatinAlmaTemel {
    @MainActor func testPencere() async throws {
        let (magaza, web) = try await planEkrani(pencereli: true)
        yaz("pencere: düğme \(try await bas(web, ".teklif .satin-al", "Subscribe for"))")
        try await bekle(30)
        yaz("pencere: 30 sn sonra \(await js(web, "window.__durumOku()")), işlem \(islemler(magaza))")
    }
}
