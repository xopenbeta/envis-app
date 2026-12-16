mod status_events;
mod tauri_command;
mod tray;
mod window;

// envis-core 提供 manager/types/utils
use envis_core::manager::app_config_manager::initialize_config_manager;
use envis_core::manager::env_serv_data_manager::initialize_env_serv_data_manager;
use envis_core::manager::environment_manager::initialize_environment_manager;
use envis_core::manager::exit_cleanup_manager::cleanup_on_app_close;
use envis_core::manager::service_manager::initialize_service_manager;
use envis_core::manager::shell_manamger::initialize_shell_manager;
use tauri::Manager;
use tauri_command::app_config_commands::{get_app_config, open_app_config_folder, set_app_config};
use tauri_command::env_serv_data_commands::*;
use tauri_command::environment_commands::*;
use tauri_command::file_commands::*;
use tauri_command::service_commands::*;
use tauri_command::services::apache_commands::*;
use tauri_command::services::custom_commands::*;
use tauri_command::services::dnsmasq_commands::*;
use tauri_command::services::host_commands::*;
use tauri_command::services::java_commands::*;
use tauri_command::services::mariadb_commands::*;
use tauri_command::services::mongodb_commands::*;
use tauri_command::services::mysql_commands::*;
use tauri_command::services::nasm_commands::*;
use tauri_command::services::nginx_commands::*;
use tauri_command::services::nodejs_commands::*;
use tauri_command::services::php_commands::*;
use tauri_command::services::go_commands::*;
use tauri_command::services::csharp_commands::*;
use tauri_command::services::postgresql_commands::*;
use tauri_command::services::python_commands::*;
use tauri_command::services::redis_commands::*;
use tauri_command::services::rust_commands::*;
use tauri_command::services::ssl_commands::*;
use tauri_command::system_info_commands::*;
use tauri_plugin_log::{Target, TargetKind};

/// 启动 GUI 应用。
///
/// `ctx` 由主 crate 通过 `tauri::generate_context!()` 生成并传入，
/// 因为 `generate_context!()` 必须在含有 `tauri.conf.json` 的 crate（envis 主包）中调用。
pub fn run(ctx: tauri::Context<tauri::Wry>) {
    // 由于 CLI 模式已在 main.rs 中处理，这里只处理 GUI 模式
    let is_cli_mode = false;

    // GUI 模式：启用单实例插件
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, args, cwd| {
            log::debug!("检测到尝试启动新实例");
            log::debug!("启动参数: {:?}", args);
            log::debug!("工作目录: {}", cwd);

            // 获取主窗口并聚焦
            if let Some(window) = app.get_webview_window("main") {
                // 显示窗口（如果被最小化）
                if let Err(e) = window.show() {
                    log::error!("显示窗口失败: {}", e);
                }

                // 取消最小化
                if let Err(e) = window.unminimize() {
                    log::error!("取消最小化失败: {}", e);
                }

                // 聚焦窗口
                if let Err(e) = window.set_focus() {
                    log::error!("聚焦窗口失败: {}", e);
                } else {
                    log::info!("成功聚焦现有实例的主窗口");
                }
            } else {
                log::warn!("未找到主窗口");
            }
        }))
        .plugin(
            tauri_plugin_log::Builder::new()
                .targets(vec![
                    Target::new(TargetKind::Stdout),
                    Target::new(TargetKind::Webview),
                ])
                .build(),
        )
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_cli::init())
        .setup(move |app| {
            // 初始化各个管理器（需在日志插件初始化后执行，以便记录初始化日志）
            let _ = initialize_config_manager(); // 初始化配置管理器
            let _ = initialize_shell_manager(); // 初始化 Shell 管理器
            let _ = initialize_environment_manager(); // 初始化环境管理器
            let _ = initialize_env_serv_data_manager(); // 初始化环境服务数据管理器
            let _ = initialize_service_manager(); // 初始化服务管理器
                                                  // Host 管理器延迟初始化，在第一次调用时自动创建
                                                  // let _ = initialize_host_manager();

            // Windows: 在后台线程将 .envis 和 PowerShell profile 目录加入 Defender 排除列表
            // 避免 Windows Defender 扫描文件读写导致 IPC 调用阻塞数秒
            #[cfg(target_os = "windows")]
            {
                use envis_core::manager::app_config_manager::AppConfigManager;
                // 读取 envis_folder 路径（克隆字符串，避免借用问题）
                let envis_folder = AppConfigManager::global()
                    .lock()
                    .ok()
                    .map(|m| m.get_app_config().envis_folder)
                    .unwrap_or_default();
                std::thread::spawn(move || {
                    setup_windows_defender_exclusions(&envis_folder);
                });
            }

            log::info!("GUI 模式启动成功");

            // 初始化状态事件推送模块（内含配置文件轮询，检测 CLI 对 active 字段的修改）
            status_events::init(app.handle().clone());

            // 设置系统托盘
            if let Err(e) = tray::setup_tray(app.handle()) {
                log::error!("设置系统托盘失败: {}", e);
            }

            // 设置窗口事件处理器
            if let Err(e) = window::setup_window_events(app.handle()) {
                log::error!("设置窗口事件失败: {}", e);
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // 应用配置相关命令
            get_app_config,
            set_app_config,
            open_app_config_folder,
            // 文件相关命令
            open_file_dialog,
            open_files_dialog,
            open_folder_dialog,
            open_in_file_manager,
            save_file_dialog,
            read_file_content,
            write_file_content,
            // 环境相关命令
            get_all_environments,
            get_environment,
            create_environment,
            save_environment,
            delete_environment,
            is_environment_exists,
            activate_environment,
            activate_environment_and_services,
            deactivate_environment,
            deactivate_environment_and_services,
            switch_environment_and_services,
            export_environment_data,
            import_environment_data,
            // 环境服务数据相关命令
            get_environment_all_service_datas,
            get_service_data,
            create_service_data,
            update_service_data,
            delete_service_data,
            active_service_data,
            deactive_service_data,
            // 服务相关命令
            get_all_installed_services,
            get_service_size,
            get_service_download_size,
            delete_service,
            get_services_process_stats,
            register_db_object_watch,
            unregister_db_object_watch,
            // 系统信息相关命令
            get_system_info,
            open_terminal,
            toggle_dev_tools,
            quit_app,
            open_system_env_settings,
            // Node.js 服务命令
            download_nodejs,
            get_nodejs_versions,
            check_nodejs_installed,
            check_nodejs_version_managers,
            cancel_download_nodejs,
            get_nodejs_download_progress,
            // npm 配置命令
            set_npm_registry,
            set_npm_config_prefix,
            set_pnpm_home,
            get_global_npm_packages,
            install_global_npm_package,
            // Java 服务命令
            check_java_installed,
            check_maven_installed,
            get_java_versions,
            download_java,
            cancel_download_java,
            get_java_download_progress,
            initialize_maven,
            get_maven_download_progress,
            get_java_info,
            set_java_home,
            set_java_opts,
            set_maven_home,
            set_gradle_home,
            set_gradle_user_home,
            check_gradle_installed,
            initialize_gradle,
            get_gradle_download_progress,
            set_maven_local_repository,
            // Rust 服务命令
            check_rust_installed,
            get_rust_versions,
            download_rust,
            cancel_download_rust,
            get_rust_download_progress,
            get_rust_info,
            set_cargo_home,
            // Nginx 服务命令
            check_nginx_installed,
            get_nginx_versions,
            download_nginx,
            cancel_download_nginx,
            get_nginx_download_progress,
            // Nginx 配置命令
            get_nginx_config,
            validate_nginx_config,
            // Nginx 控制命令
            start_nginx_service,
            stop_nginx_service,
            restart_nginx_service,
            get_nginx_service_status,
            // Apache 服务命令
            check_apache_installed,
            get_apache_versions,
            download_apache,
            cancel_download_apache,
            get_apache_download_progress,
            // Apache 配置命令
            get_apache_config,
            validate_apache_config,
            // Apache 控制命令
            start_apache_service,
            stop_apache_service,
            restart_apache_service,
            get_apache_service_status,
            // 自定义服务命令
            update_custom_service_paths,
            update_custom_service_env_vars,
            update_custom_service_aliases,
            update_custom_service_chdir,
            execute_custom_service_alias,
            open_project_in_vscode,
            open_folder_in_finder,
            open_terminal_in_folder,
            // Host 服务命令
            get_hosts,
            add_host,
            update_host,
            delete_host,
            toggle_host,
            clear_hosts,
            open_hosts_file,
            // MongoDB 服务命令
            download_mongodb,
            get_mongodb_versions,
            check_mongodb_installed,
            cancel_mongodb_download,
            get_mongodb_download_progress,
            // MongoDB 控制与配置
            get_mongodb_config,
            start_mongodb_service,
            stop_mongodb_service,
            restart_mongodb_service,
            get_mongodb_service_status,
            open_mongodb_compass,
            open_mongodb_shell,
            initialize_mongodb,
            check_mongodb_initialized,
            list_mongodb_databases,
            list_mongodb_collections,
            create_mongodb_database,
            create_mongodb_user,
            list_mongodb_users,
            update_mongodb_user_roles,
            delete_mongodb_user,
            // Redis 服务命令
            download_redis,
            get_redis_versions,
            check_redis_installed,
            cancel_download_redis,
            get_redis_download_progress,
            // Redis 控制与配置
            get_redis_config,
            start_redis_service,
            stop_redis_service,
            restart_redis_service,
            get_redis_service_status,
            initialize_redis,
            check_redis_initialized,
            open_redis_client,
            // MariaDB 服务命令
            download_mariadb,
            get_mariadb_versions,
            check_mariadb_installed,
            cancel_mariadb_download,
            get_mariadb_download_progress,
            // MariaDB 控制与配置
            get_mariadb_config,
            start_mariadb_service,
            stop_mariadb_service,
            restart_mariadb_service,
            get_mariadb_service_status,
            set_mariadb_data_path,
            set_mariadb_log_path,
            set_mariadb_port,
            initialize_mariadb,
            check_mariadb_initialized,
            list_mariadb_databases,
            create_mariadb_database,
            list_mariadb_tables,
            open_mariadb_client,
            list_mariadb_users,
            create_mariadb_user,
            delete_mariadb_user,
            update_mariadb_user_grants,
            // MySQL 服务命令
            download_mysql,
            get_mysql_versions,
            check_mysql_installed,
            cancel_mysql_download,
            get_mysql_download_progress,
            // MySQL 控制与配置
            get_mysql_config,
            start_mysql_service,
            stop_mysql_service,
            restart_mysql_service,
            get_mysql_service_status,
            set_mysql_data_path,
            set_mysql_log_path,
            set_mysql_port,
            initialize_mysql,
            check_mysql_initialized,
            list_mysql_databases,
            create_mysql_database,
            list_mysql_tables,
            open_mysql_client,
            list_mysql_users,
            create_mysql_user,
            delete_mysql_user,
            update_mysql_user_grants,
            // PostgreSQL 服务命令
            download_postgresql,
            get_postgresql_versions,
            check_postgresql_installed,
            cancel_postgresql_download,
            get_postgresql_download_progress,
            // PostgreSQL 控制与配置
            get_postgresql_config,
            start_postgresql_service,
            stop_postgresql_service,
            restart_postgresql_service,
            get_postgresql_service_status,
            set_postgresql_data_path,
            set_postgresql_log_path,
            set_postgresql_port,
            initialize_postgresql,
            check_postgresql_initialized,
            list_postgresql_databases,
            create_postgresql_database,
            list_postgresql_tables,
            open_postgresql_client,
            list_postgresql_roles,
            create_postgresql_role,
            delete_postgresql_role,
            update_postgresql_role_grants,
            // Python 服务命令
            download_python,
            get_python_versions,
            check_python_installed,
            cancel_download_python,
            get_python_download_progress,
            // pip 配置命令
            set_pip_index_url,
            set_pip_trusted_host,
            set_python3_as_python,
            // venv 命令
            check_python_venv_support,
            check_python_uv_installed,
            get_python_venvs,
            create_python_venv,
            remove_python_venv,
            open_python_venv_terminal,
            // SSL 证书服务命令
            check_ca_initialized,
            initialize_ca,
            get_ca_info,
            issue_certificate,
            list_certificates,
            delete_certificate,
            export_ca_certificate,
            check_ca_installed,
            // Dnsmasq 服务命令
            check_dnsmasq_installed,
            get_dnsmasq_versions,
            download_dnsmasq,
            cancel_download_dnsmasq,
            get_dnsmasq_download_progress,
            // NASM 服务命令
            check_nasm_installed,
            get_nasm_versions,
            download_nasm,
            cancel_download_nasm,
            get_nasm_download_progress,
            check_php_installed,
            get_php_versions,
            download_php,
            cancel_download_php,
            get_php_download_progress,
            check_go_installed,
            get_go_versions,
            download_go,
            cancel_download_go,
            get_go_download_progress,
            check_csharp_installed,
            get_csharp_versions,
            download_csharp,
            cancel_download_csharp,
            get_csharp_download_progress,
            // Dnsmasq 配置命令
            get_dnsmasq_config,
            // Dnsmasq 控制命令
            start_dnsmasq_service,
            stop_dnsmasq_service,
            restart_dnsmasq_service,
            get_dnsmasq_service_status,
        ])
        .on_window_event(|_window, event| {
            match event {
                tauri::WindowEvent::CloseRequested { .. } => {
                    // // 在窗口关闭时清理 Shell 管理器
                    // let _ = cleanup_shell_manager();
                }
                _ => {}
            }
        })
        .build(ctx)
        .expect("error while building tauri application");

    let mut has_cleaned = false;
    app.run(move |_app_handle, event| match event {
        tauri::RunEvent::ExitRequested { .. } => {
            log::info!(
                "收到 RunEvent::ExitRequested，is_cli_mode={}, has_cleaned={}",
                is_cli_mode,
                has_cleaned
            );
            if !is_cli_mode && !has_cleaned {
                has_cleaned = true;
                if let Err(e) = cleanup_on_app_close() {
                    log::error!("应用退出清理失败(ExitRequested): {}", e);
                } else {
                    log::info!("应用退出清理完成(ExitRequested)");
                }
            }
        }
        tauri::RunEvent::Exit => {
            log::info!(
                "收到 RunEvent::Exit，is_cli_mode={}, has_cleaned={}",
                is_cli_mode,
                has_cleaned
            );
            if !is_cli_mode && !has_cleaned {
                has_cleaned = true;
                if let Err(e) = cleanup_on_app_close() {
                    log::error!("应用退出清理失败(Exit): {}", e);
                } else {
                    log::info!("应用退出清理完成(Exit)");
                }
            }
        }
        _ => {}
    });
}

/// Windows 专用：将 .envis 目录及 PowerShell profile 目录加入 Defender 排除列表。
/// 在后台线程调用，不影响启动速度。
/// Add-MpPreference 是幂等的，重复添加同一路径无副作用。
#[cfg(target_os = "windows")]
fn setup_windows_defender_exclusions(envis_folder: &str) {
    use std::process::Command;

    let mut paths: Vec<String> = vec![];

    // .envis 目录
    if !envis_folder.is_empty() {
        paths.push(envis_folder.to_string());
    }

    // PowerShell 5（Windows PowerShell）profile 目录
    if let Some(docs) = dirs::document_dir() {
        paths.push(docs.join("WindowsPowerShell").to_string_lossy().to_string());
        // PowerShell 7+ profile 目录
        paths.push(docs.join("PowerShell").to_string_lossy().to_string());
    }

    // 用单条 PowerShell 命令一次性添加所有路径
    let exclusion_cmds: Vec<String> = paths
        .iter()
        .filter(|p| !p.is_empty())
        .map(|p| {
            format!(
                "Add-MpPreference -ExclusionPath '{}'",
                p.replace('\'', "''")
            )
        })
        .collect();

    if exclusion_cmds.is_empty() {
        return;
    }

    let script = exclusion_cmds.join("; ");
    log::info!("【Defender】正在添加排除项: {:?}", paths);

    match Command::new("powershell")
        .args([
            "-NoProfile",
            "-NonInteractive",
            "-WindowStyle",
            "Hidden",
            "-Command",
            &script,
        ])
        .output()
    {
        Ok(output) if output.status.success() => {
            log::info!("【Defender】排除项添加成功，文件读写不再被扫描");
        }
        Ok(output) => {
            let stderr = String::from_utf8_lossy(&output.stderr);
            // 权限不足时静默跳过（非管理员用户无法修改 Defender 设置）
            log::warn!(
                "【Defender】添加排除项失败（可能需要管理员权限）: {}",
                stderr.trim()
            );
        }
        Err(e) => {
            log::warn!("【Defender】执行 PowerShell 失败: {}", e);
        }
    }
}
