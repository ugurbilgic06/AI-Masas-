import UIKit
import Capacitor
#if canImport(DeclaredAgeRange)
import DeclaredAgeRange
#endif

/// Uygulamanın ana görünümü: Capacitor köprüsü ve uygulamaya özel eklentiler.
class AtolyemViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(YasSinyaliPlugin())
        bridge?.registerPluginInstance(EkranPlugin())
        // Klavyeye yeri bu görünümün kısalması açar (App.swift). Web görünümü aynı payı bir de kendisi bırakıp sayfayı
        // kaydırmasın diye klavye haberleri kesilir (Capacitor'ın Keyboard eklentisi de böyle yapar).
        guard let webView else { return }
        for haber in [UIResponder.keyboardWillShowNotification, UIResponder.keyboardWillHideNotification,
                      UIResponder.keyboardWillChangeFrameNotification, UIResponder.keyboardDidChangeFrameNotification] {
            NotificationCenter.default.removeObserver(webView, name: haber, object: nil)
        }
    }

    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        pencereDugmeleriPayi()
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        pencereDugmeleriPayi()
    }

    /// iPhone uygulaması iPad'de bir pencerede açılır; sistem kendi düğmelerini sayfanın üstüne çizer, yerlerini bildiren
    /// bir API yoktur (benzeticide ölçüldü):
    /// - iPadOS 26: güvenli pay 0, sol üstteki üç nokta ilk 28 pt'nin içinde. Üst pay 28 pt'ye tamamlanır.
    /// - iPadOS 27: üst pay 32 (üç noktayı SceneDelegate oraya alır). Sağ altta iki yuvarlak düğme (büyüt, döndür) durur:
    ///   iPad dikken yan yana, alttan 68 pt'ye kadar (pencere 410 x 1180); yatıkken üst üste, 133 pt'ye kadar (410 x 820).
    ///   Sekmeler üstlerinde kalsın diye alt pay 76 ya da 140 pt'ye tamamlanır. Klavye açıkken görünüm onun üstünde biter,
    ///   düğmeler altında kalır: ek pay gerekmez.
    private func pencereDugmeleriPayi() {
        guard #available(iOS 26.0, *), UIDevice.current.model.hasPrefix("iPad"), let pencere = view.window else { return }
        var ek = UIEdgeInsets.zero
        ek.top = max(0, 28 - pencere.safeAreaInsets.top)
        let dipte = view.convert(view.bounds, to: pencere).maxY > pencere.bounds.height - 1
        if #available(iOS 27.0, *), dipte {
            let alt: CGFloat = pencere.bounds.height < pencere.bounds.width * 2.5 ? 140 : 76
            ek.bottom = max(0, alt - pencere.safeAreaInsets.bottom)
        }
        if additionalSafeAreaInsets != ek { additionalSafeAreaInsets = ek }
    }
}

/// Canlı derste ve proje adımları okunurken (eller iş başındayken) ekran kararmaz; başka sayfada iPhone'un kendi süresi
/// işler. Sayfanın kendi isteği (navigator.wakeLock) yetmez: WebKit ilk izni ancak dokunuştan sonraki birkaç saniyede verir,
/// ilk derste araya kamera ve mikrofon izni pencereleri girer.
@objc(EkranPlugin)
public class EkranPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "EkranPlugin"
    public let jsName = "Ekran"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "acikTut", returnType: CAPPluginReturnPromise)
    ]

    /// { acik }: true ise uygulama öndeyken ekran kapanmaz. Yanıt sistemdeki son durumdur.
    @objc func acikTut(_ call: CAPPluginCall) {
        let acik = call.getBool("acik") ?? false
        DispatchQueue.main.async {
            UIApplication.shared.isIdleTimerDisabled = acik
            call.resolve(["acik": UIApplication.shared.isIdleTimerDisabled])
        }
    }
}

/// App Store'un yaş aralığı sinyali (Declared Age Range): ABD eyalet yaş yasaları (Texas SB 2420 ve
/// sonrakiler) ve canlı ders ile desen okumanın 18 yaş altına kapalı olması için (Google Gemini şartı).
///
/// Yalnız sistem "bu kişi için yaş güvencesi gerekli" derse (isEligibleForAgeFeatures, iOS 26.2+) yaş
/// aralığı istenir; Türkiye'de, eski iOS sürümlerinde ve eski Xcode ile derlenmiş pakette hiçbir şey
/// göstermez. Yanıt: { uygulanir, durum, alt?, ust? }; alt/ust yaş aralığının sınırlarıdır
/// (13, 16 ve 18 eşikleriyle: 12 ve altı, 13-15, 16-17, 18 ve üstü).
@objc(YasSinyaliPlugin)
public class YasSinyaliPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "YasSinyaliPlugin"
    public let jsName = "YasSinyali"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "kontrol", returnType: CAPPluginReturnPromise)
    ]

    @objc func kontrol(_ call: CAPPluginCall) {
        #if canImport(DeclaredAgeRange) && compiler(>=6.2.3)
        if #available(iOS 26.2, *) {
            Task { @MainActor in
                call.resolve(await self.sor())
            }
            return
        }
        #endif
        call.resolve(["uygulanir": false, "durum": "desteklenmiyor"])
    }

    #if canImport(DeclaredAgeRange) && compiler(>=6.2.3)
    @available(iOS 26.2, *)
    @MainActor
    private func sor() async -> [String: Any] {
        // Apple'ın uygunluk denetimi bazı sürümlerde hiç dönmeyebiliyor: en çok 8 saniye beklenir.
        guard let uygun = await uygunluk(saniye: 8) else {
            return ["uygulanir": false, "durum": "hata"]
        }
        guard uygun else {
            return ["uygulanir": false, "durum": "yok"]
        }
        guard let ekran = bridge?.viewController else {
            return ["uygulanir": true, "durum": "hata"]
        }
        do {
            let yanit = try await AgeRangeService.shared.requestAgeRange(ageGates: 13, 16, 18, in: ekran)
            switch yanit {
            case .sharing(let aralik):
                var sonuc: [String: Any] = ["uygulanir": true, "durum": "paylasildi"]
                if let alt = aralik.lowerBound { sonuc["alt"] = alt }
                if let ust = aralik.upperBound { sonuc["ust"] = ust }
                return sonuc
            case .declinedSharing:
                return ["uygulanir": true, "durum": "reddetti"]
            @unknown default:
                return ["uygulanir": true, "durum": "hata"]
            }
        } catch {
            return ["uygulanir": true, "durum": "hata"]
        }
    }

    /// isEligibleForAgeFeatures'ı süre sınırıyla sorar; süre dolarsa ya da hata olursa nil.
    @available(iOS 26.2, *)
    @MainActor
    private func uygunluk(saniye: Double) async -> Bool? {
        let tek = TekSefer()
        return await withCheckedContinuation { (devam: CheckedContinuation<Bool?, Never>) in
            Task { @MainActor in
                let cevap = try? await AgeRangeService.shared.isEligibleForAgeFeatures
                if !tek.bitti {
                    tek.bitti = true
                    devam.resume(returning: cevap)
                }
            }
            Task { @MainActor in
                try? await Task.sleep(nanoseconds: UInt64(saniye * 1_000_000_000))
                if !tek.bitti {
                    tek.bitti = true
                    devam.resume(returning: nil)
                }
            }
        }
    }
    #endif
}

/// Süre sınırlı beklemede devam çağrısının yalnız bir kez yapılması için.
@MainActor
private final class TekSefer {
    var bitti = false
}
