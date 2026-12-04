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
async fn get_provider_credits(provider_id: String) -> Result<serde_json::Value, String> {
    let checked_at = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_secs().to_string();
    let api_key = match secret_entry(&provider_id)?.get_password() {
        Ok(value) => value,
        Err(keyring::Error::NoEntry) => return Ok(serde_json::json!({
            "provider_id": provider_id, "state": "unconfigured", "balance": null, "unit": "",
            "label": "Nenhuma chave cadastrada", "used": null, "total": null,
            "checked_at": checked_at, "message": "Cadastre uma API Key no cofre seguro."
        })),
        Err(e) => return Err(format!("Não foi possível ler a chave do cofre: {e}")),
    };
    let client = reqwest::Client::builder().timeout(std::time::Duration::from_secs(20)).build()
        .map_err(|e| format!("Não foi possível preparar a consulta: {e}"))?;
    let (balance, unit, label, used, total) = match provider_id.as_str() {
        "runway" => {
            let response = client.get("https://api.dev.runwayml.com/v1/organization").bearer_auth(&api_key)
                .header("X-Runway-Version", "2024-11-06").send().await
                .map_err(|e| format!("Falha de conexão com Runway: {e}"))?;
            let status = response.status();
            if !status.is_success() { let body=response.text().await.unwrap_or_default(); return Err(format!("Runway HTTP {}: {}",status,body.chars().take(500).collect::<String>())); }
            let data: serde_json::Value=response.json().await.map_err(|e|format!("Resposta inválida do Runway: {e}"))?;
            let value=data.get("creditBalance").and_then(|v|v.as_f64()).ok_or_else(||"A API Runway não retornou creditBalance.".to_string())?;
            (value,"créditos".to_string(),"Saldo real da organização Runway".to_string(),None,None)
        }
        "elevenlabs" => {
            let response=client.get("https://api.elevenlabs.io/v1/user/subscription").header("xi-api-key",&api_key)
                .send().await.map_err(|e|format!("Falha de conexão com ElevenLabs: {e}"))?;
            let status=response.status();
            if !status.is_success(){let body=response.text().await.unwrap_or_default();return Err(format!("ElevenLabs HTTP {}: {}",status,body.chars().take(500).collect::<String>()));}
            let data:serde_json::Value=response.json().await.map_err(|e|format!("Resposta inválida do ElevenLabs: {e}"))?;
            let used=data.get("character_count").and_then(|v|v.as_f64()).ok_or_else(||"A API ElevenLabs não retornou character_count.".to_string())?;
            let total=data.get("character_limit").and_then(|v|v.as_f64()).ok_or_else(||"A API ElevenLabs não retornou character_limit.".to_string())?;
            ((total-used).max(0.0),"caracteres".to_string(),"Caracteres restantes no período de cobrança".to_string(),Some(used),Some(total))
        }
        _ => return Ok(serde_json::json!({
            "provider_id": provider_id, "state": "unsupported", "balance": null, "unit": "",
            "label": "Saldo não exposto por API para esta credencial", "used": null, "total": null,
            "checked_at": checked_at, "message": "O provedor não disponibiliza endpoint oficial de saldo para esta chave. Nenhum valor foi estimado."
        })),
    };
    Ok(serde_json::json!({
        "provider_id": provider_id, "state": "ok", "balance": balance, "unit": unit,
        "label": label, "used": used, "total": total, "checked_at": checked_at, "message": null
    }))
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
        ("onlyflow", "obvious-research/onlyflow"),
        ("wan22prime", "batteryphil/Wan2.2-TI2V-5B-PRIME-Quant"),
        ("whisperprime", "ajajali09/whisper_prime_v2.2"),
        ("prime3b", "Klevin/PRIME-3B-v2.2"),
        ("one2345", "One-2-3-45/code"),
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
        .invoke_handler(tauri::generate_handler![save_api_key, get_api_key_status, remove_api_key, get_provider_credits, download_hf_model])
        .run(tauri::generate_context!())
        .expect("failed to run MultiAI Film Studio");
}
