use std::time::Duration;

extern "C" {
    fn bw_show_technic_remote() -> bool;
    fn bw_technic_program(action: i32, outputs: *const i8) -> i32;
}

async fn on_main<T: Send + 'static>(
    app: &tauri::AppHandle,
    action: impl FnOnce() -> T + Send + 'static,
) -> Result<T, String> {
    let (send, receive) = tokio::sync::oneshot::channel();
    app.run_on_main_thread(move || {
        let _ = send.send(action());
    })
    .map_err(|error| error.to_string())?;
    receive.await.map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn open_technic_remote(app: tauri::AppHandle) -> Result<(), String> {
    if on_main(&app, || unsafe { bw_show_technic_remote() }).await? {
        Ok(())
    } else {
        Err("Could not open the Mould King remote.".into())
    }
}

fn program_result(status: i32) -> Result<bool, String> {
    match status {
        0 => Ok(false),
        1 => Ok(true),
        -1 => Err("Keep Brickwright in the foreground for Mould King control.".into()),
        -2 => Err("Close the Mould King Settings remote before running Blocks.".into()),
        -3 => Err("Turn on Bluetooth and allow Brickwright to use it.".into()),
        -4 => Err("Bind Mould King 4.0 again to resume control.".into()),
        _ => Err("The iPad Mould King radio returned an unknown status.".into()),
    }
}

const BEGIN_BIND: i32 = 0;
const BIND_STATUS: i32 = 1;
const DRIVE: i32 = 2;
const CANCEL_BIND: i32 = 3;

async fn program_phase(app: &tauri::AppHandle, action: i32) -> Result<bool, String> {
    let status = on_main(app, move || unsafe {
        bw_technic_program(action, std::ptr::null())
    })
    .await?;
    program_result(status)
}

#[tauri::command]
pub async fn technic_ipad(
    app: tauri::AppHandle,
    command: Option<String>,
    operation: Option<String>,
) -> Result<(), String> {
    match (command, operation.as_deref()) {
        (Some(command), None) => {
            let values: [u8; 4] = command
                .into_bytes()
                .try_into()
                .map_err(|_| "Mould King 4.0 uses four motor outputs.")?;
            if !values.iter().all(|value| (b'A'..=b'O').contains(&value)) {
                return Err("Invalid Mould King 4.0 motor command.".into());
            }
            let outputs = values.map(|value| value as i8 - b'H' as i8);
            let status = on_main(&app, move || unsafe {
                bw_technic_program(DRIVE, outputs.as_ptr())
            })
            .await?;
            program_result(status).map(|_| ())
        }
        (None, Some("bind")) => program_phase(&app, BEGIN_BIND).await.map(|_| ()),
        (None, Some("cancel")) => program_phase(&app, CANCEL_BIND).await.map(|_| ()),
        (None, Some("wait")) => {
            // Poll readiness without restarting a bind after an explicit Stop.
            for _ in 0..50 {
                if program_phase(&app, BIND_STATUS).await? {
                    return Ok(());
                }
                tokio::time::sleep(Duration::from_millis(100)).await;
            }
            let _ = program_phase(&app, CANCEL_BIND).await;
            Err("The iPad did not finish sending the Mould King bind signal.".into())
        }
        _ => Err("Invalid iPad Mould King operation.".into()),
    }
}
