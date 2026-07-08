use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

#[tauri::command]
pub fn read_storage(app: AppHandle) -> Result<String, String> {
    let data_path = get_data_path(&app)?;
    
    match fs::read_to_string(&data_path) {
        Ok(content) => Ok(content),
        Err(_) => Ok(String::from("{}")), // Return empty object if file doesn't exist
    }
}

#[tauri::command]
pub fn write_storage(app: AppHandle, data: String) -> Result<(), String> {
    let data_path = get_data_path(&app)?;
    
    // Ensure directory exists
    if let Some(parent) = data_path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    
    // Write data
    fs::write(&data_path, data).map_err(|e| e.to_string())?;
    
    // Set file permissions (Unix only)
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let mut perms = fs::metadata(&data_path)
            .map_err(|e| e.to_string())?
            .permissions();
        perms.set_mode(0o600); // Owner read/write only
        fs::set_permissions(&data_path, perms).map_err(|e| e.to_string())?;
    }
    
    Ok(())
}

fn get_data_path(app: &AppHandle) -> Result<PathBuf, String> {
    let app_dir = app.path()
        .app_data_dir()
        .map_err(|e| e.to_string())?;
    
    let mut path = app_dir;
    path.push("compass-data.json");
    Ok(path)
}
