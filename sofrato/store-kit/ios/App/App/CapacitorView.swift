import SwiftUI
import Capacitor
import WebKit

/// WebKit gives the page the phone's language with that language's own country (tr-DE arrives as tr-TR, en-DE as en-US),
/// so the phone's region, measurement system and first weekday go to the page from here as window.SOFRATO_YEREL
/// (read by uygulama/src/cekirdek/cihazYereli.ts: default units and the week plan's first day).
final class SofratoBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(YasSinyaliPlugin())
        bridge?.registerPluginInstance(EkranPlugin())
        let yerel = Locale.current
        var bolge = yerel.region?.identifier ?? ""
        if bolge.count != 2 || !bolge.allSatisfy({ $0.isASCII && $0.isUppercase }) { bolge = "" }
        let olcu = yerel.measurementSystem == .us ? "abd" : "metrik"
        let ilkGun = Calendar.current.firstWeekday
        let betik = "window.SOFRATO_YEREL={bolge:'\(bolge)',olcu:'\(olcu)',ilkGun:\(ilkGun)};"
        webView?.configuration.userContentController.addUserScript(
            WKUserScript(source: betik, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        pencereDugmeleriPayi()
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        pencereDugmeleriPayi()
    }

    /// On iPad an iPhone app opens in a window and the system draws its own buttons over the page; no API reports where they
    /// are. Measured in the simulator:
    /// - iPadOS 26: no safe area at all, the three dots at the top left sit within the first 28 pt. The top inset is filled
    ///   up to 28 pt.
    /// - iPadOS 27: the top inset is already 32 pt (the dots are handled in SceneDelegate). Two round buttons (enlarge,
    ///   rotate) cover the bottom right corner: side by side up to 68 pt in portrait (window 410 x 1180), stacked up to
    ///   133 pt in landscape (410 x 820). The bottom inset is filled up to 76 or 140 pt, so the menu and the bottom buttons
    ///   stay above them.
    private func pencereDugmeleriPayi() {
        guard #available(iOS 26.0, *), UIDevice.current.model.hasPrefix("iPad"), let pencere = view.window else { return }
        var ek = UIEdgeInsets.zero
        ek.top = max(0, 28 - pencere.safeAreaInsets.top)
        if #available(iOS 27.0, *) {
            let alt: CGFloat = pencere.bounds.height < pencere.bounds.width * 2.5 ? 140 : 76
            ek.bottom = max(0, alt - pencere.safeAreaInsets.bottom)
        }
        if additionalSafeAreaInsets != ek { additionalSafeAreaInsets = ek }
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        SofratoBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
