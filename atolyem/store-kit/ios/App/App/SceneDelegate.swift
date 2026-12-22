import UIKit

// SwiftUI owns the window, and a scene delegate that implements scene(_:openURLContexts:) would take URL
// delivery away from App.swift's .onOpenURL. Only per-scene UIKit APIs that SwiftUI does not surface go here.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    #if compiler(>=6.2)
    /// iPad'de pencerenin üç noktası geri düğmesinin üstüne çizilmesin, güvenli alanın içinde dursun.
    @available(iOS 26.0, *)
    func preferredWindowingControlStyle(for windowScene: UIWindowScene) -> UIWindowScene.WindowingControlStyle { .minimal }
    #endif
}
