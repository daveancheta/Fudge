use image::{DynamicImage, GenericImageView, ImageFormat, imageops::FilterType};
use reqwest::blocking::{Client, Response};
use scraper::{Html, Selector};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::io::{Cursor, Read};
use std::net::{IpAddr, Ipv4Addr, SocketAddr, ToSocketAddrs};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Condvar, Mutex, OnceLock};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use url::Url;

const ICON_SIZES: [u32; 4] = [32, 64, 128, 256];
const MAX_HTML_BYTES: usize = 1_000_000;
const MAX_IMAGE_BYTES: usize = 2_000_000;
const MAX_REDIRECTS: usize = 8;
const CACHE_TTL_SECS: u64 = 30 * 24 * 60 * 60;
const MAX_IN_FLIGHT: usize = 6;

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IconMetadata {
    pub key: String,
    pub generation: String,
    pub source: String,
    pub source_url: Option<String>,
    pub fetched_at: u64,
    pub fingerprint: Option<String>,
    pub failures: u32,
    pub retry_at: u64,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IconPayload {
    pub data_url: String,
    pub source: String,
    pub fetched_at: u64,
    pub stale: bool,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum IconSource {
    AppleTouch,
    Manifest,
    Svg,
    HtmlIcon,
    ShortcutIcon,
    RootFavicon,
    ThirdParty,
}

impl IconSource {
    fn rank(&self) -> i64 {
        match self {
            Self::AppleTouch => 700,
            Self::Manifest => 650,
            Self::Svg => 620,
            Self::HtmlIcon => 600,
            Self::ShortcutIcon => 560,
            Self::RootFavicon => 400,
            Self::ThirdParty => 200,
        }
    }
    fn name(&self) -> &'static str {
        match self {
            Self::AppleTouch => "apple-touch-icon",
            Self::Manifest => "web-manifest",
            Self::Svg => "svg-favicon",
            Self::HtmlIcon => "html-favicon",
            Self::ShortcutIcon => "shortcut-icon",
            Self::RootFavicon => "root-favicon",
            Self::ThirdParty => "third-party-favicon",
        }
    }
}

#[derive(Clone, Debug)]
struct Candidate {
    url: Url,
    source: IconSource,
    declared_size: u32,
    declared_type: String,
}

#[derive(Debug)]
struct FetchResult {
    url: Url,
    content_type: String,
    bytes: Vec<u8>,
}

static LOCKS: OnceLock<Mutex<HashMap<String, Arc<Mutex<()>>>>> = OnceLock::new();
static LIMIT: OnceLock<(Mutex<usize>, Condvar)> = OnceLock::new();

struct Permit;
impl Permit {
    fn acquire() -> Self {
        let (active, ready) = LIMIT.get_or_init(|| (Mutex::new(0), Condvar::new()));
        let mut active = active.lock().unwrap_or_else(|e| e.into_inner());
        while *active >= MAX_IN_FLIGHT {
            active = ready.wait(active).unwrap_or_else(|e| e.into_inner());
        }
        *active += 1;
        Self
    }
}
impl Drop for Permit {
    fn drop(&mut self) {
        let (active, ready) = LIMIT.get_or_init(|| (Mutex::new(0), Condvar::new()));
        let mut active = active.lock().unwrap_or_else(|e| e.into_inner());
        *active = active.saturating_sub(1);
        ready.notify_one();
    }
}

fn keyed_lock(key: &str) -> Arc<Mutex<()>> {
    LOCKS
        .get_or_init(|| Mutex::new(HashMap::new()))
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .entry(key.to_owned())
        .or_insert_with(|| Arc::new(Mutex::new(())))
        .clone()
}

pub fn now_epoch() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}

pub fn app_key(app_id: &str) -> String {
    format!("app:v2:{app_id}")
}

pub fn website_key(raw_url: &str, named_subdomain: bool) -> Result<String, String> {
    let url = validate_http_url(raw_url)?;
    let host = url
        .host_str()
        .ok_or("Website address has no host")?
        .trim_end_matches('.')
        .to_ascii_lowercase();
    let site = if named_subdomain {
        host.as_str()
    } else {
        psl::domain_str(&host).unwrap_or(&host)
    };
    Ok(format!("site:{site}"))
}

pub fn is_named_subdomain(host: &str, name: &str) -> bool {
    let host = host
        .trim_start_matches("www.")
        .trim_end_matches('.')
        .to_ascii_lowercase();
    let registrable = psl::domain_str(&host).unwrap_or(&host);
    if host == registrable {
        return false;
    }
    let label = host
        .strip_suffix(registrable)
        .unwrap_or(&host)
        .trim_end_matches('.');
    let name = name.trim().to_ascii_lowercase();
    name == host || name == label
}

pub fn cache_path(cache_root: &Path, key: &str) -> PathBuf {
    let digest = Sha256::digest(key.as_bytes());
    let hash = digest
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect::<String>();
    cache_root.join("icons").join("v1").join(hash)
}

pub fn get_cached(cache_root: &Path, key: &str, size: u32) -> Option<IconPayload> {
    let size = supported_size(size);
    let dir = cache_path(cache_root, key);
    let metadata: IconMetadata =
        serde_json::from_slice(&fs::read(dir.join("metadata.json")).ok()?).ok()?;
    let data = fs::read(dir.join(&metadata.generation).join(format!("{size}.png"))).ok()?;
    let stale = key.starts_with("site:") && should_refresh_site(metadata.fetched_at, now_epoch());
    Some(IconPayload {
        data_url: format!("data:image/png;base64,{}", super::encode_base64(&data)),
        source: metadata.source.clone(),
        fetched_at: metadata.fetched_at,
        stale,
    })
}

fn supported_size(size: u32) -> u32 {
    *ICON_SIZES
        .iter()
        .min_by_key(|candidate| candidate.abs_diff(size))
        .unwrap_or(&64)
}

fn save_icon(
    cache_root: &Path,
    key: &str,
    raw: &[u8],
    source: &str,
    source_url: Option<String>,
    fingerprint: Option<String>,
    allow_monochrome: bool,
) -> Result<IconMetadata, String> {
    let icon = decode_and_validate(raw, allow_monochrome)?;
    let dir = cache_path(cache_root, key);
    fs::create_dir_all(&dir).map_err(|e| format!("Could not create icon cache: {e}"))?;
    let now = now_epoch();
    let unique = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_nanos();
    let generation = format!(
        "{now}-{unique}-{}",
        Sha256::digest(raw)
            .iter()
            .take(6)
            .map(|byte| format!("{byte:02x}"))
            .collect::<String>()
    );
    let temp_dir = dir.join(format!("{generation}.tmp"));
    let generation_dir = dir.join(&generation);
    fs::create_dir_all(&temp_dir)
        .map_err(|e| format!("Could not create icon cache generation: {e}"))?;
    for size in ICON_SIZES {
        let resized = icon.resize(size, size, FilterType::Lanczos3);
        let mut bytes = Cursor::new(Vec::new());
        resized
            .write_to(&mut bytes, ImageFormat::Png)
            .map_err(|e| format!("Could not encode icon: {e}"))?;
        fs::write(temp_dir.join(format!("{size}.png")), bytes.into_inner())
            .map_err(|e| format!("Could not cache icon: {e}"))?;
    }
    fs::rename(&temp_dir, &generation_dir)
        .map_err(|e| format!("Could not commit cached icon generation: {e}"))?;
    let previous_generation = cached_metadata(cache_root, key).map(|previous| previous.generation);
    let metadata = IconMetadata {
        key: key.to_owned(),
        generation,
        source: source.to_owned(),
        source_url,
        fetched_at: now,
        fingerprint,
        failures: 0,
        retry_at: 0,
    };
    write_metadata(cache_root, key, &metadata)?;
    if let Some(previous) = previous_generation.filter(|previous| *previous != metadata.generation)
    {
        let _ = fs::remove_dir_all(dir.join(previous));
    }
    Ok(metadata)
}

fn write_metadata(cache_root: &Path, key: &str, metadata: &IconMetadata) -> Result<(), String> {
    let dir = cache_path(cache_root, key);
    fs::create_dir_all(&dir).map_err(|e| format!("Could not create icon cache: {e}"))?;
    let encoded =
        serde_json::to_vec(metadata).map_err(|e| format!("Could not encode icon metadata: {e}"))?;
    let temp = dir.join("metadata.json.tmp");
    fs::write(&temp, encoded).map_err(|e| format!("Could not write icon metadata: {e}"))?;
    replace_file(&temp, &dir.join("metadata.json"))
        .map_err(|e| format!("Could not save icon metadata: {e}"))
}

#[cfg(windows)]
fn replace_file(source: &Path, destination: &Path) -> std::io::Result<()> {
    use std::os::windows::ffi::OsStrExt;
    use windows::Win32::Storage::FileSystem::{
        MOVEFILE_REPLACE_EXISTING, MOVEFILE_WRITE_THROUGH, MoveFileExW,
    };
    use windows::core::PCWSTR;
    let source: Vec<u16> = source
        .as_os_str()
        .encode_wide()
        .chain(std::iter::once(0))
        .collect();
    let destination: Vec<u16> = destination
        .as_os_str()
        .encode_wide()
        .chain(std::iter::once(0))
        .collect();
    unsafe {
        MoveFileExW(
            PCWSTR(source.as_ptr()),
            PCWSTR(destination.as_ptr()),
            MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH,
        )
    }
    .map_err(|error| std::io::Error::other(error.to_string()))
}

#[cfg(not(windows))]
fn replace_file(source: &Path, destination: &Path) -> std::io::Result<()> {
    fs::rename(source, destination)
}

fn cached_metadata(cache_root: &Path, key: &str) -> Option<IconMetadata> {
    serde_json::from_slice(&fs::read(cache_path(cache_root, key).join("metadata.json")).ok()?).ok()
}

fn record_failure(cache_root: &Path, key: &str) {
    let mut metadata = cached_metadata(cache_root, key).unwrap_or_else(|| IconMetadata {
        key: key.to_owned(),
        generation: String::new(),
        source: "unresolved".into(),
        source_url: None,
        fetched_at: 0,
        fingerprint: None,
        failures: 0,
        retry_at: 0,
    });
    metadata.failures = metadata.failures.saturating_add(1);
    let delay = 60_u64
        .saturating_mul(2_u64.saturating_pow(metadata.failures.min(10)))
        .min(24 * 60 * 60);
    metadata.retry_at = now_epoch().saturating_add(delay);
    let _ = write_metadata(cache_root, key, &metadata);
}

pub fn should_refresh_site(fetched_at: u64, now: u64) -> bool {
    now.saturating_sub(fetched_at) >= CACHE_TTL_SECS
}

pub fn should_refresh_app(cached_fingerprint: Option<&str>, current_fingerprint: &str) -> bool {
    cached_fingerprint != Some(current_fingerprint)
}

pub fn refresh_backoff_allows(retry_at: u64, now: u64, manual: bool) -> bool {
    manual || now >= retry_at
}

fn lock_cache_key(key: &str) -> (Arc<Mutex<()>>, Permit) {
    let permit = Permit::acquire();
    (keyed_lock(key), permit)
}

pub fn validate_http_url(raw: &str) -> Result<Url, String> {
    let url = Url::parse(raw.trim()).map_err(|_| "Enter a valid website address".to_owned())?;
    if !matches!(url.scheme(), "http" | "https")
        || url.host_str().is_none()
        || !url.username().is_empty()
        || url.password().is_some()
    {
        return Err("Only HTTP and HTTPS website addresses can be used".into());
    }
    if is_blocked_host(url.host_str().unwrap_or_default()) {
        return Err("This website address points to a local or private network".into());
    }
    Ok(url)
}

pub fn is_blocked_ip(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(ip) => {
            let octets = ip.octets();
            let first = octets[0];
            let second = octets[1];
            ip.is_private()
                || ip.is_loopback()
                || ip.is_link_local()
                || ip.is_unspecified()
                || ip.is_broadcast()
                || ip.is_multicast()
                || first == 0
                || (first == 100 && (64..=127).contains(&second))
                || (first == 192 && (octets[1] == 0 || octets[1] == 168))
                || (first == 198 && (octets[1] == 18 || octets[1] == 19 || octets[1] == 51))
                || (first == 203 && octets[1] == 0)
                || first >= 224
        }
        IpAddr::V6(ip) => {
            let octets = ip.octets();
            let mapped = octets[..10].iter().all(|byte| *byte == 0)
                && octets[10] == 0xff
                && octets[11] == 0xff;
            ip.is_loopback()
                || ip.is_unspecified()
                || ip.is_multicast()
                || (octets[0] & 0xfe) == 0xfc
                || (octets[0] == 0xfe && (octets[1] & 0xc0) == 0x80)
                || (octets[0] == 0x20
                    && octets[1] == 0x01
                    && octets[2] == 0x0d
                    && octets[3] == 0xb8)
                || (mapped
                    && is_blocked_ip(IpAddr::V4(Ipv4Addr::new(
                        octets[12], octets[13], octets[14], octets[15],
                    ))))
        }
    }
}

fn is_blocked_host(host: &str) -> bool {
    let normalized = host.trim_end_matches('.').to_ascii_lowercase();
    let normalized = normalized.trim_start_matches('[').trim_end_matches(']');
    normalized == "localhost"
        || normalized.ends_with(".localhost")
        || normalized.ends_with(".local")
        || normalized
            .parse::<IpAddr>()
            .map(is_blocked_ip)
            .unwrap_or(false)
}

fn public_socket_for(url: &Url) -> Result<Option<SocketAddr>, String> {
    let host = url.host_str().ok_or("Website address has no host")?;
    if is_blocked_host(host) {
        return Err("Local and private network addresses are blocked".into());
    }
    let port = url
        .port_or_known_default()
        .ok_or("Website address has no supported port")?;
    if let Ok(ip) = host.parse::<IpAddr>() {
        return if is_blocked_ip(ip) {
            Err("Local and private network addresses are blocked".into())
        } else {
            Ok(Some(SocketAddr::new(ip, port)))
        };
    }
    let mut addresses = (host, port)
        .to_socket_addrs()
        .map_err(|_| "Could not resolve website address".to_owned())?;
    let all = addresses.by_ref().collect::<Vec<_>>();
    if all.is_empty() || all.iter().any(|address| is_blocked_ip(address.ip())) {
        return Err("Website address resolves to a local or private network".into());
    }
    Ok(all.first().copied())
}

fn fetch_limited(initial: &Url, max_bytes: usize) -> Result<FetchResult, String> {
    let deadline = Instant::now() + Duration::from_secs(5);
    let mut current = initial.clone();
    for redirect in 0..=MAX_REDIRECTS {
        if Instant::now() >= deadline {
            return Err("Website icon lookup timed out".into());
        }
        let pinned = public_socket_for(&current)?;
        let mut builder = Client::builder()
            .no_proxy()
            .redirect(reqwest::redirect::Policy::none())
            .connect_timeout(Duration::from_secs(3))
            .timeout(deadline.saturating_duration_since(Instant::now()))
            .user_agent("Fudge Icon Fetcher/1.0");
        if let (Some(host), Some(address)) = (current.host_str(), pinned) {
            if !host.parse::<IpAddr>().is_ok() {
                builder = builder.resolve(host, address);
            }
        }
        let client = builder
            .build()
            .map_err(|_| "Could not prepare website icon request".to_owned())?;
        let response = client
            .get(current.clone())
            .send()
            .map_err(|_| "Website icon request failed".to_owned())?;
        if response.status().is_redirection() {
            if redirect == MAX_REDIRECTS {
                return Err("Website redirected too many times".into());
            }
            let location = response
                .headers()
                .get(reqwest::header::LOCATION)
                .and_then(|value| value.to_str().ok())
                .ok_or("Website redirect did not include a destination")?;
            current = current
                .join(location)
                .map_err(|_| "Website redirected to an invalid address".to_owned())?;
            validate_http_url(current.as_str())?;
            continue;
        }
        if !response.status().is_success() {
            return Err(format!(
                "Website returned HTTP {}",
                response.status().as_u16()
            ));
        }
        return read_response(response, max_bytes);
    }
    Err("Website redirected too many times".into())
}

fn read_response(response: Response, max_bytes: usize) -> Result<FetchResult, String> {
    if response
        .content_length()
        .is_some_and(|size| size > max_bytes as u64)
    {
        return Err("Website response is too large".into());
    }
    let url = response.url().clone();
    let content_type = response
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|value| value.to_str().ok())
        .unwrap_or_default()
        .to_ascii_lowercase();
    let mut bytes = Vec::new();
    response
        .take((max_bytes + 1) as u64)
        .read_to_end(&mut bytes)
        .map_err(|_| "Could not read website response".to_owned())?;
    if bytes.len() > max_bytes {
        return Err("Website response is too large".into());
    }
    Ok(FetchResult {
        url,
        content_type,
        bytes,
    })
}

pub fn score_candidate(source: &IconSource, declared_size: u32, format: &str) -> i64 {
    let size_score = i64::from(declared_size.min(1024));
    let format_score = match format.to_ascii_lowercase().as_str() {
        "svg" | "image/svg+xml" | "png" | "image/png" => 80,
        "webp" | "image/webp" => 70,
        "jpg" | "jpeg" | "image/jpeg" => 60,
        "ico" | "image/x-icon" | "image/vnd.microsoft.icon" => 20,
        _ => 0,
    };
    source.rank() + size_score + format_score
}

fn parse_size(value: &str) -> u32 {
    value
        .split_whitespace()
        .filter_map(|token| {
            if token.eq_ignore_ascii_case("any") {
                return Some(512);
            }
            let (width, height) = token.split_once('x').or_else(|| token.split_once('X'))?;
            let width = width.parse::<u32>().ok()?;
            let height = height.parse::<u32>().ok()?;
            Some(width.min(height))
        })
        .max()
        .unwrap_or(0)
}

fn html_candidates(html: &str, base: &Url) -> (Vec<Candidate>, Vec<Url>) {
    let document = Html::parse_document(html);
    let selector = Selector::parse("link[rel][href]").expect("static selector");
    let mut candidates = Vec::new();
    let mut manifests = Vec::new();
    for link in document.select(&selector) {
        let rel = link
            .value()
            .attr("rel")
            .unwrap_or_default()
            .to_ascii_lowercase();
        let href = link.value().attr("href").unwrap_or_default();
        let Ok(url) = base.join(href) else {
            continue;
        };
        if validate_http_url(url.as_str()).is_err() {
            continue;
        }
        if rel.split_whitespace().any(|part| part == "manifest") {
            manifests.push(url);
            continue;
        }
        let source = if rel
            .split_whitespace()
            .any(|part| part == "apple-touch-icon" || part == "apple-touch-icon-precomposed")
        {
            IconSource::AppleTouch
        } else if rel.split_whitespace().any(|part| part == "shortcut") {
            IconSource::ShortcutIcon
        } else if link
            .value()
            .attr("type")
            .unwrap_or_default()
            .to_ascii_lowercase()
            .contains("svg")
            || url.path().to_ascii_lowercase().ends_with(".svg")
        {
            IconSource::Svg
        } else if rel.split_whitespace().any(|part| part == "icon") {
            IconSource::HtmlIcon
        } else {
            continue;
        };
        let declared_size = parse_size(link.value().attr("sizes").unwrap_or_default());
        let declared_type = link
            .value()
            .attr("type")
            .unwrap_or_default()
            .to_ascii_lowercase();
        candidates.push(Candidate {
            url,
            source,
            declared_size,
            declared_type,
        });
    }
    (candidates, manifests)
}

fn manifest_candidates(bytes: &[u8], base: &Url) -> Vec<Candidate> {
    let Ok(value) = serde_json::from_slice::<serde_json::Value>(bytes) else {
        return Vec::new();
    };
    let Some(icons) = value.get("icons").and_then(|value| value.as_array()) else {
        return Vec::new();
    };
    icons
        .iter()
        .filter_map(|icon| {
            let purpose = icon
                .get("purpose")
                .and_then(|value| value.as_str())
                .unwrap_or("any");
            if purpose
                .split_whitespace()
                .any(|value| value.eq_ignore_ascii_case("monochrome"))
            {
                return None;
            }
            let src = icon.get("src")?.as_str()?;
            let url = base.join(src).ok()?;
            if validate_http_url(url.as_str()).is_err() {
                return None;
            }
            let sizes = icon
                .get("sizes")
                .and_then(|value| value.as_str())
                .unwrap_or_default();
            let media_type = icon
                .get("type")
                .and_then(|value| value.as_str())
                .unwrap_or_default()
                .to_ascii_lowercase();
            Some(Candidate {
                url,
                source: IconSource::Manifest,
                declared_size: parse_size(sizes),
                declared_type: media_type,
            })
        })
        .collect()
}

fn is_monochrome_icon_url(source_url: Option<&str>) -> bool {
    source_url
        .and_then(|source| Url::parse(source).ok())
        .and_then(|url| {
            url.path_segments().map(|segments| {
                segments
                    .into_iter()
                    .any(|part| part.eq_ignore_ascii_case("monochrome"))
            })
        })
        .unwrap_or(false)
}

fn candidate_format(candidate: &Candidate, content_type: &str) -> String {
    if !candidate.declared_type.is_empty() {
        return candidate.declared_type.clone();
    }
    if content_type.contains("svg") {
        return "svg".into();
    }
    if content_type.contains("png") {
        return "png".into();
    }
    if content_type.contains("webp") {
        return "webp".into();
    }
    candidate
        .url
        .path()
        .rsplit('.')
        .next()
        .unwrap_or_default()
        .to_ascii_lowercase()
}

pub fn sanitize_svg(svg: &str) -> String {
    let mut safe = svg.to_owned();
    for tag in ["script", "foreignObject", "iframe", "object", "embed"] {
        let pattern = format!(r"(?is)<{tag}\b[^>]*>.*?</{tag}\s*>");
        if let Ok(regex) = regex::Regex::new(&pattern) {
            safe = regex.replace_all(&safe, "").into_owned();
        }
    }
    for pattern in [
        r"(?is)<!DOCTYPE[^>]*>",
        r"(?is)</?(?:script|foreignObject|iframe|object|embed)\b[^>]*>",
    ] {
        if let Ok(regex) = regex::Regex::new(pattern) {
            safe = regex.replace_all(&safe, "").into_owned();
        }
    }
    if let Ok(regex) =
        regex::Regex::new(r#"(?is)\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)"#)
    {
        safe = regex.replace_all(&safe, "").into_owned();
    }
    if let Ok(regex) =
        regex::Regex::new(r#"(?is)\s+(?:xlink:)?(?:href|src)\s*=\s*(?:"[^"]*"|'[^']*')"#)
    {
        safe = regex
            .replace_all(&safe, |captures: &regex::Captures<'_>| {
                let attribute = captures
                    .get(0)
                    .map(|value| value.as_str())
                    .unwrap_or_default();
                let value = attribute
                    .split_once('=')
                    .map(|(_, value)| value.trim().trim_matches(['"', '\'']))
                    .unwrap_or_default();
                if value.starts_with('#') {
                    attribute.to_owned()
                } else {
                    String::new()
                }
            })
            .into_owned();
    }
    if let Ok(regex) = regex::Regex::new(r"(?is)@import[^;]*;|url\([^)]*\)") {
        safe = regex
            .replace_all(&safe, |captures: &regex::Captures<'_>| {
                let value = captures
                    .get(0)
                    .map(|value| value.as_str())
                    .unwrap_or_default();
                if value.to_ascii_lowercase().starts_with("url(") {
                    let reference = value[4..value.len().saturating_sub(1)]
                        .trim()
                        .trim_matches(['"', '\'']);
                    if reference.starts_with('#') {
                        value.to_owned()
                    } else {
                        String::new()
                    }
                } else {
                    String::new()
                }
            })
            .into_owned();
    }
    safe
}

fn decode_and_validate(bytes: &[u8], allow_monochrome: bool) -> Result<DynamicImage, String> {
    if bytes.len() > MAX_IMAGE_BYTES {
        return Err("Icon file is too large".into());
    }
    let is_svg = std::str::from_utf8(bytes).ok().is_some_and(|text| {
        text.trim_start().starts_with("<svg") || text.trim_start().starts_with("<?xml")
    });
    let image = if is_svg {
        let text = sanitize_svg(std::str::from_utf8(bytes).map_err(|_| "Invalid SVG icon")?);
        let options = resvg::usvg::Options::default();
        let tree = resvg::usvg::Tree::from_data_nested(text.as_bytes(), &options)
            .map_err(|_| "Could not decode SVG icon")?;
        let size = tree.size();
        let scale = (256.0 / size.width().max(size.height())).min(1.0).max(0.01);
        let width = (size.width() * scale).round().max(1.0) as u32;
        let height = (size.height() * scale).round().max(1.0) as u32;
        let mut pixmap =
            resvg::tiny_skia::Pixmap::new(width, height).ok_or("Could not allocate SVG icon")?;
        resvg::render(
            &tree,
            resvg::tiny_skia::Transform::from_scale(scale, scale),
            &mut pixmap.as_mut(),
        );
        image::load_from_memory_with_format(
            &pixmap
                .encode_png()
                .map_err(|_| "Could not render SVG icon")?,
            ImageFormat::Png,
        )
        .map_err(|_| "Could not decode SVG icon")?
    } else {
        image::load_from_memory(bytes).map_err(|_| "Could not decode icon image")?
    };
    let (width, height) = image.dimensions();
    if width < 32 || height < 32 || width > 8192 || height > 8192 {
        return Err("Icon dimensions are not usable".into());
    }
    let rgba = image.to_rgba8();
    let mut colors = HashSet::new();
    let step_x = (width / 40).max(1);
    let step_y = (height / 40).max(1);
    for y in (0..height).step_by(step_y as usize) {
        for x in (0..width).step_by(step_x as usize) {
            let pixel = rgba.get_pixel(x, y).0;
            if pixel[3] > 8 {
                colors.insert((pixel[0], pixel[1], pixel[2], pixel[3]));
            }
            if colors.len() > 1 {
                break;
            }
        }
        if colors.len() > 1 {
            break;
        }
    }
    if colors.is_empty() || (!allow_monochrome && colors.len() < 2) {
        return Err("Icon is blank or a single-color placeholder".into());
    }
    Ok(DynamicImage::ImageRgba8(rgba))
}

fn render_candidate(candidate: &Candidate) -> Result<(Vec<u8>, Url, i64), String> {
    let fetched = fetch_limited(&candidate.url, MAX_IMAGE_BYTES)?;
    let icon = decode_and_validate(&fetched.bytes, false)?;
    let (width, height) = icon.dimensions();
    let format = candidate_format(candidate, &fetched.content_type);
    let score = score_candidate(
        &candidate.source,
        candidate.declared_size.max(width.min(height)),
        &format,
    );
    let mut output = Cursor::new(Vec::new());
    icon.write_to(&mut output, ImageFormat::Png)
        .map_err(|_| "Could not encode website icon")?;
    Ok((output.into_inner(), fetched.url, score))
}

fn fallback_service_candidate(root: &Url) -> Option<Candidate> {
    let host = root.host_str()?;
    let mut url = Url::parse("https://www.google.com/s2/favicons").ok()?;
    url.set_query(Some(&format!("domain={host}&sz=128")));
    Some(Candidate {
        url,
        source: IconSource::ThirdParty,
        declared_size: 128,
        declared_type: "ico".into(),
    })
}

fn get_page_candidates(page: &FetchResult) -> Vec<Candidate> {
    let html = String::from_utf8_lossy(&page.bytes);
    let (mut candidates, manifests) = html_candidates(&html, &page.url);
    for manifest in manifests.into_iter().take(2) {
        if let Ok(response) = fetch_limited(&manifest, MAX_HTML_BYTES) {
            candidates.extend(manifest_candidates(&response.bytes, &response.url));
        }
    }
    candidates.sort_by_key(|candidate| {
        -score_candidate(
            &candidate.source,
            candidate.declared_size,
            &candidate.declared_type,
        )
    });
    candidates.dedup_by(|a, b| a.url == b.url);
    candidates.truncate(16);
    candidates
}

fn resolve_website_bytes(
    url: &Url,
    allow_third_party: bool,
) -> Result<(Vec<u8>, String, String), String> {
    let page = fetch_limited(url, MAX_HTML_BYTES).ok();
    let mut fallback_base = url.clone();
    if let Some(page) = page {
        fallback_base = page.url.clone();
        let mut best: Option<(Vec<u8>, Url, Candidate, i64)> = None;
        for candidate in get_page_candidates(&page) {
            if let Ok((bytes, final_url, score)) = render_candidate(&candidate) {
                if best
                    .as_ref()
                    .is_none_or(|(_, _, _, best_score)| score > *best_score)
                {
                    best = Some((bytes, final_url, candidate, score));
                }
            }
        }
        if let Some((bytes, final_url, candidate, _)) = best {
            return Ok((bytes, candidate.source.name().into(), final_url.to_string()));
        }
    }
    let mut root = fallback_base;
    root.set_path("/favicon.ico");
    root.set_query(None);
    root.set_fragment(None);
    let root_candidate = Candidate {
        url: root,
        source: IconSource::RootFavicon,
        declared_size: 0,
        declared_type: "ico".into(),
    };
    if let Ok((bytes, final_url, _)) = render_candidate(&root_candidate) {
        return Ok((
            bytes,
            IconSource::RootFavicon.name().into(),
            final_url.to_string(),
        ));
    }
    if allow_third_party {
        if let Some(candidate) = fallback_service_candidate(url) {
            if let Ok((bytes, final_url, _)) = render_candidate(&candidate) {
                return Ok((
                    bytes,
                    IconSource::ThirdParty.name().into(),
                    final_url.to_string(),
                ));
            }
        }
    }
    Err("Could not find a valid icon for this website".into())
}

pub fn cached_or_resolve_website(
    cache_root: &Path,
    raw_url: &str,
    named_subdomain: bool,
    allow_third_party: bool,
    refresh: bool,
    size: u32,
) -> Result<IconPayload, String> {
    let url = validate_http_url(raw_url)?;
    let key = website_key(url.as_str(), named_subdomain)?;
    let (lock, _permit) = lock_cache_key(&key);
    let _guard = lock.lock().unwrap_or_else(|e| e.into_inner());
    let cached = get_cached(cache_root, &key, size);
    let metadata = cached_metadata(cache_root, &key);
    let now = now_epoch();
    let stale = metadata.as_ref().is_none_or(|entry| {
        should_refresh_site(entry.fetched_at, now)
            || is_monochrome_icon_url(entry.source_url.as_deref())
    });
    if !refresh && !stale {
        return cached.ok_or("Cached icon files are missing".into());
    }
    if !refresh
        && metadata
            .as_ref()
            .is_some_and(|entry| !refresh_backoff_allows(entry.retry_at, now, false))
    {
        return cached.ok_or("Icon retry is waiting for backoff".into());
    }
    match resolve_website_bytes(&url, allow_third_party).and_then(|(bytes, source, source_url)| {
        let metadata = save_icon(
            cache_root,
            &key,
            &bytes,
            &source,
            Some(source_url),
            None,
            false,
        )?;
        Ok(payload_for(cache_root, &metadata, size, false))
    }) {
        Ok(payload) => Ok(payload),
        Err(error) => {
            record_failure(cache_root, &key);
            cached
                .map(|mut payload| {
                    payload.stale = true;
                    payload
                })
                .ok_or(error)
        }
    }
}

pub fn cached_or_resolve_app<F>(
    cache_root: &Path,
    app_id: &str,
    refresh: bool,
    size: u32,
    extract: F,
) -> Result<IconPayload, String>
where
    F: FnOnce() -> Result<(Vec<u8>, String, String), String>,
{
    let key = app_key(app_id);
    let (lock, _permit) = lock_cache_key(&key);
    let _guard = lock.lock().unwrap_or_else(|e| e.into_inner());
    let cached = get_cached(cache_root, &key, size);
    let old_metadata = cached_metadata(cache_root, &key);
    let now = now_epoch();
    if !refresh
        && old_metadata
            .as_ref()
            .is_some_and(|metadata| !refresh_backoff_allows(metadata.retry_at, now, false))
    {
        return cached.ok_or("Icon retry is waiting for backoff".into());
    }
    match extract().and_then(|(bytes, source, fingerprint)| {
        if !refresh
            && old_metadata.as_ref().is_some_and(|metadata| {
                !should_refresh_app(metadata.fingerprint.as_deref(), &fingerprint)
            })
        {
            return Ok(payload_for(
                cache_root,
                old_metadata.as_ref().unwrap(),
                size,
                false,
            ));
        }
        let metadata = save_icon(
            cache_root,
            &key,
            &bytes,
            &source,
            None,
            Some(fingerprint),
            true,
        )?;
        Ok(payload_for(cache_root, &metadata, size, false))
    }) {
        Ok(payload) => Ok(payload),
        Err(error) => {
            record_failure(cache_root, &key);
            cached
                .map(|mut payload| {
                    payload.stale = true;
                    payload
                })
                .ok_or(error)
        }
    }
}

fn payload_for(cache_root: &Path, metadata: &IconMetadata, size: u32, stale: bool) -> IconPayload {
    let data_url = fs::read(
        cache_path(cache_root, &metadata.key)
            .join(&metadata.generation)
            .join(format!("{}.png", supported_size(size))),
    )
    .map(|bytes| format!("data:image/png;base64,{}", super::encode_base64(&bytes)))
    .unwrap_or_default();
    IconPayload {
        data_url,
        source: metadata.source.clone(),
        fetched_at: metadata.fetched_at,
        stale,
    }
}

pub fn safe_icon_source_url(raw: &str, base: &Url) -> Option<Url> {
    let url = base.join(raw.trim()).ok()?;
    validate_http_url(url.as_str()).ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn candidate_scoring_prefers_larger_icons_and_apple_touch() {
        assert!(
            score_candidate(&IconSource::AppleTouch, 180, "png")
                > score_candidate(&IconSource::HtmlIcon, 32, "ico")
        );
        assert!(
            score_candidate(&IconSource::HtmlIcon, 256, "svg")
                > score_candidate(&IconSource::HtmlIcon, 32, "ico")
        );
        assert!(
            score_candidate(&IconSource::HtmlIcon, 128, "png")
                > score_candidate(&IconSource::HtmlIcon, 128, "ico")
        );
    }

    #[test]
    fn manifest_ignores_monochrome_icons_for_site_favicons() {
        let base = Url::parse("https://www.youtube.com/").unwrap();
        let manifest = br#"{"icons":[{"src":"/monochrome/logo_512x512.png","sizes":"512x512","type":"image/png","purpose":"monochrome"},{"src":"/s2/favicons?size=192","sizes":"192x192","type":"image/png","purpose":"any maskable"}]}"#;
        let candidates = manifest_candidates(manifest, &base);
        assert_eq!(candidates.len(), 1);
        assert!(candidates[0].url.path().contains("/s2/favicons"));
        assert!(is_monochrome_icon_url(Some(
            "https://www.gstatic.com/youtube/img/web/monochrome/logo_512x512.png"
        )));
        assert!(!is_monochrome_icon_url(Some(
            "https://www.youtube.com/s/desktop/abcdef/favicon_144x144.png"
        )));
    }

    #[test]
    fn resolves_relative_icon_urls_against_final_page() {
        let base = Url::parse("https://www.example.com/a/page.html").unwrap();
        assert_eq!(
            safe_icon_source_url("../icons/app.svg", &base)
                .unwrap()
                .as_str(),
            "https://www.example.com/icons/app.svg"
        );
        assert_eq!(
            safe_icon_source_url("/favicon.png", &base)
                .unwrap()
                .as_str(),
            "https://www.example.com/favicon.png"
        );
        assert_eq!(
            safe_icon_source_url("//cdn.example/icon.png", &base)
                .unwrap()
                .as_str(),
            "https://cdn.example/icon.png"
        );
    }

    #[test]
    fn blocks_localhost_private_and_link_local_hosts() {
        for address in [
            "http://localhost",
            "http://fudge.local",
            "http://127.0.0.1",
            "http://10.2.3.4",
            "http://172.20.0.2",
            "http://192.168.1.1",
            "http://169.254.2.1",
            "http://[::1]",
            "http://[fe80::1]",
            "http://[fd00::1]",
        ] {
            assert!(validate_http_url(address).is_err(), "{address}");
        }
        for address in ["https://example.com", "https://8.8.8.8"] {
            assert!(validate_http_url(address).is_ok(), "{address}");
        }
    }

    #[test]
    fn rejects_non_http_schemes_and_credentials() {
        assert!(validate_http_url("file:///etc/passwd").is_err());
        assert!(validate_http_url("https://user:pass@example.com").is_err());
    }

    #[test]
    fn cache_refresh_rules_use_age_and_executable_fingerprint() {
        assert!(!should_refresh_site(1_000, 1_000 + CACHE_TTL_SECS - 1));
        assert!(should_refresh_site(1_000, 1_000 + CACHE_TTL_SECS));
        assert!(!should_refresh_app(Some("v1"), "v1"));
        assert!(should_refresh_app(Some("v1"), "v2"));
        assert!(should_refresh_app(None, "v1"));
    }

    #[test]
    fn backoff_waits_unless_manually_refreshed() {
        assert!(!refresh_backoff_allows(200, 199, false));
        assert!(refresh_backoff_allows(200, 200, false));
        assert!(refresh_backoff_allows(200, 100, true));
    }

    #[test]
    fn svg_sanitizer_removes_scripts_handlers_and_external_references() {
        let input = r#"<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script><image href="https://attacker.invalid/a.png"/><path fill="url(https://attacker.invalid/x)" d="M0 0"/><path id="safe" d="M1 1"/></svg>"#;
        let safe = sanitize_svg(input);
        assert!(!safe.to_ascii_lowercase().contains("script"));
        assert!(!safe.contains("onload"));
        assert!(!safe.contains("attacker.invalid"));
        assert!(safe.contains("id=\"safe\""));
    }

    #[test]
    fn failed_refresh_never_replaces_a_good_icon_file() {
        let root = std::env::temp_dir().join(format!(
            "fudge-icon-test-{}-{}",
            std::process::id(),
            now_epoch()
        ));
        let app_id = "test.app";
        let key = app_key(app_id);
        let icon = DynamicImage::ImageRgba8(image::RgbaImage::from_fn(64, 64, |x, y| {
            if (x + y) % 2 == 0 {
                image::Rgba([240, 35, 80, 255])
            } else {
                image::Rgba([20, 80, 180, 255])
            }
        }));
        let mut encoded = Cursor::new(Vec::new());
        icon.write_to(&mut encoded, ImageFormat::Png).unwrap();
        save_icon(
            &root,
            &key,
            &encoded.into_inner(),
            "test",
            None,
            Some("v1".into()),
            false,
        )
        .unwrap();
        let original = get_cached(&root, &key, 64).unwrap().data_url;
        let result = cached_or_resolve_app(&root, app_id, true, 64, || {
            Err("simulated extraction failure".into())
        })
        .unwrap();
        assert_eq!(result.data_url, original);
        assert_eq!(cached_metadata(&root, &key).unwrap().failures, 1);
        let _ = fs::remove_dir_all(root);
    }

    #[test]
    fn site_cache_key_uses_registrable_domain_unless_subdomain_is_named() {
        assert_eq!(
            website_key("https://mail.example.co.uk/path", false).unwrap(),
            "site:example.co.uk"
        );
        assert_eq!(
            website_key("https://mail.example.co.uk/path", true).unwrap(),
            "site:mail.example.co.uk"
        );
        assert!(is_named_subdomain("mail.example.com", "Mail"));
        assert!(!is_named_subdomain("mail.example.com", "Example"));
        assert!(!is_named_subdomain("www.example.com", "example.com"));
    }

    #[test]
    fn rejects_blank_and_too_small_images() {
        let blank = DynamicImage::new_rgba8(64, 64);
        let mut bytes = Cursor::new(Vec::new());
        blank.write_to(&mut bytes, ImageFormat::Png).unwrap();
        assert!(decode_and_validate(&bytes.into_inner(), false).is_err());
        let small = DynamicImage::new_rgb8(16, 16);
        let mut bytes = Cursor::new(Vec::new());
        small.write_to(&mut bytes, ImageFormat::Png).unwrap();
        assert!(decode_and_validate(&bytes.into_inner(), false).is_err());
    }

    #[test]
    fn accepts_monochrome_app_icons_but_rejects_monochrome_site_icons() {
        let icon = DynamicImage::ImageRgba8(image::RgbaImage::from_fn(64, 64, |x, y| {
            if (24..40).contains(&x) && (24..40).contains(&y) {
                image::Rgba([255, 255, 255, 255])
            } else {
                image::Rgba([0, 0, 0, 0])
            }
        }));
        let mut bytes = Cursor::new(Vec::new());
        icon.write_to(&mut bytes, ImageFormat::Png).unwrap();
        let bytes = bytes.into_inner();

        assert!(decode_and_validate(&bytes, true).is_ok());
        assert!(decode_and_validate(&bytes, false).is_err());
    }
}
