// SPDX-License-Identifier: BSD-3-Clause
// Probe helper for validation/ide-e2e-20261204: list the on-screen windows of
// one process, and post keyboard/mouse events to that process only
// (CGEventPostToPid), so the user's own focus and other windows are untouched.
//   wininput windows PID              -> "id x y w h name" per window
//   wininput key PID KEYCODE [FLAGS]  -> key down/up (macOS virtual key code)
//   wininput text PID STRING          -> unicode key events for each character
//   wininput click PID X Y [WINDOW]   -> left click at global point (points)
import CoreGraphics
import Foundation

let args = CommandLine.arguments
func fail(_ s: String) -> Never { FileHandle.standardError.write((s + "\n").data(using: .utf8)!); exit(2) }
guard args.count >= 3, let pid = pid_t(args[2]) else { fail("usage: wininput windows|key|text|click PID ...") }
let source = CGEventSource(stateID: .hidSystemState)
switch args[1] {
case "windows":
    let list = CGWindowListCopyWindowInfo([.optionAll], kCGNullWindowID) as? [[String: Any]] ?? []
    for w in list where (w[kCGWindowOwnerPID as String] as? Int32) == pid {
        let b = w[kCGWindowBounds as String] as? [String: Double] ?? [:]
        let layer = w[kCGWindowLayer as String] as? Int ?? -1
        let onscreen = w[kCGWindowIsOnscreen as String] as? Bool ?? false
        print(w[kCGWindowNumber as String] ?? 0, Int(b["X"] ?? 0), Int(b["Y"] ?? 0), Int(b["Width"] ?? 0), Int(b["Height"] ?? 0),
              layer, onscreen ? 1 : 0, w[kCGWindowName as String] ?? "")
    }
case "key":
    guard args.count >= 4, let code = CGKeyCode(args[3]) else { fail("key PID KEYCODE [FLAGS]") }
    let flags = args.count >= 5 ? CGEventFlags(rawValue: UInt64(args[4]) ?? 0) : []
    for down in [true, false] {
        let e = CGEvent(keyboardEventSource: source, virtualKey: code, keyDown: down)!
        e.flags = flags
        e.postToPid(pid)
        usleep(30000)
    }
case "text":
    guard args.count >= 4 else { fail("text PID STRING") }
    for ch in args[3].utf16 {
        for down in [true, false] {
            let e = CGEvent(keyboardEventSource: source, virtualKey: 0, keyDown: down)!
            var c = ch
            e.keyboardSetUnicodeString(stringLength: 1, unicodeString: &c)
            e.postToPid(pid)
            usleep(30000)
        }
    }
case "click":
    guard args.count >= 5, let x = Double(args[3]), let y = Double(args[4]) else { fail("click PID X Y [WINDOW]") }
    let p = CGPoint(x: x, y: y)
    let window = args.count >= 6 ? Int64(args[5]) ?? 0 : 0
    for type in [CGEventType.mouseMoved, .leftMouseDown, .leftMouseUp] {
        let e = CGEvent(mouseEventSource: source, mouseType: type, mouseCursorPosition: p, mouseButton: .left)!
        if window != 0 {
            e.setIntegerValueField(.mouseEventWindowUnderMousePointer, value: window)
            e.setIntegerValueField(.mouseEventWindowUnderMousePointerThatCanHandleThisEvent, value: window)
        }
        if type != .mouseMoved { e.setIntegerValueField(.mouseEventClickState, value: 1) }
        e.postToPid(pid)
        usleep(type == .leftMouseDown ? 300000 : 60000)  // held long enough for MOUSE polling
    }
default: fail("unknown command")
}
