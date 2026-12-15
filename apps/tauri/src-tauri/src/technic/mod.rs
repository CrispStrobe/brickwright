#[tauri::command]
pub async fn open_technic_remote(app: tauri::AppHandle) -> Result<(), String> {
    extern "C" {
        fn bw_show_technic_remote() -> bool;
    }

    let (send, receive) = tokio::sync::oneshot::channel();
    app.run_on_main_thread(move || {
        // UIKit presentation must run on the main thread.
        let _ = send.send(unsafe { bw_show_technic_remote() });
    })
    .map_err(|error| error.to_string())?;
    if receive.await.map_err(|error| error.to_string())? {
        Ok(())
    } else {
        Err("Could not open the Mould King remote.".into())
    }
}
