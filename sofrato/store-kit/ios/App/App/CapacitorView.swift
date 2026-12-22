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
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        SofratoBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
