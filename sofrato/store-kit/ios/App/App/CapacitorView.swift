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

    /// On iPad an iPhone app opens in a window. The system draws two round buttons (enlarge, rotate) over its bottom right
    /// corner; they are not part of the safe area and no API reports them (measured on iPadOS 27.3: up to 68 pt from the
    /// bottom). The bottom inset is filled up to 72 pt so the menu and the bottom buttons stay above them. The three dots at
    /// the top left are handled in SceneDelegate.
    private func pencereDugmeleriPayi() {
        guard #available(iOS 26.0, *), UIDevice.current.model.hasPrefix("iPad"), let pencere = view.window else { return }
        let ek = max(0, 72 - pencere.safeAreaInsets.bottom)
        if additionalSafeAreaInsets.bottom != ek { additionalSafeAreaInsets.bottom = ek }
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        SofratoBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
