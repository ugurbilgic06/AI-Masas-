import UIKit

// SwiftUI owns the window: keep scene(_:openURLContexts:) out of here, it would take URL delivery
// away from App.swift's .onOpenURL. Only per-scene UIKit APIs that SwiftUI does not surface go here.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    #if compiler(>=6.2)
    /// On iPad the window controls (three dots, top left) stay inside the safe area instead of being drawn over the page.
    @available(iOS 26.0, *)
    func preferredWindowingControlStyle(for windowScene: UIWindowScene) -> UIWindowScene.WindowingControlStyle { .minimal }
    #endif
}
