import SwiftUI
import Capacitor

@main
struct CapacitorApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            CapacitorView()
                .ignoresSafeArea(.container) // klavye açılınca sayfa kısalır, yazılan yer altında kalmaz
                // iOS 26'dan beri klavyenin köşeleri yuvarlak; arkasından pencerenin zemini görünür. Yazı alanları beyaz yaprakta.
                .background(Color.white.ignoresSafeArea())
                .onOpenURL { url in
                    SceneDelegateProxy.shared.handle(openURL: url)
                }
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    SceneDelegateProxy.shared.handle(userActivity: activity)
                }
        }
    }
}
