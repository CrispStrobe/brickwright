use std::{fs, io, path::Path};

// Tauri's default compression emits a nonempty Brotli stream even for an empty
// input. An interrupted write can leave a zero-byte file that codegen reuses
// because its content-addressed path exists.
pub fn repair_empty_assets(dir: &Path) -> io::Result<()> {
    let entries = match fs::read_dir(dir) {
        Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(()),
        result => result?,
    };
    for entry in entries {
        let entry = entry?;
        let name = entry.file_name();
        let Some(name) = name.to_str() else { continue };
        let hash = name.split('.').next().unwrap_or_default();
        if hash.len() != 64 || !hash.bytes().all(|byte| byte.is_ascii_hexdigit()) {
            continue;
        }
        let metadata = entry.metadata()?;
        if metadata.is_file() && metadata.len() == 0 {
            fs::remove_file(entry.path())?;
            println!("cargo:warning=Removed incomplete Tauri asset {name}");
        }
    }
    Ok(())
}
