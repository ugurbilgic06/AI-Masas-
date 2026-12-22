import SwiftUI
import Capacitor

@main
struct CapacitorApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate
    @StateObject private var zemin = Zemin.ortak

    var body: some Scene {
        WindowGroup {
            CapacitorView()
                .ignoresSafeArea(.container) // klavye açılınca sayfa kısalır, yazılan yer altında kalmaz
                .background(zemin.renk.ignoresSafeArea())
                .onOpenURL { url in
                    SceneDelegateProxy.shared.handle(openURL: url)
                }
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    SceneDelegateProxy.shared.handle(userActivity: activity)
                }
        }
    }
}
