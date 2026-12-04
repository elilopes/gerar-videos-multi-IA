#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{fs, path::PathBuf, process::Command};
use tauri::{AppHandle, Manager};

const KEYRING_SERVICE: &str = "com.elilopes.multiaifilmstudio";

fn secret_entry(provider_id: &str) -> Result<keyring::Entry, String> {
    if provider_id.trim().is_empty() || provider_id.len() > 100 {
        return Err("Identificador de provedor inválido.".into());
    }
    keyring::Entry::new(KEYRING_SERVICE, provider_id).map_err(|e| format!("Cofre do sistema indisponível: {e}"))
}

#[tauri::command]
fn save_api_key(provider_id: String, api_key: String) -> Result<(), String> {
    if api_key.trim().is_empty() || api_key.len() > 16_384 {
        return Err("Chave de API vazia ou com tamanho inválido.".into());
    }
    secret_entry(&provider_id)?.set_password(api_key.trim()).map_err(|e| format!("Não foi possível salvar no cofre do sistema: {e}"))
}

#[tauri::command]
fn get_api_key_status(provider_id: String) -> Result<bool, String> {
    match secret_entry(&provider_id)?.get_password() {
        Ok(_) => Ok(true),
        Err(keyring::Error::NoEntry) => Ok(false),
        Err(e) => Err(format!("Não foi possível consultar o cofre do sistema: {e}")),
    }
}

#[tauri::command]
fn remove_api_key(provider_id: String) -> Result<(), String> {
    match secret_entry(&provider_id)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(format!("Não foi possível remover a credencial: {e}")),
    }
}

#[tauri::command]
async fn download_hf_model(app: AppHandle, model_id: String) -> Result<String, String> {
    let allowed = [
        ("ltx23", "Lightricks/LTX-2.3"),
        ("ltx2", "Lightricks/LTX-2"),
        ("wan21", "Wan-AI/Wan2.1-T2V-1.3B"),
        ("wan21i2v", "Wan-AI/Wan2.1-I2V-14B-480P"),
        ("wan22", "Wan-AI/Wan2.2-TI2V-5B"),
        ("minimaxh3", "MiniMaxAI/MiniMax-H3"),
        ("onlyflow", "obvious-research/onlyflow"),\n        ("wan22prime", "batteryphil/Wan2.2-TI2V-5B-PRIME-Quant"),\n        ("whisperprime", "ajajali09/whisper_prime_v2.2"),\n        ("prime3b", "Klevin/PRIME-3B-v2.2"),\n        ("one2345", "One-2-3-45/code"),
    ];
    let repo_owned = if let Some(value) = model_id.strip_prefix("custom:") {
        let parts: Vec<&str> = value.split("/").collect();
        let valid_part = |part: &str| !part.is_empty() && part.len() <= 96 && part != "." && part != ".." && part.chars().all(|c| c.is_ascii_alphanumeric() || "-_.".contains(c));
        if parts.len() != 2 || !parts.iter().all(|part| valid_part(part)) {
            return Err("ID de repositório inválido. Use organização/modelo, sem espaços ou caminhos.".into());
        }
        value.to_string()
    } else {
        allowed.iter().find(|(id, _)| *id == model_id).map(|(_, repo)| repo.to_string())
            .ok_or_else(|| "Modelo não autorizado para download.".to_string())?
    };
    let base = app.path().app_data_dir().map_err(|e| format!("Pasta de dados indisponível: {e}"))?;
    let destination: PathBuf = base.join("models").join(repo_owned.replace("/", "--"));
    fs::create_dir_all(&destination).map_err(|e| format!("Não foi possível criar a pasta de modelos: {e}"))?;
    let destination_text = destination.to_string_lossy().to_string();
    let repo_for_command = repo_owned.clone();
    let token = match secret_entry("huggingface")?.get_password() {
        Ok(value) => Some(value),
        Err(keyring::Error::NoEntry) => None,
        Err(e) => return Err(format!("Não foi possível acessar o token Hugging Face: {e}")),
    };
    let output = tauri::async_runtime::spawn_blocking(move || {
        let mut command = Command::new("hf");
        command.args(["download", &repo_for_command, "--local-dir", &destination_text]);
        if let Some(token) = token { command.env("HF_TOKEN", token); }
        command.output()
    }).await.map_err(|e| format!("Falha ao iniciar o processo de download: {e}"))?
      .map_err(|e| format!("Comando 'hf' não encontrado. Instale huggingface_hub no desktop (python -m pip install -U huggingface_hub). Detalhe: {e}"))?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("Download Hugging Face falhou: {}", stderr.chars().take(1800).collect::<String>()));
    }
    Ok(destination.to_string_lossy().to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![save_api_key, get_api_key_status, remove_api_key, download_hf_model])
        .run(tauri::generate_context!())
        .expect("failed to run MultiAI Film Studio");
}
