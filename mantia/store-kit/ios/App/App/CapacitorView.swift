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
/// iki yuvarlak düğme (alttan 68 pt'ye kadar). Geri düğmesi ve sekmeler altlarında kalmasın diye paylar tamamlanır.
class MantiaViewController: CAPBridgeViewController {
    override func viewIsAppearing(_ animated: Bool) {
        super.viewIsAppearing(animated)
        pencereDugmeleriPayi()
    }

    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        pencereDugmeleriPayi()
    }

    private func pencereDugmeleriPayi() {
        guard #available(iOS 26.0, *), UIDevice.current.model.hasPrefix("iPad"), let pencere = view.window else { return }
        var altta: CGFloat = 0
        if #available(iOS 27.0, *) { altta = 76 }
        let ek = UIEdgeInsets(top: max(0, 28 - pencere.safeAreaInsets.top), left: 0, bottom: max(0, altta - pencere.safeAreaInsets.bottom), right: 0)
        if additionalSafeAreaInsets != ek { additionalSafeAreaInsets = ek }
    }
}
