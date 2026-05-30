use rayon::prelude::*;
use serde::Serialize;
use std::fs;
use std::path::PathBuf;
use walkdir::WalkDir;

#[derive(Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct ScanResult {
    path: String,
    files: u64,
    text_files: u64,
    binary_files: u64,
    bytes: u64,
    chars: u64,
}

const BINARY_PROBE_BYTES: usize = 8192;

fn is_binary(buf: &[u8]) -> bool {
    let probe = &buf[..buf.len().min(BINARY_PROBE_BYTES)];
    probe.contains(&0u8)
}

#[tauri::command]
fn scan_dir(path: String) -> Result<ScanResult, String> {
    let root = PathBuf::from(&path);
    if !root.exists() {
        return Err(format!("Путь не существует: {path}"));
    }

    let entries: Vec<PathBuf> = WalkDir::new(&root)
        .follow_links(false)
        .into_iter()
        .filter_map(|e| e.ok())
        .filter(|e| e.file_type().is_file())
        .map(|e| e.into_path())
        .collect();

    #[derive(Default, Clone, Copy)]
    struct Acc {
        files: u64,
        text_files: u64,
        binary_files: u64,
        bytes: u64,
        chars: u64,
    }

    let acc = entries
        .par_iter()
        .map(|p| {
            let mut a = Acc::default();
            a.files = 1;
            let meta = match fs::metadata(p) {
                Ok(m) => m,
                Err(_) => return a,
            };
            a.bytes = meta.len();

            // For very large files (>200MB) skip content reading to keep UI snappy.
            if meta.len() > 200 * 1024 * 1024 {
                a.binary_files = 1;
                return a;
            }

            let buf = match fs::read(p) {
                Ok(b) => b,
                Err(_) => return a,
            };

            if is_binary(&buf) {
                a.binary_files = 1;
                return a;
            }

            match std::str::from_utf8(&buf) {
                Ok(s) => {
                    a.text_files = 1;
                    a.chars = s.chars().count() as u64;
                }
                Err(_) => {
                    a.binary_files = 1;
                }
            }
            a
        })
        .reduce(Acc::default, |a, b| Acc {
            files: a.files + b.files,
            text_files: a.text_files + b.text_files,
            binary_files: a.binary_files + b.binary_files,
            bytes: a.bytes + b.bytes,
            chars: a.chars + b.chars,
        });

    Ok(ScanResult {
        path,
        files: acc.files,
        text_files: acc.text_files,
        binary_files: acc.binary_files,
        bytes: acc.bytes,
        chars: acc.chars,
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default().plugin(tauri_plugin_dialog::init());

    // Updater + process (relaunch) are desktop-only plugins.
    #[cfg(desktop)]
    let builder = builder
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init());

    builder
        .invoke_handler(tauri::generate_handler![scan_dir])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
