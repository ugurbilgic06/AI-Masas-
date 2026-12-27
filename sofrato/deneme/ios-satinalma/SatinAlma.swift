// Sofrato'nun kendi uygulaması içinde çalışan satın alma denemesi: abonelik ekranını açar, düğmeye basar, alımın iPhone'un
// mağazasına (StoreKit) düştüğüne ve uygulamanın dakikaları açtığına bakar. Mağaza Xcode'un sahte mağazasıdır
// (Urunler.storekit), para geçmez; kabuk, köprü, RevenueCat eklentisi ve sunucunun kodu gerçektir. calistir.sh çalıştırır.
// Düzen Müzik Hocam'ın denemesinden (enstruman/deneme/ios-satinalma).
import StoreKit
import StoreKitTest
import WebKit
import XCTest

class SatinAlmaTemel: XCTestCase {
    enum Hata: Error { case webGorunumuYok, alinamadi }

    /// Satırlar bilgisayardaki dosyaya da yazılır: calistir.sh ekran görüntüsünün anını ("CEK ad") o dosyadan bilir.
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

    func cek(_ ad: String) async throws {
        yaz("CEK \(ad)")
        try await bekle(4)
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

    /// Seçicideki yazılardan biri aranan parçayı içerene dek bekler.
    @MainActor func yazana(_ web: WKWebView, _ secici: String, _ parca: String, saniye: Int = 40) async throws -> Bool {
        try await olana(web, "window.__yazi('\(secici)').includes('\(parca)')", saniye: saniye)
    }

    /// Yazıların hepsi görünene dek bekler. (`&&` ile birleştirilmez: Swift, async çağrıyı `&&` işaretinin sağında derlemez.)
    @MainActor func hepsiYazana(_ web: WKWebView, _ secici: String, _ parcalar: [String], saniye: Int = 40) async throws -> Bool {
        for parca in parcalar {
            guard try await yazana(web, secici, parca, saniye: saniye) else { return false }
        }
        return true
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
    @MainActor func abonelikEkrani(pencereli: Bool = false) async throws -> (SKTestSession, WKWebView) {
        let magaza = try SKTestSession(contentsOf: Bundle(for: type(of: self)).url(forResource: "Urunler", withExtension: "storekit")!)
        magaza.resetToDefaultState()
        magaza.clearTransactions()
        magaza.disableDialogs = !pencereli
        let urunler = try await Product.products(for: ["sofrato_sef_aylik", "sofrato_bassef_aylik", "sofrato_sef_yillik", "sofrato_ek_10", "sofrato_ek_30"])
        yaz("iOS \(UIDevice.current.systemVersion), sahte mağazada \(urunler.count) ürün")

        let web = try await webGorunumu()
        guard try await olana(web, "typeof window.__magazaHazir === 'function' && document.querySelector('nav.alt-menu button')", saniye: 60) else {
            yaz("uygulama açılmadı: \(await js(web, "document.body.innerText.slice(0, 200)"))")
            throw Hata.webGorunumuYok
        }
        _ = await js(web, "window.__magazaHazir()")
        yaz("abonelik ekranı: \(try await bas(web, "nav.alt-menu button", "Account")), \(try await bas(web, ".sure button", "Subscription options"))")
        let geldi = try await olana(web, "document.querySelectorAll('.teklif .plan').length === 5", saniye: 60)
        yaz("beş ürün \(geldi ? "geldi" : "GELMEDİ"): \(await js(web, "window.__durumOku()"))")
        return (magaza, web)
    }

    @MainActor func islemler(_ m: SKTestSession) -> String {
        let hepsi = m.allTransactions()
        return hepsi.isEmpty ? "yok" : hepsi.map(\.productIdentifier).joined(separator: ", ")
    }

    /// Planı seçer, düğmeye basar, mağazadan dönmesini bekler.
    @MainActor func al(_ magaza: SKTestSession, _ web: WKWebView, _ ad: String, urun: String, plan: String, dugme: String) async throws {
        let basla = Date()
        yaz("\(ad): plan \(try await bas(web, ".teklif .plan", plan)), düğme \(try await bas(web, ".teklif .satin-al", dugme))")
        let alindi = try await olana(web, "JSON.parse(window.__durumOku()).alinan.includes('\(urun)')", saniye: 120)
        yaz("\(ad): \(alindi ? "ALINDI" : "ALINAMADI") (\(Int(Date().timeIntervalSince(basla))) sn), StoreKit işlemleri: \(islemler(magaza))")
    }

    @MainActor func acildi(_ web: WKWebView, _ ad: String, _ tamam: Bool) async {
        yaz("\(ad): uygulamada \(tamam ? "AÇILDI" : "AÇILMADI") \(await js(web, "window.__durumOku()"))")
    }
}

/// Yeni açılmış iOS 27 benzeticisinde sahte mağazaya ilk bağlanan koşu alım yapamıyor ("Sign in to Apple Account"), ikincisi
/// yapıyor. Bu koşu yalnız ilk bağlantıyı kurar; sonucu sayılmaz, alımı sonraki koşunun başında silinir.
final class Isinma: SatinAlmaTemel {
    @MainActor func testIsinma() async throws {
        let (magaza, _) = try await abonelikEkrani()
        if let urun = try await Product.products(for: ["sofrato_ek_10"]).first {
            Task { _ = try? await urun.purchase() }
        }
        try await bekle(10)
        yaz("ısınma: \(islemler(magaza))")
    }
}

/// Mağaza penceresi onaylanmış sayılır. Ücretsiz kullanıcı ek dakika alır, sonra abone olur, abone olarak yine ek dakika alır.
final class Alim: SatinAlmaTemel {
    @MainActor func testAlim() async throws {
        let (magaza, web) = try await abonelikEkrani()
        _ = await js(web, "document.querySelector('.teklif').scrollIntoView()")
        try await cek("planlar")

        try await al(magaza, web, "ek dakika", urun: "sofrato_ek_30", plan: "30 minutes", dugme: "Get 30 minutes")
        await acildi(web, "ek dakika", try await yazana(web, ".ek-bakiye", "Your extra minutes: 30 min"))

        // Abonelik açılınca ekran kapanır, Hesap'a dönülür; plan ve ek dakika orada görünür.
        try await al(magaza, web, "abonelik", urun: "sofrato_bassef_aylik", plan: "Head Chef", dugme: "Continue with Head Chef")
        let plan = try await hepsiYazana(web, ".hesap .sure", ["Head Chef subscription", "65 min", "Your extra minutes: 30 min"])
        await acildi(web, "abonelik", plan)
        try await cek("abone")

        yaz("abonenin ek dakika ekranı: \(try await bas(web, ".hesap .sure button", "Get extra minutes"))")
        try await al(magaza, web, "abonenin ek dakikası", urun: "sofrato_ek_10", plan: "10 minutes", dugme: "Get 10 minutes")
        await acildi(web, "abonenin ek dakikası", try await yazana(web, ".ek-bakiye", "Your extra minutes: 40 min"))
        yaz("SONUÇ \(magaza.allTransactions().count) işlem")
    }
}

/// Aynı Apple hesabında daha önce alınmış abonelik, yeni telefonda "Restore purchases" ile açılır.
final class GeriYukle: SatinAlmaTemel {
    @MainActor func testGeriYukle() async throws {
        let (magaza, web) = try await abonelikEkrani()
        // Alım uygulamanın dışında yapılır ve kapatılır: uygulama ve RevenueCat onu yalnız geri yüklemede görür.
        guard let urun = try await Product.products(for: ["sofrato_sef_aylik"]).first,
              case .success(.verified(let islem)) = try await urun.purchase() else { throw Hata.alinamadi }
        await islem.finish()
        yaz("önceki alım: \(islemler(magaza)), plan listesi duruyor: \(await js(web, "document.querySelectorAll('.teklif .plan').length"))")
        yaz("geri yükleme: düğme \(try await bas(web, ".teklif .bag", "Restore purchases"))")
        let plan = try await hepsiYazana(web, ".hesap .sure", ["Chef subscription", "45 min"], saniye: 60)
        await acildi(web, "geri yükleme", plan)
    }
}

/// Hesapta alım yokken geri yükleme ne diyor; satın alma penceresi açılıyor mu (görüntüsünü calistir.sh alır)?
final class Pencere: SatinAlmaTemel {
    @MainActor func testPencere() async throws {
        let (magaza, web) = try await abonelikEkrani(pencereli: true)
        yaz("alım yokken geri yükleme: düğme \(try await bas(web, ".teklif .bag", "Restore purchases"))")
        let soyledi = try await yazana(web, ".teklif .durum", "No active Sofrato subscription found")
        yaz("alım yokken geri yükleme: uygulama \(soyledi ? "SÖYLEDİ" : "SÖYLEMEDİ") \(await js(web, "window.__durumOku()"))")
        yaz("pencere: plan \(try await bas(web, ".teklif .plan", "Chef, annual")), düğme \(try await bas(web, ".teklif .satin-al", "Continue with Chef, annual"))")
        try await bekle(14)
        try await cek("pencere")
        yaz("pencere: \(await js(web, "window.__durumOku()")), işlem \(islemler(magaza))")
    }
}
