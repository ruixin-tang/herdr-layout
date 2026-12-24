import AppKit

// The part of the Dutch lesson that Herdr cannot do itself, because a mod only reaches its own window.
//   cover news <url> [words]       opens the url in a new Chrome window, laid over the middle of the
//                                  Herdr window (the dialog keeps a strip at the bottom for its
//                                  countdown), and remembers that window in data/dutch/window
//                                  First it pauses whatever is playing (a YouTube video, music):
//                                  with every screen covered I cannot reach it to pause it myself
//   cover close x                  closes that Chrome window again
//   cover front x                  brings that Chrome window to the front again (a click in the
//                                  dialog puts Herdr over it, while it keeps playing)
//   cover pause x                  only the pausing
//   cover dark <seconds> [words]   covers every screen the Herdr window is not on, for that long at
//                                  most. With a words.json (words.sh) the cover shows the word list
//                                  of the episode, to look at while it plays. With one screen there is
//                                  nothing to cover: the list is then a panel on the right of the Herdr
//                                  window, and "news" (given the same words) keeps the page left of it
//   cover shot <words> <png>       draws that cover into a picture instead (to look at it: nothing
//                                  may take a picture of the other screen)
// main.js builds it into data/dutch/cover when this file is newer, and stops it with pkill.

// The Herdr window, in the screen coordinates AppleScript uses (origin top left of the main screen).
func herdr() -> CGRect? {
  let all = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
  let own = all.filter { ($0[kCGWindowOwnerName as String] as? String) == "Herdr" && ($0[kCGWindowLayer as String] as? Int) == 0 }
  let boxes = own.compactMap { ($0[kCGWindowBounds as String] as? NSDictionary).flatMap { CGRect(dictionaryRepresentation: $0) } }
  return boxes.max { $0.width * $0.height < $1.width * $1.height }
}

func osascript(_ script: String) -> (Int32, String) {
  let run = Process(), out = Pipe()
  run.executableURL = URL(fileURLWithPath: "/usr/bin/osascript")
  run.arguments = ["-e", script]
  run.standardOutput = out
  try? run.run()
  run.waitUntilExit()
  return (run.terminationStatus, String(data: out.fileHandleForReading.readDataToEndOfFile(), encoding: .utf8)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? "")
}

// Pause (never play) for the app macOS has as "now playing": the same as the pause key, but it
// cannot start anything. There is no public call for this, so it asks the system's MediaRemote.
func hush() {
  typealias Send = @convention(c) (UInt32, CFDictionary?) -> Bool
  guard let lib = dlopen("/System/Library/PrivateFrameworks/MediaRemote.framework/MediaRemote", RTLD_NOW),
    let sym = dlsym(lib, "MRMediaRemoteSendCommand") else { return }
  _ = unsafeBitCast(sym, to: Send.self)(1, nil)
  // The command is sent off to another process: give it a moment before the new video starts.
  Thread.sleep(forTimeInterval: 0.6)
}

struct Word: Decodable { let at: String?, nl: String, en: String?, zh: String? }
struct Words: Decodable { let date: String?, words: [Word] }

// What a covered screen shows: the line that says why, and the word list when there is one.
func face(_ size: NSSize, _ words: Words?, narrow: Bool = false) -> NSView {
  let view = NSView(frame: NSRect(origin: .zero, size: size))
  view.wantsLayer = true
  view.layer?.backgroundColor = NSColor(red: 0.11, green: 0.08, blue: 0.07, alpha: 1).cgColor
  let label = { (text: String, size: CGFloat, weight: NSFont.Weight, color: NSColor) -> NSTextField in
    let field = NSTextField(labelWithString: text)
    field.font = .systemFont(ofSize: size, weight: weight)
    field.textColor = color
    field.sizeToFit()
    return field
  }
  let dim = NSColor(white: 1, alpha: 0.45)
  guard let words, !words.words.isEmpty else {
    let text = label("Tijd voor Nederlands. Het Journaal staat op je andere scherm.", 22, .medium, dim)
    text.setFrameOrigin(NSPoint(x: (size.width - text.frame.width) / 2, y: (size.height - text.frame.height) / 2))
    view.addSubview(text)
    return view
  }
  // As large as the screen allows: every word gets a row, the list sits in the middle.
  // Narrow (the panel beside the page on one screen): the word and under it the meanings, so both fit.
  if narrow {
    let rows = CGFloat(words.words.count), row = min(56, (size.height - 70) / rows), big = min(20, row * 0.46), pad: CGFloat = 20
    let title = label("De woorden van dit Journaal", 14, .medium, dim)
    title.setFrameOrigin(NSPoint(x: pad, y: size.height - 38))
    view.addSubview(title)
    for (i, word) in words.words.enumerated() {
      let y = size.height - 52 - CGFloat(i + 1) * row
      let nl = label(word.nl, big, .semibold, NSColor(red: 0.47, green: 0.86, blue: 0.93, alpha: 1))
      let at = label(word.at ?? "", big * 0.6, .regular, dim)
      let what = label([word.zh, word.en].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " · "), big * 0.68, .regular, NSColor(white: 1, alpha: 0.75))
      for field in [nl, what] { field.lineBreakMode = .byTruncatingTail }
      at.setFrameOrigin(NSPoint(x: size.width - pad - at.frame.width, y: y + row * 0.5))
      nl.frame = NSRect(x: pad, y: y + row * 0.46, width: min(nl.frame.width, size.width - pad * 2 - at.frame.width - 8), height: nl.frame.height)
      what.frame = NSRect(x: pad, y: y + row * 0.08, width: min(what.frame.width, size.width - pad * 2), height: what.frame.height)
      for field in [nl, at, what] { view.addSubview(field) }
    }
    return view
  }
  let rows = CGFloat(words.words.count), row = min(64, (size.height - 200) / rows), big = min(30, row * 0.5)
  let cols: [CGFloat] = [big * 2.6, big * 13, big * 9], wide = min(size.width - 80, cols.reduce(0, +) + big * 16)
  let left = (size.width - wide) / 2, top = size.height - (size.height - rows * row - 70) / 2
  let title = label("De woorden van dit Journaal", big * 0.8, .medium, dim)
  title.setFrameOrigin(NSPoint(x: left, y: top - 30))
  view.addSubview(title)
  for (i, word) in words.words.enumerated() {
    let y = top - 70 - CGFloat(i + 1) * row + (row - big * 1.3) / 2
    let cells: [(String, CGFloat, NSFont.Weight, NSColor)] = [
      (word.at ?? "", big * 0.55, .regular, dim),
      (word.nl, big, .semibold, NSColor(red: 0.47, green: 0.86, blue: 0.93, alpha: 1)),
      (word.zh ?? "", big * 0.8, .regular, NSColor(white: 1, alpha: 0.9)),
      (word.en ?? "", big * 0.7, .regular, NSColor(white: 1, alpha: 0.6)),
    ]
    var x = left
    for (n, cell) in cells.enumerated() {
      let field = label(cell.0, cell.1, cell.2, cell.3)
      let room = n < cols.count ? cols[n] - 12 : left + wide - x
      field.lineBreakMode = .byTruncatingTail
      field.frame = NSRect(x: x, y: y + (big - cell.1) * 0.35, width: min(field.frame.width, room), height: field.frame.height)
      view.addSubview(field)
      x += n < cols.count ? cols[n] : 0
    }
  }
  return view
}

func read(_ path: String) -> Words? {
  FileManager.default.contents(atPath: path).flatMap { try? JSONDecoder().decode(Words.self, from: $0) }
}

let args = CommandLine.arguments
guard args.count >= 3 else { exit(1) }
// Beside the binary: the Chrome window "news" made, for "close".
let memo = URL(fileURLWithPath: args[0]).deletingLastPathComponent().appendingPathComponent("window").path

if args[1] == "shot", args.count >= 4 {
  let view = args.count > 4 ? face(NSSize(width: 551, height: 789), read(args[2]), narrow: true) : face(NSSize(width: 1512, height: 982), read(args[2]))
  guard let rep = view.bitmapImageRepForCachingDisplay(in: view.bounds) else { exit(1) }
  view.cacheDisplay(in: view.bounds, to: rep)
  try? rep.representation(using: .png, properties: [:])?.write(to: URL(fileURLWithPath: args[3]))
  exit(0)
}

if args[1] == "close" {
  guard let id = try? String(contentsOfFile: memo, encoding: .utf8), Int(id) != nil else { exit(0) }
  try? FileManager.default.removeItem(atPath: memo)
  exit(osascript("tell application \"Google Chrome\" to close (every window whose id is \(id))").0)
}

if args[1] == "pause" { hush(); exit(0) }

if args[1] == "front" {
  guard let id = try? String(contentsOfFile: memo, encoding: .utf8), Int(id) != nil else { exit(0) }
  exit(osascript("tell application \"Google Chrome\"\nset index of (first window whose id is \(id)) to 1\nactivate\nend tell").0)
}

guard let window = herdr() else { exit(1) }
// With one screen: where the page ends and the word list begins.
let split = window.minX + 20 + (window.width - 40) * 0.6

if args[1] == "news" {
  let top = window.minY + 40, bottom = window.maxY - 120
  // One screen and a word list: the page takes the left of the Herdr window and leaves the right
  // for the list ("dark" draws it there). Otherwise the middle, the list is on the other screen.
  let beside = NSScreen.screens.count == 1 && args.count > 3 && !(read(args[3])?.words.isEmpty ?? true)
  let w = beside ? split - window.minX - 20 : min(window.width - 80, max(900, window.width * 0.7))
  let left = beside ? window.minX + 20 : window.midX - w / 2
  hush()
  // Herdr first: on the laptop alone my own Chrome window fills the same screen, and when I was in
  // it the page opened over Chrome with Herdr (the dialog, its countdown) hidden behind both.
  _ = osascript("tell application \"Herdr\" to activate")
  Thread.sleep(forTimeInterval: 0.3)
  let (status, id) = osascript("""
  tell application "Google Chrome"
    set w to make new window
    set URL of active tab of w to "\(args[2])"
    set bounds of w to {\(Int(left)), \(Int(top)), \(Int(left + w)), \(Int(bottom))}
    activate
    return id of w
  end tell
  """)
  if status == 0 { try? id.write(toFile: memo, atomically: true, encoding: .utf8) }
  // Herdr was asked to the front just before, and that sometimes lands after Chrome's: then the page
  // sits behind Herdr. Look which of the two is in front, and ask Chrome again while it is not.
  let chromeInFront = { () -> Bool in
    let all = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
    let first = all.first { ($0[kCGWindowLayer as String] as? Int) == 0 && ["Herdr", "Google Chrome"].contains($0[kCGWindowOwnerName as String] as? String ?? "") }
    return (first?[kCGWindowOwnerName as String] as? String) == "Google Chrome"
  }
  for _ in 0..<5 where status == 0 {
    Thread.sleep(forTimeInterval: 0.5)
    if chromeInFront() { break }
    _ = osascript("tell application \"Google Chrome\"\nset index of (first window whose id is \(id)) to 1\nactivate\nend tell")
    let open = Process(); open.executableURL = URL(fileURLWithPath: "/usr/bin/open"); open.arguments = ["-a", "Google Chrome"]
    try? open.run(); open.waitUntilExit()
  }
  exit(status)
}

guard args[1] == "dark", let seconds = Double(args[2]), seconds > 0 else { exit(1) }
// AppKit counts from the bottom of the main screen.
let tall = NSScreen.screens.first?.frame.height ?? 0
let middle = NSPoint(x: window.midX, y: tall - window.midY)
let others = NSScreen.screens.filter { !$0.frame.contains(middle) }
let words = args.count > 3 ? read(args[3]) : nil
// One screen: nothing to cover, but the word list still has to be somewhere. A panel on the right
// of the Herdr window, beside the page, that floats over every window so nothing hides it.
let alone = others.isEmpty
if alone && (words?.words.isEmpty ?? true) { exit(0) }

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
var covers: [NSWindow] = []
if alone {
  let box = NSRect(x: split + 8, y: tall - (window.maxY - 120), width: window.maxX - 20 - split - 8, height: window.height - 160)
  let panel = NSPanel(contentRect: box, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
  panel.level = .floating
  panel.collectionBehavior = [.canJoinAllSpaces, .stationary, .fullScreenAuxiliary]
  panel.isReleasedWhenClosed = false
  panel.contentView = face(box.size, words, narrow: true)
  panel.setFrame(box, display: true)
  panel.orderFrontRegardless()
  covers.append(panel)
}
for screen in others {
  let cover = NSWindow(contentRect: screen.frame, styleMask: .borderless, backing: .buffered, defer: false)
  cover.level = .screenSaver
  cover.collectionBehavior = [.canJoinAllSpaces, .stationary, .fullScreenAuxiliary]
  cover.backgroundColor = NSColor(red: 0.11, green: 0.08, blue: 0.07, alpha: 1)
  cover.isReleasedWhenClosed = false
  cover.contentView = face(screen.frame.size, words)
  cover.setFrame(screen.frame, display: true)
  cover.orderFrontRegardless()
  covers.append(cover)
}
// Never longer than asked, whatever happens to Herdr in the meantime.
Timer.scheduledTimer(withTimeInterval: seconds, repeats: false) { _ in exit(0) }
app.run()
