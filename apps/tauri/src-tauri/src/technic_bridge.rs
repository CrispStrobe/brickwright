use std::time::Duration;

#[tauri::command]
pub async fn technic_bridge(profile: String, command: Option<String>) -> Result<(), String> {
    const BASE: &str = "http://192.168.4.1";
    let count = match profile.as_str() {
        "mk40" => 4,
        "cada" => 5,
        "servo360" => 2,
        _ => return Err("Unknown Technic bridge profile.".into()),
    };
    let client = reqwest::Client::builder()
        .no_proxy()
        .redirect(reqwest::redirect::Policy::none())
        .timeout(Duration::from_millis(350))
        .build()
        .map_err(|error| error.to_string())?;
    let post = |path| {
        client
            .post(format!("{BASE}/{path}"))
            .header("X-Brickwright-Control", "1")
    };
    if let Some(command) = command {
        if command.len() != count || !command.bytes().all(|value| (b'A'..=b'O').contains(&value)) {
            return Err("Invalid Technic motor command.".into());
        }
        let response = post("drive")
            .header("Content-Type", "text/plain")
            .body(command)
            .send()
            .await
            .map_err(|error| error.to_string())?;
        return if response.status() == reqwest::StatusCode::NO_CONTENT {
            Ok(())
        } else {
            Err(format!(
                "Technic bridge refused the command ({})",
                response.status()
            ))
        };
    }

    let response = client
        .get(format!("{BASE}/profile"))
        .send()
        .await
        .map_err(|error| error.to_string())?;
    if response.status() != reqwest::StatusCode::OK
        || response.content_length() != Some(profile.len() as u64)
        || response.text().await.map_err(|error| error.to_string())? != profile
    {
        return Err("The ESP32 bridge is running a different profile.".into());
    }
    if profile != "mk40" {
        return Ok(());
    }

    let bind = post("bind")
        .send()
        .await
        .map_err(|error| error.to_string())?;
    if bind.status() != reqwest::StatusCode::ACCEPTED {
        return Err("The ESP32 bridge refused the bind request.".into());
    }
    for _ in 0..15 {
        tokio::time::sleep(Duration::from_millis(150)).await;
        let response = client
            .get(format!("{BASE}/ready"))
            .send()
            .await
            .map_err(|error| error.to_string())?;
        if response.status() == reqwest::StatusCode::OK
            && response.content_length() == Some(3)
            && response.text().await.map_err(|error| error.to_string())? == "yes"
        {
            return Ok(());
        }
    }
    Err("The ESP32 bridge did not finish sending the bind signal.".into())
}
