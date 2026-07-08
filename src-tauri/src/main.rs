// src-tauri/src/main.rs
// Compass v2.0.8 - SQLite + Shell Integration

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri_plugin_sql::{Builder, Migration, MigrationKind};

fn main() {
    tauri::Builder::default()
        .plugin(
            Builder::default()
                .add_migrations(
                    "sqlite:compass.db",
                    vec![
                        Migration {
                            version: 1,
                            description: "Initial schema with all tables",
                            sql: include_str!("../migrations/001_initial_schema.sql"),
                            kind: MigrationKind::Up,
                        },
                    ],
                )
                .build(),
        )
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())  // ✅ ADD THIS LINE
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
