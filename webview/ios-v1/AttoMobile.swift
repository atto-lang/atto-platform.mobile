import UIKit
import WebKit

final class LocalAssets: NSObject, WKURLSchemeHandler {
    static let scheme = "atto-bundle"
    static let origin = "atto-bundle://app/"
    private let allowed: [String: String] = [
        "index.html": "text/html", "ui.mjs": "text/javascript",
        "runtime.mjs": "text/javascript", "controller.mjs": "text/javascript",
        "worker.mjs": "text/javascript", "guest.mjs": "text/javascript",
        "guest.wasm": "application/wasm"
    ]
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, task.request.httpMethod == "GET",
              url.scheme == Self.scheme, url.host == "app",
              url.port == nil, url.user == nil, url.password == nil,
              url.query == nil, url.fragment == nil,
              let parts = URLComponents(url: url, resolvingAgainstBaseURL: false),
              parts.percentEncodedPath == url.path,
              let mime = allowed[String(url.path.dropFirst())],
              let root = Bundle.main.resourceURL else {
            task.didFailWithError(URLError(.unsupportedURL)); return
        }
        let path = root.appendingPathComponent("atto", isDirectory: true)
                       .appendingPathComponent(String(url.path.dropFirst()))
        do {
            let data = try Data(contentsOf: path)
            guard data.count > 0 && data.count <= 1048576 else {
                task.didFailWithError(URLError(.dataLengthExceedsMaximum)); return
            }
            let csp = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'"
            guard let response = HTTPURLResponse(url: url, statusCode: 200,
                 httpVersion: "HTTP/1.1", headerFields: [
                     "Content-Type": mime, "Content-Security-Policy": csp,
                     "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store"
                 ]) else { task.didFailWithError(URLError(.badServerResponse)); return }
            task.didReceive(response); task.didReceive(data); task.didFinish()
        } catch { task.didFailWithError(error) }
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class RootController: UIViewController, WKNavigationDelegate {
    private var web: WKWebView!
    private let assets = LocalAssets()
    override func loadView() {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .nonPersistent()
        configuration.setURLSchemeHandler(assets, forURLScheme: LocalAssets.scheme)
        web = WKWebView(frame: .zero, configuration: configuration)
        web.navigationDelegate = self
        view = web
        web.load(URLRequest(url: URL(string: LocalAssets.origin + "index.html")!))
        NotificationCenter.default.addObserver(self, selector: #selector(appDidBackground),
             name: UIApplication.didEnterBackgroundNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(appWillForeground),
             name: UIApplication.willEnterForegroundNotification, object: nil)
    }
    @objc private func appDidBackground() {
        web?.evaluateJavaScript("dispatchEvent(new Event('pagehide'))", completionHandler: nil)
    }
    @objc private func appWillForeground() {
        web?.evaluateJavaScript("dispatchEvent(new Event('pageshow'))", completionHandler: nil)
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let allowed = action.targetFrame?.isMainFrame == true &&
            action.request.url?.absoluteString == LocalAssets.origin + "index.html"
        decisionHandler(allowed ? .allow : .cancel)
    }
    deinit { NotificationCenter.default.removeObserver(self) }
}
@main final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication,
        didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = RootController()
        window.makeKeyAndVisible()
        self.window = window
        return true
    }
}
