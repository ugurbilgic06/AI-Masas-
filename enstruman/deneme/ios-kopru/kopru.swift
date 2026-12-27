// Tek ekranlık deneme uygulaması: kopru.html'i Capacitor gibi bir WKWebView'da açar, "bridge" işleyicisine ulaşan
// iletileri ve sayfanın sonucunu yazar. Kullanım: calistir.sh
import UIKit
import WebKit

func yaz(_ s: String) {
  print("KOPRU " + s)
  fflush(stdout)
}

final class Ekran: UIViewController, WKScriptMessageHandler {
  override func viewDidLoad() {
    super.viewDidLoad()
    let ayar = WKWebViewConfiguration()
    ayar.userContentController.add(self, name: "bridge")
    ayar.userContentController.add(self, name: "sonuc")
    let web = WKWebView(frame: view.bounds, configuration: ayar)
    view.addSubview(web)
    let yol = Bundle.main.url(forResource: "kopru", withExtension: "html")!
    web.loadHTMLString(try! String(contentsOf: yol, encoding: .utf8), baseURL: URL(string: "https://localhost/"))
  }

  func userContentController(_ denetci: WKUserContentController, didReceive ileti: WKScriptMessage) {
    if ileti.name == "sonuc" {
      yaz("sayfa \(ileti.body)")
      yaz("bitti")
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { exit(0) }
      return
    }
    let veri = try? JSONSerialization.data(withJSONObject: ileti.body, options: [.sortedKeys])
    yaz("yerel " + (veri.flatMap { String(data: $0, encoding: .utf8) } ?? String(describing: ileti.body)))
  }
}

@main
final class Uygulama: UIResponder, UIApplicationDelegate {
  var window: UIWindow?

  func application(_ uygulama: UIApplication, didFinishLaunchingWithOptions secenek: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
    yaz("iOS \(UIDevice.current.systemVersion)")
    window = UIWindow(frame: UIScreen.main.bounds)
    window?.rootViewController = Ekran()
    window?.makeKeyAndVisible()
    return true
  }
}
