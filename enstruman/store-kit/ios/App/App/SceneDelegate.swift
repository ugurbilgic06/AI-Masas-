import UIKit

// SwiftUI owns the window: keep scene(_:openURLContexts:) out of here, it would take URL delivery
// away from App.swift's .onOpenURL. Only per-scene UIKit APIs that SwiftUI does not surface go here.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    #if compiler(>=6.2)
    /// iPad'de pencere düğmeleri (üç nokta) sayfanın üstüne çizilmesin, güvenli alanın içinde dursun.
    @available(iOS 26.0, *)
    func preferredWindowingControlStyle(for windowScene: UIWindowScene) -> UIWindowScene.WindowingControlStyle { .minimal }
    #endif
}
