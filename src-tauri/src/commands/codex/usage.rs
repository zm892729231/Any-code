/**
 * Codex Usage Statistics Module
 *
 * Handles usage statistics for Codex sessions including:
 * - Token usage aggregation
 * - Cost calculation
 * - Model-level statistics
 * - Per-project statistics
 */
use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use std::borrow::Cow;
use std::collections::HashMap;
use std::io::{BufRead, BufReader};
use std::path::PathBuf;

use super::config::get_codex_sessions_dir;

// ============================================================================
// Types
// ============================================================================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub struct CodexSessionUsage {
    pub session_id: String,
    pub project_path: String,
    pub model: String,
    pub total_cost: f64,
    pub input_tokens: u64,
    pub output_tokens: u64,
    pub cached_input_tokens: u64,
    pub created_at: u64,
    pub updated_at: u64,
    pub first_message: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub struct CodexModelUsage {
    pub model: String,
    pub total_cost: f64,
    pub total_tokens: u64,
    pub input_tokens: u64,
    pub output_tokens: u64,
    pub cache_creation_tokens: u64,
    pub cache_read_tokens: u64,
    pub session_count: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub struct CodexDailyUsage {
    pub date: String,
    pub total_cost: f64,
    pub total_tokens: u64,
    pub models_used: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub struct CodexProjectUsage {
    pub project_path: String,
    pub project_name: String,
    pub total_cost: f64,
    pub total_tokens: u64,
    pub session_count: u64,
    pub last_used: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub struct CodexUsageStats {
    pub total_cost: f64,
    pub total_tokens: u64,
    pub total_input_tokens: u64,
    pub total_output_tokens: u64,
    pub total_cached_input_tokens: u64,
    pub total_sessions: u64,
    pub by_model: Vec<CodexModelUsage>,
    pub by_date: Vec<CodexDailyUsage>,
    pub by_project: Vec<CodexProjectUsage>,
    pub sessions: Vec<CodexSessionUsage>,
}

// ============================================================================
// Pricing (Must match frontend pricing.ts)
// ============================================================================

#[derive(Debug, Clone, Copy)]
struct ModelPricing {
    input: f64,
    output: f64,
    cache_read: f64,
}

fn get_codex_pricing(model: &str) -> ModelPricing {
    let normalized = model.to_lowercase();

    // GPT-6.2 Astra (flagship reasoning - Nov 2026)
    if normalized.contains("6.2-astra") || normalized.contains("6_2_astra") {
        return ModelPricing {
            input: 8.00,
            output: 40.00,
            cache_read: 0.40,
        };
    }

    // GPT-6.2 Sol (everyday coding flagship - Nov 2026)
    if normalized.contains("6.2-sol") || normalized.contains("6_2_sol") {
        return ModelPricing {
            input: 2.00,
            output: 10.00,
            cache_read: 0.10,
        };
    }

    // GPT-6.1 Sol
    if normalized.contains("6.1-sol") || normalized.contains("6_1_sol") {
        return ModelPricing {
            input: 2.00,
            output: 10.00,
            cache_read: 0.10,
        };
    }

    // GPT-6.1 Terra
    if normalized.contains("6.1-terra") || normalized.contains("6_1_terra") {
        return ModelPricing {
            input: 0.50,
            output: 2.50,
            cache_read: 0.025,
        };
    }

    // GPT-6 Astra (initial release)
    if normalized.contains("gpt-6-astra")
        || normalized.contains("gpt_6_astra")
        || normalized.contains("6.1-astra")
        || normalized.contains("6_1_astra")
    {
        return ModelPricing {
            input: 10.00,
            output: 50.00,
            cache_read: 1.00,
        };
    }

    // GPT-6 Sol
    if normalized.contains("gpt-6-sol") || normalized.contains("gpt_6_sol") {
        return ModelPricing {
            input: 2.00,
            output: 10.00,
            cache_read: 0.10,
        };
    }

    // GPT-6 Terra
    if normalized.contains("gpt-6-terra") || normalized.contains("gpt_6_terra") {
        return ModelPricing {
            input: 1.00,
            output: 5.00,
            cache_read: 0.05,
        };
    }

    // GPT-6 Luna (including any 6.1/6.2 luna aliases)
    if normalized.contains("6.2-luna")
        || normalized.contains("6_2_luna")
        || normalized.contains("6.1-luna")
        || normalized.contains("6_1_luna")
        || normalized.contains("gpt-6-luna")
        || normalized.contains("gpt_6_luna")
    {
        return ModelPricing {
            input: 0.05,
            output: 0.25,
            cache_read: 0.005,
        };
    }

    // Generic GPT-6 fallback
    if normalized.contains("gpt-6") || normalized.contains("gpt6") || normalized.contains("gpt_6") {
        return ModelPricing {
            input: 2.00,
            output: 10.00,
            cache_read: 0.10,
        };
    }

    // GPT-5.6 Sol
    if normalized.contains("gpt-5.6-sol") || normalized.contains("gpt_5_6_sol") {
        return ModelPricing {
            input: 5.00,
            output: 30.00,
            cache_read: 0.50,
        };
    }

    // GPT-5.6 Terra
    if normalized.contains("gpt-5.6-terra") || normalized.contains("gpt_5_6_terra") {
        return ModelPricing {
            input: 2.50,
            output: 15.00,
            cache_read: 0.25,
        };
    }

    // GPT-5.6 Luna
    if normalized.contains("gpt-5.6-luna") || normalized.contains("gpt_5_6_luna") {
        return ModelPricing {
            input: 1.00,
            output: 6.00,
            cache_read: 0.10,
        };
    }

    // GPT-5.5 Pro (higher-compute tier, no cached-input discount)
    if normalized.contains("5.5-pro") || normalized.contains("5_5_pro") {
        return ModelPricing {
            input: 30.00,
            output: 180.00,
            cache_read: 0.00,
        };
    }

    // GPT-5.5 (current flagship)
    if normalized.contains("gpt-5.5")
        || normalized.contains("gpt5.5")
        || normalized.contains("gpt_5_5")
        || normalized.contains("5.5")
    {
        return ModelPricing {
            input: 5.00,
            output: 30.00,
            cache_read: 0.50,
        };
    }

    // GPT-5.4 Pro (premium tier)
    if normalized.contains("5.4-pro") || normalized.contains("5_4_pro") {
        return ModelPricing {
            input: 30.00,
            output: 180.00,
            cache_read: 3.00,
        };
    }

    // GPT-5.4 Fast Mode (1.5x speed, 2x credit consumption)
    if normalized.contains("5.4") && normalized.contains("fast") {
        return ModelPricing {
            input: 5.00,
            output: 30.00,
            cache_read: 0.50,
        };
    }

    // GPT-5.4 (latest flagship - March 2026)
    if normalized.contains("gpt-5.4")
        || normalized.contains("gpt5.4")
        || normalized.contains("gpt_5_4")
        || normalized.contains("5.4")
    {
        return ModelPricing {
            input: 2.50,
            output: 15.00,
            cache_read: 0.25,
        };
    }

    // GPT-5.3 Codex Spark (lightweight fast version)
    if normalized.contains("5.3-codex-spark") || normalized.contains("5_3_codex_spark") {
        return ModelPricing {
            input: 1.50,
            output: 12.00,
            cache_read: 0.15,
        };
    }

    // GPT-5.3 Codex (latest - February 2026)
    if normalized.contains("5.3-codex")
        || normalized.contains("5_3_codex")
        || normalized.contains("gpt-5.3")
        || normalized.contains("gpt5.3")
    {
        return ModelPricing {
            input: 2.00,
            output: 16.00,
            cache_read: 0.20,
        };
    }

    // GPT-5.2 Codex
    if normalized.contains("5.2-codex") || normalized.contains("5_2_codex") {
        return ModelPricing {
            input: 1.75,
            output: 14.00,
            cache_read: 0.175,
        };
    }

    // GPT-5.2 (non-codex naming)
    if normalized.contains("gpt-5.2") || normalized.contains("gpt5.2") {
        return ModelPricing {
            input: 1.75,
            output: 14.00,
            cache_read: 0.175,
        };
    }

    // GPT-5.1-Codex variants
    if normalized.contains("5.1-codex-max") || normalized.contains("5_1_codex_max") {
        return ModelPricing {
            input: 1.25,
            output: 10.00,
            cache_read: 0.125,
        };
    }
    if normalized.contains("5.1-codex-mini") || normalized.contains("5_1_codex_mini") {
        return ModelPricing {
            input: 0.25,
            output: 2.00,
            cache_read: 0.025,
        };
    }
    if normalized.contains("5.1-codex") || normalized.contains("5_1_codex") {
        return ModelPricing {
            input: 1.25,
            output: 10.00,
            cache_read: 0.125,
        };
    }

    // GPT-5.1 (non-codex naming)
    if normalized.contains("gpt-5.1") || normalized.contains("gpt5.1") {
        return ModelPricing {
            input: 1.25,
            output: 10.00,
            cache_read: 0.125,
        };
    }

    // codex-mini-latest (default CLI model)
    if normalized.contains("codex-mini-latest") || normalized.contains("codex_mini_latest") {
        return ModelPricing {
            input: 1.50,
            output: 6.00,
            cache_read: 0.375,
        };
    }

    // o4-mini
    if normalized.contains("o4-mini") || normalized.contains("o4_mini") {
        return ModelPricing {
            input: 1.10,
            output: 4.40,
            cache_read: 0.275,
        };
    }

    // 默认使用 GPT-6.2 Sol 定价
    ModelPricing {
        input: 2.00,
        output: 10.00,
        cache_read: 0.10,
    }
}

fn calculate_cost(model: &str, input_tokens: u64, output_tokens: u64, cached_tokens: u64) -> f64 {
    let pricing = get_codex_pricing(model);

    let input_cost = (input_tokens as f64 / 1_000_000.0) * pricing.input;
    let output_cost = (output_tokens as f64 / 1_000_000.0) * pricing.output;
    let cache_cost = (cached_tokens as f64 / 1_000_000.0) * pricing.cache_read;

    input_cost + output_cost + cache_cost
}

// ============================================================================
// Session Parsing
// ============================================================================

fn parse_session_for_usage(path: &PathBuf) -> Option<CodexSessionUsage> {
    let file = std::fs::File::open(path).ok()?;
    let reader = BufReader::new(file);
    let mut lines = reader.lines();

    // Read first line (session_meta)
    let first_line = lines.next()?.ok()?;
    let meta: serde_json::Value = serde_json::from_str(&first_line).ok()?;

    if meta["type"].as_str()? != "session_meta" {
        return None;
    }

    let payload = &meta["payload"];
    let session_id = payload["id"].as_str()?.to_string();
    let timestamp_str = payload["timestamp"].as_str()?;
    let created_at = chrono::DateTime::parse_from_rfc3339(timestamp_str)
        .ok()?
        .timestamp() as u64;

    // Get cwd and convert from WSL path format if needed
    let cwd_raw = payload["cwd"].as_str().unwrap_or("");
    #[cfg(target_os = "windows")]
    let cwd = {
        if cwd_raw.starts_with("/mnt/") {
            super::super::wsl_utils::wsl_to_windows_path(cwd_raw)
        } else {
            cwd_raw.to_string()
        }
    };
    #[cfg(not(target_os = "windows"))]
    let cwd = cwd_raw.to_string();

    // Initialize accumulators
    let mut total_input_tokens: u64 = 0;
    let mut total_output_tokens: u64 = 0;
    let mut total_cached_tokens: u64 = 0;
    let mut model: String = "unknown".to_string();
    let mut first_message: Option<String> = None;
    let mut last_timestamp: Option<String> = None;

    accumulate_codex_lines(
        lines,
        &mut model,
        &mut total_input_tokens,
        &mut total_output_tokens,
        &mut total_cached_tokens,
        &mut first_message,
        &mut last_timestamp,
    );

    let updated_at = last_timestamp
        .as_ref()
        .and_then(|ts| chrono::DateTime::parse_from_rfc3339(ts).ok())
        .map(|dt| dt.timestamp() as u64)
        .unwrap_or(created_at);

    let total_cost = calculate_cost(
        &model,
        total_input_tokens,
        total_output_tokens,
        total_cached_tokens,
    );

    Some(CodexSessionUsage {
        session_id,
        project_path: cwd,
        model,
        total_cost,
        input_tokens: total_input_tokens,
        output_tokens: total_output_tokens,
        cached_input_tokens: total_cached_tokens,
        created_at,
        updated_at,
        first_message,
    })
}

#[derive(Debug, Deserialize)]
struct CodexTokenCounts {
    input_tokens: Option<u64>,
    output_tokens: Option<u64>,
    cached_input_tokens: Option<u64>,
    cached_tokens: Option<u64>,
}

impl CodexTokenCounts {
    #[inline]
    fn cached_or_fallback(&self) -> u64 {
        self.cached_input_tokens.or(self.cached_tokens).unwrap_or(0)
    }
}

#[derive(Debug, Deserialize)]
struct CodexTokenInfo {
    input_tokens: Option<u64>,
    output_tokens: Option<u64>,
    cached_input_tokens: Option<u64>,
    cached_tokens: Option<u64>,
    last_token_usage: Option<CodexTokenCounts>,
    total_token_usage: Option<CodexTokenCounts>,
}

#[derive(Debug, Deserialize)]
struct CodexContentItem<'a> {
    #[serde(rename = "type")]
    #[serde(borrow)]
    item_type: Option<Cow<'a, str>>,
    #[serde(borrow)]
    text: Option<Cow<'a, str>>,
}

/// Deserializes `content` when it is a JSON array of items and skips non-array values without DOM allocation.
fn deserialize_optional_content_items<'de, D>(
    deserializer: D,
) -> Result<Option<Vec<CodexContentItem<'de>>>, D::Error>
where
    D: serde::Deserializer<'de>,
{
    struct ContentVisitor;

    impl<'de> serde::de::Visitor<'de> for ContentVisitor {
        type Value = Option<Vec<CodexContentItem<'de>>>;

        fn expecting(&self, formatter: &mut std::fmt::Formatter) -> std::fmt::Result {
            formatter.write_str("an optional sequence of content items")
        }

        fn visit_none<E: serde::de::Error>(self) -> Result<Self::Value, E> {
            Ok(None)
        }

        fn visit_unit<E: serde::de::Error>(self) -> Result<Self::Value, E> {
            Ok(None)
        }

        fn visit_some<D2: serde::Deserializer<'de>>(
            self,
            deserializer: D2,
        ) -> Result<Self::Value, D2::Error> {
            deserializer.deserialize_any(self)
        }

        fn visit_seq<A: serde::de::SeqAccess<'de>>(
            self,
            mut seq: A,
        ) -> Result<Self::Value, A::Error> {
            let mut items = Vec::with_capacity(seq.size_hint().unwrap_or(0).min(16));
            while let Some(elem) = seq.next_element::<CodexContentItem<'de>>()? {
                items.push(elem);
            }
            Ok(Some(items))
        }

        fn visit_bool<E: serde::de::Error>(self, _: bool) -> Result<Self::Value, E> {
            Ok(None)
        }

        fn visit_i64<E: serde::de::Error>(self, _: i64) -> Result<Self::Value, E> {
            Ok(None)
        }

        fn visit_u64<E: serde::de::Error>(self, _: u64) -> Result<Self::Value, E> {
            Ok(None)
        }

        fn visit_f64<E: serde::de::Error>(self, _: f64) -> Result<Self::Value, E> {
            Ok(None)
        }

        fn visit_str<E: serde::de::Error>(self, _: &str) -> Result<Self::Value, E> {
            Ok(None)
        }

        fn visit_map<A: serde::de::MapAccess<'de>>(
            self,
            mut map: A,
        ) -> Result<Self::Value, A::Error> {
            while map
                .next_entry::<serde::de::IgnoredAny, serde::de::IgnoredAny>()?
                .is_some()
            {}
            Ok(None)
        }
    }

    deserializer.deserialize_option(ContentVisitor)
}

#[derive(Debug, Deserialize)]
struct CodexPayload<'a> {
    #[serde(borrow)]
    model: Option<Cow<'a, str>>,
    #[serde(rename = "type")]
    #[serde(borrow)]
    payload_type: Option<Cow<'a, str>>,
    #[serde(borrow)]
    role: Option<Cow<'a, str>>,
    #[serde(borrow)]
    #[serde(default, deserialize_with = "deserialize_optional_content_items")]
    content: Option<Vec<CodexContentItem<'a>>>,
    info: Option<CodexTokenInfo>,
}

#[derive(Debug, Deserialize)]
struct CodexUsageLine<'a> {
    #[serde(borrow)]
    timestamp: Option<Cow<'a, str>>,
    #[serde(rename = "type")]
    #[serde(borrow)]
    event_type: Option<Cow<'a, str>>,
    #[serde(borrow)]
    payload: Option<CodexPayload<'a>>,
    usage: Option<CodexTokenCounts>,
}

fn accumulate_codex_lines<I>(
    lines: I,
    model: &mut String,
    total_input_tokens: &mut u64,
    total_output_tokens: &mut u64,
    total_cached_tokens: &mut u64,
    first_message: &mut Option<String>,
    last_timestamp: &mut Option<String>,
) where
    I: Iterator<Item = std::io::Result<String>>,
{
    let mut last_total_input_tokens: Option<u64> = None;
    let mut last_total_output_tokens: Option<u64> = None;
    let mut last_total_cached_tokens: Option<u64> = None;

    for line_result in lines {
        let Ok(line) = line_result else {
            continue;
        };
        if line.trim().is_empty() {
            continue;
        }
        let Ok(event) = serde_json::from_str::<CodexUsageLine<'_>>(&line) else {
            continue;
        };

        if let Some(ts) = event.timestamp.as_deref() {
            *last_timestamp = Some(ts.to_string());
        }

        let event_type = event.event_type.as_deref().unwrap_or("");

        match event_type {
            "session_meta" | "model_selected" | "turn_context" => {
                if let Some(m) = event.payload.as_ref().and_then(|p| p.model.as_deref()) {
                    *model = m.to_string();
                }
            }
            "turn.completed" => {
                if let Some(usage) = event.usage.as_ref() {
                    if let Some(input) = usage.input_tokens {
                        *total_input_tokens += input;
                    }
                    if let Some(output) = usage.output_tokens {
                        *total_output_tokens += output;
                    }
                    if let Some(cached) = usage.cached_input_tokens {
                        *total_cached_tokens += cached;
                    }
                }
            }
            "token_count" => {
                if let Some(info) = event.payload.as_ref().and_then(|p| p.info.as_ref()) {
                    if let Some(input) = info.input_tokens {
                        *total_input_tokens += input;
                    }
                    if let Some(output) = info.output_tokens {
                        *total_output_tokens += output;
                    }
                    if let Some(cached) = info.cached_input_tokens.or(info.cached_tokens) {
                        *total_cached_tokens += cached;
                    }
                }
            }
            "event_msg" => {
                if let Some(payload) = event.payload.as_ref() {
                    if payload.payload_type.as_deref() == Some("token_count") {
                        if let Some(info) = payload.info.as_ref() {
                            if let Some(last_usage) = info.last_token_usage.as_ref() {
                                *total_input_tokens += last_usage.input_tokens.unwrap_or(0);
                                *total_output_tokens += last_usage.output_tokens.unwrap_or(0);
                                *total_cached_tokens += last_usage.cached_or_fallback();
                            } else if let Some(total_usage) = info.total_token_usage.as_ref() {
                                let input = total_usage.input_tokens.unwrap_or(0);
                                let output = total_usage.output_tokens.unwrap_or(0);
                                let cached = total_usage.cached_or_fallback();

                                let delta_input = match last_total_input_tokens {
                                    Some(prev) if input >= prev => input - prev,
                                    _ => input,
                                };
                                let delta_output = match last_total_output_tokens {
                                    Some(prev) if output >= prev => output - prev,
                                    _ => output,
                                };
                                let delta_cached = match last_total_cached_tokens {
                                    Some(prev) if cached >= prev => cached - prev,
                                    _ => cached,
                                };

                                *total_input_tokens += delta_input;
                                *total_output_tokens += delta_output;
                                *total_cached_tokens += delta_cached;

                                last_total_input_tokens = Some(input);
                                last_total_output_tokens = Some(output);
                                last_total_cached_tokens = Some(cached);
                            }
                        }
                    }
                }
            }
            "response_item" if first_message.is_none() => {
                if let Some(payload) = event.payload.as_ref() {
                    if payload.role.as_deref() == Some("user") {
                        if let Some(content) = payload.content.as_ref() {
                            for item in content {
                                if item.item_type.as_deref() == Some("input_text") {
                                    if let Some(text) = item.text.as_deref() {
                                        if !text.contains("<environment_context>")
                                            && !text.contains("# AGENTS.md")
                                            && !text.trim().is_empty()
                                        {
                                            *first_message = Some(text.to_string());
                                            break;
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            _ => {}
        }
    }
}

#[cfg(test)]
mod usage_parse_tests {
    use super::accumulate_codex_lines;

    #[test]
    fn accumulates_deltas_and_skips_unrelated_content() {
        let fixture = [
            r#"{"timestamp":"2026-12-01T10:00:00Z","type":"session_meta","payload":{"model":"gpt-6.2-sol"}}"#,
            r#"{"timestamp":"2026-12-01T10:00:01Z","type":"response_item","payload":{"role":"user","content":[{"type":"input_text","text":"<environment_context>skip</environment_context>"},{"type":"input_text","text":"Fix bug"}]}}"#,
            r#"{"timestamp":"2026-12-01T10:00:02Z","type":"response_item","payload":{"role":"assistant","content":"plain string"}}"#,
            r#"{"timestamp":"2026-12-01T10:00:03Z","type":"turn.completed","usage":{"input_tokens":100,"output_tokens":20,"cached_input_tokens":40}}"#,
            r#"{"timestamp":"2026-12-01T10:00:04Z","type":"event_msg","payload":{"type":"token_count","info":{"total_token_usage":{"input_tokens":150,"output_tokens":30,"cached_tokens":50}}}}"#,
            r#"{"timestamp":"2026-12-01T10:00:05Z","type":"event_msg","payload":{"type":"token_count","info":{"total_token_usage":{"input_tokens":180,"output_tokens":45,"cached_tokens":60}}}}"#,
        ];

        let mut model = String::from("gpt-6-codex");
        let mut input = 0;
        let mut output = 0;
        let mut cached = 0;
        let mut first_msg = None;
        let mut last_ts = None;

        accumulate_codex_lines(
            fixture.into_iter().map(|s| Ok(s.to_string())),
            &mut model,
            &mut input,
            &mut output,
            &mut cached,
            &mut first_msg,
            &mut last_ts,
        );

        assert_eq!(model, "gpt-6.2-sol");
        assert_eq!(first_msg.as_deref(), Some("Fix bug"));
        assert_eq!(last_ts.as_deref(), Some("2026-12-01T10:00:05Z"));
        assert_eq!(input, 280);
        assert_eq!(output, 65);
        assert_eq!(cached, 100);
    }
}

fn collect_all_sessions() -> Vec<CodexSessionUsage> {
    let sessions_dir = match get_codex_sessions_dir() {
        Ok(dir) => dir,
        Err(_) => return Vec::new(),
    };

    if !sessions_dir.exists() {
        return Vec::new();
    }

    let mut sessions = Vec::new();

    // Walk through date-organized directories (2025/11/23/rollout-xxx.jsonl)
    if let Ok(entries) = std::fs::read_dir(&sessions_dir) {
        for year_entry in entries.flatten() {
            if let Ok(month_entries) = std::fs::read_dir(year_entry.path()) {
                for month_entry in month_entries.flatten() {
                    if let Ok(day_entries) = std::fs::read_dir(month_entry.path()) {
                        for day_entry in day_entries.flatten() {
                            if day_entry.path().is_dir() {
                                if let Ok(file_entries) = std::fs::read_dir(day_entry.path()) {
                                    for file_entry in file_entries.flatten() {
                                        let path = file_entry.path();
                                        if path.extension().and_then(|s| s.to_str())
                                            == Some("jsonl")
                                        {
                                            if let Some(session) = parse_session_for_usage(&path) {
                                                sessions.push(session);
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // Sort by creation time (newest first)
    sessions.sort_by(|a, b| b.created_at.cmp(&a.created_at));
    sessions
}

// ============================================================================
// Tauri Commands
// ============================================================================

/// Get Codex usage statistics
#[tauri::command]
pub async fn get_codex_usage_stats(
    start_date: Option<String>,
    end_date: Option<String>,
) -> Result<CodexUsageStats, String> {
    log::info!(
        "get_codex_usage_stats called: start={:?}, end={:?}",
        start_date,
        end_date
    );

    let all_sessions = collect_all_sessions();

    // Filter by date range if provided
    let filtered_sessions: Vec<CodexSessionUsage> =
        if let (Some(start), Some(end)) = (&start_date, &end_date) {
            let start_naive = NaiveDate::parse_from_str(start, "%Y-%m-%d")
                .map_err(|e| format!("Invalid start date: {}", e))?;
            let end_naive = NaiveDate::parse_from_str(end, "%Y-%m-%d")
                .map_err(|e| format!("Invalid end date: {}", e))?;

            all_sessions
                .into_iter()
                .filter(|s| {
                    let session_date = chrono::DateTime::from_timestamp(s.created_at as i64, 0)
                        .map(|dt| dt.date_naive());
                    if let Some(date) = session_date {
                        date >= start_naive && date <= end_naive
                    } else {
                        false
                    }
                })
                .collect()
        } else {
            all_sessions
        };

    // Aggregate statistics
    let mut total_cost = 0.0;
    let mut total_input_tokens = 0u64;
    let mut total_output_tokens = 0u64;
    let mut total_cached_tokens = 0u64;

    let mut model_stats: HashMap<String, CodexModelUsage> = HashMap::new();
    let mut daily_stats: HashMap<String, CodexDailyUsage> = HashMap::new();
    let mut project_stats: HashMap<String, CodexProjectUsage> = HashMap::new();

    for session in &filtered_sessions {
        total_cost += session.total_cost;
        total_input_tokens += session.input_tokens;
        total_output_tokens += session.output_tokens;
        total_cached_tokens += session.cached_input_tokens;

        // Update model stats
        let model_stat = model_stats
            .entry(session.model.clone())
            .or_insert(CodexModelUsage {
                model: session.model.clone(),
                total_cost: 0.0,
                total_tokens: 0,
                input_tokens: 0,
                output_tokens: 0,
                cache_creation_tokens: 0,
                cache_read_tokens: 0,
                session_count: 0,
            });
        model_stat.total_cost += session.total_cost;
        model_stat.input_tokens += session.input_tokens;
        model_stat.output_tokens += session.output_tokens;
        model_stat.cache_read_tokens += session.cached_input_tokens;
        model_stat.total_tokens = model_stat.input_tokens + model_stat.output_tokens;
        model_stat.session_count += 1;

        // Update daily stats
        let date = chrono::DateTime::from_timestamp(session.created_at as i64, 0)
            .map(|dt| dt.format("%Y-%m-%d").to_string())
            .unwrap_or_else(|| "unknown".to_string());

        let daily_stat = daily_stats.entry(date.clone()).or_insert(CodexDailyUsage {
            date,
            total_cost: 0.0,
            total_tokens: 0,
            models_used: vec![],
        });
        daily_stat.total_cost += session.total_cost;
        daily_stat.total_tokens += session.input_tokens + session.output_tokens;
        if !daily_stat.models_used.contains(&session.model) {
            daily_stat.models_used.push(session.model.clone());
        }

        // Update project stats
        let project_name = session
            .project_path
            .split(['/', '\\'])
            .last()
            .unwrap_or(&session.project_path)
            .to_string();

        let last_used = chrono::DateTime::from_timestamp(session.updated_at as i64, 0)
            .map(|dt| dt.format("%Y-%m-%dT%H:%M:%S").to_string())
            .unwrap_or_else(|| "unknown".to_string());

        let project_stat =
            project_stats
                .entry(session.project_path.clone())
                .or_insert(CodexProjectUsage {
                    project_path: session.project_path.clone(),
                    project_name,
                    total_cost: 0.0,
                    total_tokens: 0,
                    session_count: 0,
                    last_used: last_used.clone(),
                });
        project_stat.total_cost += session.total_cost;
        project_stat.total_tokens += session.input_tokens + session.output_tokens;
        project_stat.session_count += 1;
        if last_used > project_stat.last_used {
            project_stat.last_used = last_used;
        }
    }

    // Convert to sorted vectors
    let mut by_model: Vec<CodexModelUsage> = model_stats.into_values().collect();
    by_model.sort_by(|a, b| b.total_cost.partial_cmp(&a.total_cost).unwrap());

    let mut by_date: Vec<CodexDailyUsage> = daily_stats.into_values().collect();
    by_date.sort_by(|a, b| a.date.cmp(&b.date));

    let mut by_project: Vec<CodexProjectUsage> = project_stats.into_values().collect();
    by_project.sort_by(|a, b| b.total_cost.partial_cmp(&a.total_cost).unwrap());

    Ok(CodexUsageStats {
        total_cost,
        total_tokens: total_input_tokens + total_output_tokens,
        total_input_tokens,
        total_output_tokens,
        total_cached_input_tokens: total_cached_tokens,
        total_sessions: filtered_sessions.len() as u64,
        by_model,
        by_date,
        by_project,
        sessions: filtered_sessions,
    })
}

#[cfg(test)]
mod tests {
    use super::get_codex_pricing;

    #[test]
    fn codex_pricing_matches_gpt6_and_legacy_tiers() {
        let astra = get_codex_pricing("gpt-6.2-astra");
        assert!((astra.input - 8.00).abs() < f64::EPSILON);
        assert!((astra.output - 40.00).abs() < f64::EPSILON);
        assert!((astra.cache_read - 0.40).abs() < f64::EPSILON);

        let sol = get_codex_pricing("gpt-6.2-sol");
        assert!((sol.input - 2.00).abs() < f64::EPSILON);
        assert!((sol.output - 10.00).abs() < f64::EPSILON);
        assert!((sol.cache_read - 0.10).abs() < f64::EPSILON);

        let terra = get_codex_pricing("gpt-6.1-terra");
        assert!((terra.input - 0.50).abs() < f64::EPSILON);
        assert!((terra.output - 2.50).abs() < f64::EPSILON);
        assert!((terra.cache_read - 0.025).abs() < f64::EPSILON);

        let luna = get_codex_pricing("gpt-6-luna");
        assert!((luna.input - 0.05).abs() < f64::EPSILON);
        assert!((luna.output - 0.25).abs() < f64::EPSILON);
        assert!((luna.cache_read - 0.005).abs() < f64::EPSILON);

        let fallback = get_codex_pricing("unknown-codex-model");
        assert!((fallback.input - 2.00).abs() < f64::EPSILON);
    }
}
