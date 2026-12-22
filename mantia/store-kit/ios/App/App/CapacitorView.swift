import SwiftUI
import Combine
import Capacitor

/// Sayfanın rengi (theme-color). iOS 26'dan beri klavyenin köşeleri yuvarlak, üstündeki düğmelerin arası boştur: arkalarından
/// pencerenin zemini görünür. Aynı renk olmazsa sayfayla klavye arasında beyaz bir şerit kalır.
final class Zemin: ObservableObject {
    static let ortak = Zemin()
    @Published var renk = Color(red: 16 / 255, green: 20 / 255, blue: 33 / 255) // açılış ekranı
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        MantiaViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// iPhone uygulaması iPad'de bir pencerede açılır ve sistem sayfanın üstüne pencere düğmeleri çizer, bunları güvenli alana
/// katmaz: iPadOS 26'dan beri sol üstte üç nokta (28 pt'ye kadar; SceneDelegate'te .minimal), iPadOS 27'den beri sağ altta
/// iki yuvarlak düğme (dik iPad'de yan yana, alttan 68 pt'ye kadar; yatay iPad'de üst üste, 133 pt'ye kadar). Geri düğmesi ve
/// sekmeler altlarında kalmasın diye paylar tamamlanır.
class MantiaViewController: CAPBridgeViewController {
    private var renkGozu: AnyCancellable?

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(YasSinyaliPlugin())
        bridge?.registerPluginInstance(EkranPlugin())
        bridge?.registerPluginInstance(KanalPlugin())
        // Klavyeye yeri bu görünümün kısalması açar (App.swift). Web görünümü aynı payı bir de kendisi bırakıp sayfayı
        // kaydırmasın diye klavye haberleri kesilir (Capacitor'ın Keyboard eklentisi de böyle yapar).
        guard let webView else { return }
        for haber in [UIResponder.keyboardWillShowNotification, UIResponder.keyboardWillHideNotification,
                      UIResponder.keyboardWillChangeFrameNotification, UIResponder.keyboardDidChangeFrameNotification] {
            NotificationCenter.default.removeObserver(webView, name: haber, object: nil)
        }
        renkGozu = webView.publisher(for: \.themeColor).sink { renk in
            if let renk { Zemin.ortak.renk = Color(uiColor: renk) }
        }
    }

    override func viewIsAppearing(_ animated: Bool) {
        super.viewIsAppearing(animated)
        pencereDugmeleriPayi()
    }

    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        pencereDugmeleriPayi()
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        pencereDugmeleriPayi()
    }

    private func pencereDugmeleriPayi() {
        guard #available(iOS 26.0, *), UIDevice.current.model.hasPrefix("iPad"), let pencere = view.window else { return }
        var altta: CGFloat = 0
        // iPad yan çevrilince pencere kısalır (410 x 1180 yerine 410 x 820): düğmelerin dizilişi boydan anlaşılır.
        // Klavye açıkken görünüm onun üstünde biter, düğmeler altında kalır.
        let dipte = view.convert(view.bounds, to: pencere).maxY > pencere.bounds.height - 1
        if #available(iOS 27.0, *), dipte { altta = pencere.bounds.height < pencere.bounds.width * 2.5 ? 140 : 76 }
        let ek = UIEdgeInsets(top: max(0, 28 - pencere.safeAreaInsets.top), left: 0, bottom: max(0, altta - pencere.safeAreaInsets.bottom), right: 0)
        if additionalSafeAreaInsets != ek { additionalSafeAreaInsets = ek }
    }
}

/// Canlı okumada (telefon fincana ya da kartlara bakarken) ekran kararmaz; başka ekranda iPhone'un kendi süresi işler.
/// Sayfanın kendi isteği (navigator.wakeLock) yetmez: WebKit ilk izni ancak dokunuştan sonraki birkaç saniyede verir, ilk
/// okumada araya kamera ve mikrofon izni pencereleri girer.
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
