// Radroute für den Mac: eigenes Fenster für die Web-App.
// Mit Internet wird immer die aktuelle Fassung geladen, sonst die mitgelieferte.
import AppKit
import CoreLocation
import WebKit

let startURL = URL(string: "https://moschlag.github.io/fahrrad-routenplaner/")!

// Safari-Ansichten in Programmen kennen den Mac-Standort nicht. Dieses Stück reicht ihn durch.
let geoScript = """
(() => {
  const w = new Map(); let n = 0, last = null;
  const send = m => window.webkit.messageHandlers.radroute.postMessage(m);
  const pos = p => ({coords:{latitude:p.lat,longitude:p.lng,accuracy:p.acc,altitude:null,altitudeAccuracy:null,heading:null,speed:null},timestamp:Date.now()});
  const add = (ok, err, once) => { const id = ++n; w.set(id, {ok, err, once}); send({art:'standort', an:true}); if (last && !once) setTimeout(() => w.has(id) && ok(pos(last)), 0); return id; };
  const clear = id => { w.delete(id); if (!w.size) send({art:'standort', an:false}); };
  window.__standort = p => { last = p; for (const [id, x] of [...w]) { if (x.once) clear(id); x.ok(pos(p)); } };
  window.__standortFehler = c => { for (const [id, x] of [...w]) { if (x.once || c === 1) clear(id); x.err && x.err({code:c, message:''}); } };
  Object.defineProperty(navigator, 'geolocation', {value: {
    getCurrentPosition: (ok, err) => { add(ok, err, true); },
    watchPosition: (ok, err) => add(ok, err, false),
    clearWatch: clear
  }});
})();
"""

final class App: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, CLLocationManagerDelegate {
    var window: NSWindow!
    var web: WKWebView!
    var printViews: [WKWebView] = []
    let location = CLLocationManager()
    var wantsLocation = false
    var usedFallback = false
    let testMode = ProcessInfo.processInfo.environment["RADROUTE_TEST"] != nil
    let testOffline = ProcessInfo.processInfo.environment["RADROUTE_TEST"] == "offline"

    func applicationDidFinishLaunching(_ n: Notification) {
        buildMenu()
        let cfg = WKWebViewConfiguration()
        cfg.userContentController.add(self, name: "radroute")
        cfg.userContentController.addUserScript(WKUserScript(source: geoScript, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1280, height: 860), configuration: cfg)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsMagnification = false
        window = NSWindow(contentRect: web.frame, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Radroute"
        window.minSize = NSSize(width: 480, height: 560)
        window.contentView = web
        window.isReleasedWhenClosed = false
        window.center()
        window.setFrameAutosaveName("Radroute")
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        location.delegate = self
        location.desiredAccuracy = kCLLocationAccuracyBest
        if testOffline { loadBundled() } else { loadOnline() }
        if testMode { SelfTest(self).start() }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }

    @objc func loadOnline() {
        usedFallback = false
        web.load(URLRequest(url: startURL, cachePolicy: .reloadRevalidatingCacheData, timeoutInterval: 12))
    }

    func loadBundled() {
        guard !usedFallback, let f = Bundle.main.url(forResource: "radroute", withExtension: "html"),
              let html = try? String(contentsOf: f, encoding: .utf8) else { return }
        usedFallback = true
        // gleiche Adresse, damit gemerkte Routen erhalten bleiben
        web.loadHTMLString(html, baseURL: startURL)
    }

    // MARK: Navigation

    func webView(_ v: WKWebView, didFailProvisionalNavigation nav: WKNavigation!, withError e: Error) {
        if v === web, (e as NSError).code != NSURLErrorCancelled { loadBundled() }
    }

    func webView(_ v: WKWebView, decidePolicyFor r: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        if v === web, r.isForMainFrame, let h = r.response as? HTTPURLResponse, h.statusCode >= 400 {
            decisionHandler(.cancel)
            loadBundled()
        } else { decisionHandler(.allow) }
    }

    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if a.navigationType == .linkActivated, let u = a.request.url, u.host != startURL.host {
            openOutside(u)
            decisionHandler(.cancel)
        } else { decisionHandler(.allow) }
    }

    func openOutside(_ u: URL) {
        if u.scheme == "https" || u.scheme == "http" { NSWorkspace.shared.open(u) }
    }

    func webView(_ v: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url { openOutside(u) }
        return nil
    }

    func webViewWebContentProcessDidTerminate(_ v: WKWebView) { if v === web { loadOnline() } }

    func webView(_ v: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let o = NSOpenPanel()
        o.allowsMultipleSelection = p.allowsMultipleSelection
        o.canChooseDirectories = false
        o.beginSheetModal(for: window) { completionHandler($0 == .OK ? o.urls : nil) }
    }

    func webView(_ v: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = NSAlert(); a.messageText = m
        a.beginSheetModal(for: window) { _ in completionHandler() }
    }

    // MARK: Nachrichten aus der App

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard m.frameInfo.isMainFrame, m.frameInfo.securityOrigin.host == startURL.host,
              let b = m.body as? [String: Any], let art = b["art"] as? String else { return }
        switch art {
        case "speichern":
            guard let text = b["text"] as? String else { return }
            save(name: b["name"] as? String ?? "Radroute.gpx", text: text)
        case "drucken":
            guard let text = b["text"] as? String else { return }
            printPage(text)
        case "standort":
            wantsLocation = b["an"] as? Bool ?? false
            updateLocation()
        default: break
        }
    }

    func save(name: String, text: String) {
        if testMode { print("TEST speichern: \(name), \(text.count) Zeichen, GPX \(text.contains("<trkpt"))"); return }
        let p = NSSavePanel()
        p.nameFieldStringValue = name.replacingOccurrences(of: "/", with: "-")
        p.beginSheetModal(for: window) { r in
            guard r == .OK, let u = p.url else { return }
            do { try text.write(to: u, atomically: true, encoding: .utf8) }
            catch { NSAlert(error: error).beginSheetModal(for: self.window) }
        }
    }

    func printPage(_ html: String) {
        let c = WKWebViewConfiguration()
        c.defaultWebpagePreferences.allowsContentJavaScript = false
        let v = WKWebView(frame: NSRect(x: 0, y: 0, width: 760, height: 1000), configuration: c)
        printViews.append(v)
        v.loadHTMLString(html, baseURL: nil)
        waitAndPrint(v, tries: 40)
    }

    func waitAndPrint(_ v: WKWebView, tries: Int) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) {
            if v.isLoading && tries > 0 { self.waitAndPrint(v, tries: tries - 1); return }
            if self.testMode { print("TEST drucken: bereit"); return }
            let i = NSPrintInfo.shared.copy() as! NSPrintInfo
            i.horizontalPagination = .fit
            i.verticalPagination = .automatic
            let op = v.printOperation(with: i)
            op.view?.frame = v.bounds
            op.runModal(for: self.window, delegate: self, didRun: #selector(self.printed), contextInfo: nil)
        }
    }

    @objc func printed(_ op: NSPrintOperation, success: Bool, contextInfo: UnsafeMutableRawPointer?) { printViews.removeAll() }

    // MARK: Standort

    func updateLocation() {
        guard wantsLocation else { location.stopUpdatingLocation(); return }
        switch location.authorizationStatus {
        case .notDetermined: location.requestWhenInUseAuthorization()
        case .denied, .restricted: js("__standortFehler(1)")
        default: location.startUpdatingLocation()
        }
    }

    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) { if wantsLocation { updateLocation() } }

    func locationManager(_ m: CLLocationManager, didUpdateLocations l: [CLLocation]) {
        guard let p = l.last, p.horizontalAccuracy >= 0 else { return }
        js("__standort({lat:\(p.coordinate.latitude),lng:\(p.coordinate.longitude),acc:\(p.horizontalAccuracy)})")
    }

    func locationManager(_ m: CLLocationManager, didFailWithError e: Error) {
        js("__standortFehler(\((e as? CLError)?.code == .denied ? 1 : 2))")
    }

    func js(_ s: String) { web.evaluateJavaScript(s, completionHandler: nil) }

    // MARK: Menü

    @objc func openHelp() { openOutside(URL(string: "https://github.com/MoSchlag/fahrrad-routenplaner")!) }
    @objc func openGPX() { js("document.getElementById('bOpen').click()") }
    @objc func saveGPX() { js("document.getElementById('bGpx').click()") }
    @objc func printTurns() { js("document.getElementById('bPrint').click()") }

    func buildMenu() {
        let bar = NSMenu()
        func menu(_ t: String, _ items: [NSMenuItem]) {
            let m = NSMenu(title: t); items.forEach(m.addItem)
            let i = NSMenuItem(); i.submenu = m; bar.addItem(i)
        }
        func item(_ t: String, _ a: Selector, _ k: String, _ own: Bool = false) -> NSMenuItem {
            let i = NSMenuItem(title: t, action: a, keyEquivalent: k); if own { i.target = self }; return i
        }
        menu("Radroute", [
            item("Über Radroute", #selector(NSApplication.orderFrontStandardAboutPanel(_:)), ""), .separator(),
            item("Radroute ausblenden", #selector(NSApplication.hide(_:)), "h"), .separator(),
            item("Radroute beenden", #selector(NSApplication.terminate(_:)), "q")])
        menu("Ablage", [
            item("GPX öffnen …", #selector(openGPX), "o", true),
            item("GPX speichern …", #selector(saveGPX), "s", true), .separator(),
            item("Wegbeschreibung drucken …", #selector(printTurns), "p", true), .separator(),
            item("Fenster schließen", #selector(NSWindow.performClose(_:)), "w")])
        menu("Bearbeiten", [
            item("Ausschneiden", #selector(NSText.cut(_:)), "x"),
            item("Kopieren", #selector(NSText.copy(_:)), "c"),
            item("Einsetzen", #selector(NSText.paste(_:)), "v"),
            item("Alles auswählen", #selector(NSText.selectAll(_:)), "a")])
        let full = item("Vollbild", #selector(NSWindow.toggleFullScreen(_:)), "f")
        full.keyEquivalentModifierMask = [.command, .control]
        menu("Darstellung", [item("Neu laden", #selector(loadOnline), "r", true), full])
        menu("Hilfe", [item("Radroute im Internet", #selector(openHelp), "", true)])
        NSApp.mainMenu = bar
    }
}

/// Läuft nur beim Bauen (Umgebungsvariable RADROUTE_TEST) und beendet sich danach.
final class SelfTest {
    let app: App
    init(_ a: App) { app = a }
    func start() { setvbuf(stdout, nil, _IONBF, 0); after(9) { self.plan() } }
    func after(_ s: Double, _ f: @escaping () -> Void) { DispatchQueue.main.asyncAfter(deadline: .now() + s, execute: f) }
    func plan() {
        app.web.evaluateJavaScript("""
        localStorage.setItem('rp_wps', JSON.stringify([{lat:51.5662,lng:6.7340,via:false},{lat:51.549,lng:6.783,via:false}]));
        localStorage.setItem('rp_profile','"touren"'); localStorage.setItem('rp_cmp','"mtb"');
        document.title + ' | mitgeliefert: ' + \(app.usedFallback)
        """) { r, e in
            print("TEST geladen:", r ?? "nichts", e.map { "\($0)" } ?? "")
            if self.app.testOffline { self.app.usedFallback = false; self.app.loadBundled() } else { self.app.loadOnline() }
            self.after(22) { self.check() }
        }
    }
    func check() {
        app.web.evaluateJavaScript("""
        document.getElementById('bGpx').click(); document.getElementById('bPrint').click();
        navigator.geolocation.getCurrentPosition(()=>{window.__g='Standort da'},e=>{window.__g='Fehler '+e.code});
        __standort({lat:51.55,lng:6.78,acc:10});
        ['vDist','vTime','vRad'].map(i=>document.getElementById(i).textContent).join(' ') + ' | Vergleich: ' + document.getElementById('cmpOut').innerText.split('\\n')[0]
          + ' | Räder ' + document.querySelectorAll('#prof button').length + ' | Kacheln ' + document.querySelectorAll('.leaflet-tile-loaded').length + ' | ' + window.__g
        """) { r, e in
            print("TEST Route:", r ?? "nichts", e.map { "\($0)" } ?? "")
            self.after(2) {
                self.app.web.takeSnapshot(with: nil) { img, _ in
                    if let t = img?.tiffRepresentation, let b = NSBitmapImageRep(data: t),
                       let j = b.representation(using: .jpeg, properties: [.compressionFactor: 0.5]),
                       let p = ProcessInfo.processInfo.environment["RADROUTE_BILD"] { try? j.write(to: URL(fileURLWithPath: p)) }
                    exit(0)
                }
            }
        }
    }
}

let app = NSApplication.shared
let delegate = App()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
