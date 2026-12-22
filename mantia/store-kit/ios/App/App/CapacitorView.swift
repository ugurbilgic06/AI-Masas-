import SwiftUI
import Capacitor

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
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(YasSinyaliPlugin())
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
        if #available(iOS 27.0, *) { altta = pencere.bounds.height < pencere.bounds.width * 2.5 ? 140 : 76 }
        let ek = UIEdgeInsets(top: max(0, 28 - pencere.safeAreaInsets.top), left: 0, bottom: max(0, altta - pencere.safeAreaInsets.bottom), right: 0)
        if additionalSafeAreaInsets != ek { additionalSafeAreaInsets = ek }
    }
}
