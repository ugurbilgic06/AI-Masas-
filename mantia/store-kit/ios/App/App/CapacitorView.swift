import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        MantiaViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// iPhone uygulaması iPad'de bir pencerede açılır. iPadOS 26'dan beri pencere düğmeleri (sol üstte üç nokta) sayfanın
/// üstüne çizilir ama güvenli alana katılmaz; geri düğmesi altlarında kalmasın diye üstte en az 28 pt boş bırakılır.
class MantiaViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        pencereDugmeleriPayi()
    }

    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        pencereDugmeleriPayi()
    }

    private func pencereDugmeleriPayi() {
        guard #available(iOS 26.0, *), UIDevice.current.model.hasPrefix("iPad") else { return }
        let sistem = view.safeAreaInsets.top - additionalSafeAreaInsets.top
        let ek = max(0, 28 - sistem)
        if additionalSafeAreaInsets.top != ek { additionalSafeAreaInsets.top = ek }
    }
}
