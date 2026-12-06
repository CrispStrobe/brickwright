// Command names must match the @objc methods in
// ios/Sources/ScratchLinkOriginal/ScratchLinkOriginalPlugin.swift — Tauri
// converts IPC snake_case commands to lowerCamelCase on iOS.
const COMMANDS: &[&str] = &["open_session", "send_frame", "close_session"];

fn main() {
    tauri_plugin::Builder::new(COMMANDS).ios_path("ios").build();
}
