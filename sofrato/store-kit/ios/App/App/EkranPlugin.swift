import UIKit
import Capacitor

/// Şefle pişirirken ve tarif okunurken (eller iş başındayken) ekran kararmaz; başka sayfada iPhone'un kendi süresi işler.
/// Sayfanın kendi isteği (navigator.wakeLock) yetmez: WebKit ilk izni ancak dokunuştan sonraki birkaç saniyede verir, ilk
/// pişirmede araya kamera ve mikrofon izni pencereleri girer.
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
