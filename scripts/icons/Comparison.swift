import AppKit
import Foundation
import SwiftUI

struct Pairing: Decodable, Identifiable {
    let category: String
    let concept: String
    let name: String
    let reference: String
    let direction: String
    let note: String
    let added: Bool?
    let revised: Bool?
    let mini: String
    let regular: String

    var id: String { name }

    func liquidify(regularSize: Bool) -> NSImage? {
        NSImage(data: Data((regularSize ? regular : mini).utf8))
    }

    func apple(regularSize: Bool) -> NSImage? {
        let config = NSImage.SymbolConfiguration(
            pointSize: regularSize ? 20 : 12,
            weight: .regular
        ).applying(.preferringMonochrome())
        return NSImage(systemSymbolName: reference, accessibilityDescription: concept)?
            .withSymbolConfiguration(config)
    }
}

struct ComparisonView: View {
    let pairings: [Pairing]
    let operatingSystem = ProcessInfo.processInfo.operatingSystemVersionString
    @State private var query = ""
    @State private var category = "All categories"
    @State private var focusedOnly = true

    var hasAdded: Bool { pairings.contains { $0.added == true } }
    var hasReviewed: Bool { pairings.contains { $0.revised == true } }
    var focusLabel: String {
        if hasAdded && hasReviewed { return "Added and revised only" }
        return hasAdded ? "Added glyphs only" : "Revised glyphs only"
    }

    var categories: [String] {
        pairings.reduce(into: []) { result, row in
            if !result.contains(row.category) { result.append(row.category) }
        }
    }

    var matching: [Pairing] {
        pairings.filter { row in
            (!(hasAdded || hasReviewed) || !focusedOnly || row.added == true || row.revised == true) &&
                (category == "All categories" || category == row.category) &&
                (query.isEmpty || [row.name, row.concept, row.reference]
                    .contains { $0.localizedCaseInsensitiveContains(query) })
        }
    }

    var unavailable: Int {
        pairings.filter { $0.apple(regularSize: true) == nil }.count
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            VStack(alignment: .leading, spacing: 12) {
                Text("Liquidify and SF Symbols")
                    .font(.system(size: 30, weight: .semibold))
                Text(
                    "\(operatingSystem) · \(matching.count) of \(pairings.count) concepts · " +
                    "\(unavailable) Apple references unavailable on this Mac"
                )
                .font(.subheadline)
                .foregroundStyle(.secondary)

                HStack {
                    TextField("Search concept or symbol name", text: $query)
                        .textFieldStyle(.roundedBorder)
                        .accessibilityLabel("Search concept or symbol name")
                    Picker("Category", selection: $category) {
                        Text("All categories").tag("All categories")
                        ForEach(categories, id: \.self) { Text($0).tag($0) }
                    }
                    .fixedSize()
                    if hasAdded || hasReviewed {
                        Toggle(focusLabel, isOn: $focusedOnly)
                            .fixedSize()
                    }
                }
            }
            .padding(24)
            Divider()
            HStack {
                Text("Concept").frame(maxWidth: .infinity, alignment: .leading)
                Text("Liquidify · 12 / 20 pt").frame(width: 200, alignment: .leading)
                Text("SF Symbols · 12 / 20 pt").frame(width: 200, alignment: .leading)
            }
            .font(.subheadline.weight(.medium))
            .padding(.horizontal, 24)
            .padding(.vertical, 10)
            Divider()
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 0, pinnedViews: .sectionHeaders) {
                    ForEach(categories, id: \.self) { heading in
                        let items = matching.filter { $0.category == heading }
                        if !items.isEmpty {
                            Section {
                                ForEach(items) { row in
                                    HStack(alignment: .top) {
                                        VStack(alignment: .leading, spacing: 4) {
                                            Text(row.concept).font(.body.weight(.medium))
                                            if !row.note.isEmpty {
                                                Text(row.note)
                                                    .font(.caption)
                                                    .foregroundStyle(.secondary)
                                            }
                                        }
                                        .frame(maxWidth: .infinity, alignment: .leading)
                                        column(row.name, mini: row.liquidify(regularSize: false), regular: row.liquidify(regularSize: true))
                                        column(row.reference, mini: row.apple(regularSize: false), regular: row.apple(regularSize: true))
                                    }
                                    .padding(.horizontal, 24)
                                    .padding(.vertical, 10)
                                    Divider().padding(.leading, 24)
                                }
                            } header: {
                                Text(heading)
                                    .font(.headline)
                                    .frame(maxWidth: .infinity, alignment: .leading)
                                    .padding(.horizontal, 24)
                                    .padding(.vertical, 10)
                                    .background(.regularMaterial)
                            }
                        }
                    }
                }
                if matching.isEmpty {
                    Text("No concepts match your search.")
                        .foregroundStyle(.secondary)
                        .padding(24)
                }
            }
        }
        .background(Color(nsColor: .windowBackgroundColor))
    }

    private func fittedGlyph(_ image: NSImage, size: CGFloat) -> some View {
        Image(nsImage: image)
            .renderingMode(.template)
            .resizable()
            .scaledToFit()
            .frame(width: size, height: size)
            .frame(width: 24, height: 24)
            .accessibilityHidden(true)
    }

    private func column(_ name: String, mini: NSImage?, regular: NSImage?) -> some View {
        VStack(alignment: .leading, spacing: 5) {
            if let mini, let regular {
                HStack(spacing: 18) {
                    fittedGlyph(mini, size: 12)
                    fittedGlyph(regular, size: 20)
                }
            } else {
                Text("Unavailable").font(.caption).foregroundStyle(.secondary)
            }
            Text(name).font(.system(size: 11, design: .monospaced)).textSelection(.enabled)
        }
        .frame(width: 200, alignment: .leading)
    }
}

let args = Array(CommandLine.arguments.dropFirst())
let input = args.first.map { URL(fileURLWithPath: $0) }
    ?? Bundle.main.url(forResource: "pairings", withExtension: "json")
guard let input else {
    fatalError("Provide pairings.json or install it in the app bundle.")
}
let pairings = try JSONDecoder().decode([Pairing].self, from: Data(contentsOf: input))

if args.contains("--verify") {
    let unavailable = pairings.filter { $0.apple(regularSize: false) == nil || $0.apple(regularSize: true) == nil }
    let unreadable = pairings.filter { $0.liquidify(regularSize: false) == nil || $0.liquidify(regularSize: true) == nil }
    let added = pairings.filter { $0.added == true }.count
    let revised = pairings.filter { $0.revised == true }.count
    print(ProcessInfo.processInfo.operatingSystemVersionString)
    print("\(pairings.count) pairings, \(unavailable.count) unavailable Apple references, \(unreadable.count) unreadable Liquidify drawings.")
    print("\(added) added and \(revised) revised concepts.")
    for row in unavailable { print("Unavailable reference: \(row.reference)") }
    for row in unreadable { print("Unreadable drawing: \(row.name)") }
    let uniqueNames = Set(pairings.map(\.name))
    exit(unavailable.isEmpty && unreadable.isEmpty && !pairings.isEmpty && uniqueNames.count == pairings.count ? 0 : 1)
}

final class ComparisonDelegate: NSObject, NSApplicationDelegate {
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        true
    }
}

let app = NSApplication.shared
let delegate = ComparisonDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
let window = NSWindow(
    contentRect: NSRect(x: 0, y: 0, width: 1000, height: 760),
    styleMask: [.titled, .closable, .miniaturizable, .resizable],
    backing: .buffered,
    defer: false
)
window.title = "Liquidify Icon Comparison"
window.minSize = NSSize(width: 740, height: 420)
window.contentView = NSHostingView(rootView: ComparisonView(pairings: pairings))
window.center()
window.makeKeyAndOrderFront(nil)
app.activate()
app.run()
