use envis_core::manager::services::csharp::CsharpService;
use envis_core::types::CommandResponse;

/// 检查 C# 是否已安装
#[tauri::command]
pub async fn check_csharp_installed(version: String) -> Result<CommandResponse, String> {
    let csharp_service = CsharpService::global();
    let is_installed = csharp_service.is_installed(&version);
    let data = serde_json::json!({
        "installed": is_installed,
    });

    let message = if is_installed {
        "C# 已安装"
    } else {
        "C# 未安装"
    };

    Ok(CommandResponse::success(message.to_string(), Some(data)))
}

/// 获取可用 C# 版本列表
#[tauri::command]
pub async fn get_csharp_versions() -> Result<CommandResponse, String> {
    let csharp_service = CsharpService::global();
    let versions = csharp_service.get_available_versions();
    let data = serde_json::json!({
        "versions": versions,
    });

    Ok(CommandResponse::success(
        "获取 C# 版本列表成功".to_string(),
        Some(data),
    ))
}

/// 下载 C#
#[tauri::command]
pub async fn download_csharp(version: String) -> Result<CommandResponse, String> {
    let csharp_service = CsharpService::global();
    match csharp_service.download_and_install(&version).await {
        Ok(result) => {
            let data = serde_json::json!({
                "task": result.task,
            });
            if result.success {
                Ok(CommandResponse::success(result.message, Some(data)))
            } else {
                Ok(CommandResponse::error(result.message))
            }
        }
        Err(e) => Ok(CommandResponse::error(format!("下载 C# 失败: {}", e))),
    }
}

/// 取消 C# 下载
#[tauri::command]
pub async fn cancel_download_csharp(version: String) -> Result<CommandResponse, String> {
    let csharp_service = CsharpService::global();
    match csharp_service.cancel_download(&version) {
        Ok(_) => {
            crate::status_events::emit_download_status(&format!("csharp-{}", version), "cancelled", 0.0);
            let data = serde_json::json!({
                "cancelled": true,
            });
            Ok(CommandResponse::success(
                "C# 下载已取消".to_string(),
                Some(data),
            ))
        }
        Err(e) => Ok(CommandResponse::error(format!("取消 C# 下载失败: {}", e))),
    }
}

/// 获取 C# 下载进度
#[tauri::command]
pub async fn get_csharp_download_progress(version: String) -> Result<CommandResponse, String> {
    let csharp_service = CsharpService::global();
    let task = csharp_service.get_download_progress(&version);
    let data = serde_json::json!({
        "task": task,
    });

    Ok(CommandResponse::success(
        "获取 C# 下载进度成功".to_string(),
        Some(data),
    ))
}
