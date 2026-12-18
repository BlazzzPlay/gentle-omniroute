#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod hosts;
mod native;
#[cfg(any(windows, test))]
mod windows;

#[tauri::command]
fn detect() -> Vec<hosts::Target> {
    let mut targets = hosts::detect();
    if let Some(home) = dirs::home_dir() {
        native::describe(&home, &mut targets);
    }
    targets
}

#[tauri::command]
fn install(id: String) -> Result<(), String> {
    let targets = detect();
    let target = targets
        .iter()
        .find(|t| t.id == id && t.state == "ready")
        .ok_or("not ready")?;
    if id == "gpui" {
        native::register(std::path::Path::new(&target.path)).map_err(|e| e.to_string())
    } else {
        hosts::install(&id)
    }
}

#[tauri::command]
fn configure(id: String) -> Result<(), String> {
    #[cfg(windows)]
    return hosts::configure(&id);
    #[cfg(not(windows))]
    {
        let _ = id;
        Err("unsupported".into())
    }
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![detect, install, configure])
        .run(tauri::generate_context!())
        .expect("desktop runtime failed");
}
