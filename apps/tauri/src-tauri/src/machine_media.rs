// SPDX-License-Identifier: BSD-3-Clause
use futures_util::StreamExt;
use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;
use std::time::Duration;

const CATALOG: &str =
    include_str!("../../../../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json");

#[derive(Deserialize)]
struct Artifact {
    url: String,
    size: usize,
    sha256: String,
}

fn catalog() -> Result<BTreeMap<String, Artifact>, String> {
    serde_json::from_str(CATALOG).map_err(|error| error.to_string())
}

fn machine_images_denied() -> bool {
    match option_env!("BW_REMOTE_MACHINE_IMAGES_POLICY").or(option_env!("BW_REMOTE_CODE_POLICY")) {
        Some("deny") => true,
        Some("allow") => false,
        _ => matches!(
            option_env!("BW_DISTRIBUTION_CHANNEL"),
            Some("apple-app-store") | Some("google-play")
        ),
    }
}

#[tauri::command]
pub async fn download_machine_media(artifact_id: String) -> Result<tauri::ipc::Response, String> {
    if machine_images_denied() {
        return Err("This build uses local machine media only".into());
    }
    let catalog = catalog()?;
    let artifact = catalog
        .get(&artifact_id)
        .ok_or_else(|| format!("Unknown machine media: {artifact_id}"))?;
    let client = reqwest::Client::builder()
        .user_agent("Brickwright")
        .timeout(Duration::from_secs(120))
        .redirect(reqwest::redirect::Policy::custom(|attempt| {
            // The only cross-host redirect required by the pinned catalog is
            // GitHub's short-lived signed URL for a release attachment.
            if attempt.previous().len() == 1
                && attempt.previous()[0].host_str() == Some("github.com")
                && attempt.url().scheme() == "https"
                && attempt.url().host_str() == Some("release-assets.githubusercontent.com")
            {
                attempt.follow()
            } else {
                attempt.error("Unexpected machine media redirect")
            }
        }))
        .build()
        .map_err(|error| error.to_string())?;
    let response = client
        .get(&artifact.url)
        .send()
        .await
        .and_then(reqwest::Response::error_for_status)
        .map_err(|error| error.to_string())?;
    if !response.status().is_success()
        || response
            .content_length()
            .is_some_and(|size| size != artifact.size as u64)
    {
        return Err(format!("Unexpected response for {artifact_id}"));
    }
    let mut chunks = response.bytes_stream();
    let mut bytes = Vec::with_capacity(artifact.size);
    let mut digest = Sha256::new();
    while let Some(chunk) = chunks.next().await {
        let chunk = chunk.map_err(|error| error.to_string())?;
        if chunk.len() > artifact.size - bytes.len() {
            return Err(format!(
                "Download exceeds the reviewed size for {artifact_id}"
            ));
        }
        digest.update(&chunk);
        bytes.extend_from_slice(&chunk);
    }
    if bytes.len() != artifact.size || format!("{:x}", digest.finalize()) != artifact.sha256 {
        return Err(format!("Checksum differs for {artifact_id}"));
    }
    Ok(tauri::ipc::Response::new(bytes))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    #[ignore = "requires publisher network access"]
    async fn all_reviewed_machine_media_download_and_match() {
        for artifact_id in catalog().unwrap().into_keys() {
            if let Err(error) = download_machine_media(artifact_id.clone()).await {
                panic!("{artifact_id}: {error}");
            }
            eprintln!("verified {artifact_id}");
        }
    }

    #[tokio::test]
    async fn unknown_machine_media_is_rejected_before_network() {
        let result = download_machine_media("https://example.com/archive.zip".into()).await;
        assert!(matches!(result, Err(message) if message.contains("Unknown machine media")));
    }

    #[test]
    fn machine_media_catalog_pins_every_https_artifact() {
        let catalog = catalog().unwrap();
        assert!(catalog.contains_key("freedos14"));
        for artifact in catalog.values() {
            let url = reqwest::Url::parse(&artifact.url).unwrap();
            assert_eq!(url.scheme(), "https");
            assert!((1..32 * 1024 * 1024).contains(&artifact.size));
            assert_eq!(artifact.sha256.len(), 64);
            assert!(artifact.sha256.bytes().all(|byte| byte.is_ascii_hexdigit()));
        }
    }
}
