use std::process::Command;
use std::sync::atomic::{AtomicUsize, Ordering};
use tauri::{Emitter, Manager};

static MEETING_AUDIO_SESSION: AtomicUsize = AtomicUsize::new(0);
const MEETING_AUDIO_CHUNK_SAMPLES: usize = 16_000;

#[cfg(target_os = "windows")]
fn hidden_powershell() -> Command {
    use std::os::windows::process::CommandExt;

    const CREATE_NO_WINDOW: u32 = 0x08000000;
    let mut command = Command::new("powershell");
    command.creation_flags(CREATE_NO_WINDOW);
    command
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct InstalledApp {
    id: String,
    name: String,
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct MediaPlayback {
    title: String,
    artist: String,
    artwork: Option<String>,
    source_id: String,
    app_name: String,
    is_playing: bool,
    can_play: bool,
    can_pause: bool,
    can_skip_previous: bool,
    can_skip_next: bool,
}

fn encode_base64(bytes: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut encoded = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let first = chunk[0];
        let second = *chunk.get(1).unwrap_or(&0);
        let third = *chunk.get(2).unwrap_or(&0);
        encoded.push(TABLE[(first >> 2) as usize] as char);
        encoded.push(TABLE[(((first & 0b11) << 4) | (second >> 4)) as usize] as char);
        encoded.push(if chunk.len() > 1 {
            TABLE[(((second & 0b1111) << 2) | (third >> 6)) as usize] as char
        } else {
            '='
        });
        encoded.push(if chunk.len() > 2 {
            TABLE[(third & 0b111111) as usize] as char
        } else {
            '='
        });
    }
    encoded
}

#[tauri::command]
fn get_media_playback() -> Result<Option<MediaPlayback>, String> {
    #[cfg(target_os = "windows")]
    {
        use windows::{
            Media::Control::{
                GlobalSystemMediaTransportControlsSessionManager,
                GlobalSystemMediaTransportControlsSessionPlaybackStatus,
            },
            Storage::Streams::DataReader,
            Win32::System::WinRT::{RO_INIT_MULTITHREADED, RoInitialize, RoUninitialize},
        };

        return std::thread::spawn(|| {
            let result = (|| -> windows::core::Result<Option<MediaPlayback>> {
                unsafe {
                    RoInitialize(RO_INIT_MULTITHREADED)?;
                }
                struct WinRtApartment;
                impl Drop for WinRtApartment {
                    fn drop(&mut self) {
                        unsafe {
                            RoUninitialize();
                        }
                    }
                }
                let _apartment = WinRtApartment;

                let manager =
                    GlobalSystemMediaTransportControlsSessionManager::RequestAsync()?.join()?;
                let sessions = manager.GetSessions()?;
                let current_session = manager.GetCurrentSession().ok();
                let current_is_playing = current_session
                    .as_ref()
                    .and_then(|session| session.GetPlaybackInfo().ok())
                    .and_then(|info| info.PlaybackStatus().ok())
                    .is_some_and(|status| status == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing);
                let mut selected_session = current_is_playing.then(|| current_session.clone()).flatten();
                for index in 0..sessions.Size()? {
                    if selected_session.is_some() {
                        break;
                    }
                    let session = sessions.GetAt(index)?;
                    let playback = session.GetPlaybackInfo()?;
                    if playback.PlaybackStatus()?
                        == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing {
                        selected_session = Some(session);
                        break;
                    }
                }
                let Some(session) = selected_session
                    .or(current_session)
                else {
                    return Ok(None);
                };

                let playback_info = session.GetPlaybackInfo()?;
                let controls = playback_info.Controls()?;
                let properties = session.TryGetMediaPropertiesAsync()?.join()?;
                let title = properties.Title()?.to_string_lossy();
                let artist = properties.Artist()?.to_string_lossy();
                let source_id = session.SourceAppUserModelId()?.to_string_lossy();
                let app_name = media_app_name(&source_id);
                let artwork = properties
                    .Thumbnail()
                    .ok()
                    .and_then(|reference| reference.OpenReadAsync().ok()?.join().ok())
                    .and_then(|stream| {
                        let size = stream.Size().ok()?.min(1_000_000) as u32;
                        if size == 0 {
                            return None;
                        }
                        let content_type = stream.ContentType().ok()?.to_string_lossy();
                        let input = stream.GetInputStreamAt(0).ok()?;
                        let reader = DataReader::CreateDataReader(&input).ok()?;
                        reader.LoadAsync(size).ok()?.join().ok()?;
                        let mut bytes = vec![0; size as usize];
                        reader.ReadBytes(&mut bytes).ok()?;
                        Some(format!(
                            "data:{content_type};base64,{}",
                            encode_base64(&bytes)
                        ))
                    });
                Ok(Some(MediaPlayback {
                    title,
                    artist,
                    artwork,
                    source_id,
                    app_name,
                    is_playing: playback_info.PlaybackStatus()?
                        == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing,
                    can_play: controls.IsPlayEnabled().unwrap_or(false),
                    can_pause: controls.IsPauseEnabled().unwrap_or(false),
                    can_skip_previous: controls.IsPreviousEnabled().unwrap_or(false),
                    can_skip_next: controls.IsNextEnabled().unwrap_or(false),
                }))
            })();
            result.map_err(|error| error.to_string())
        })
        .join()
        .map_err(|_| "Media playback detection stopped unexpectedly.".to_owned())?;
    }

    #[cfg(not(target_os = "windows"))]
    Ok(None)
}

fn media_app_name(source_id: &str) -> String {
    let app_id = source_id.rsplit('!').next().unwrap_or(source_id);
    let package_name = app_id.split('_').next().unwrap_or(app_id);
    let app_name = package_name
        .rsplit_once('.')
        .map(|(_, name)| name)
        .unwrap_or(package_name)
        .trim_end_matches(".exe");
    if app_name.is_empty() {
        "Media player".to_owned()
    } else {
        app_name.to_owned()
    }
}

#[tauri::command]
fn control_media_session(source_id: String, action: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use windows::Media::Control::GlobalSystemMediaTransportControlsSessionManager;
        use windows::Win32::System::WinRT::{RO_INIT_MULTITHREADED, RoInitialize, RoUninitialize};

        return std::thread::spawn(move || {
            let result = (|| -> Result<(), String> {
                unsafe { RoInitialize(RO_INIT_MULTITHREADED) }
                    .map_err(|error| error.to_string())?;
                struct WinRtApartment;
                impl Drop for WinRtApartment {
                    fn drop(&mut self) { unsafe { RoUninitialize(); } }
                }
                let _apartment = WinRtApartment;
                let manager = GlobalSystemMediaTransportControlsSessionManager::RequestAsync()
                    .map_err(|error| error.to_string())?
                    .join()
                    .map_err(|error| error.to_string())?;
                let sessions = manager.GetSessions().map_err(|error| error.to_string())?;
                let mut target = None;
                for index in 0..sessions.Size().map_err(|error| error.to_string())? {
                    let session = sessions.GetAt(index).map_err(|error| error.to_string())?;
                    if session.SourceAppUserModelId().map_err(|error| error.to_string())?.to_string_lossy() == source_id {
                        target = Some(session);
                        break;
                    }
                }
                let session = target.ok_or_else(|| "The media player is no longer active.".to_owned())?;
                let succeeded = match action.as_str() {
                    "previous" => session.TrySkipPreviousAsync()
                        .map_err(|error| error.to_string())?.join()
                        .map_err(|error| error.to_string())?,
                    "playPause" => session.TryTogglePlayPauseAsync()
                        .map_err(|error| error.to_string())?.join()
                        .map_err(|error| error.to_string())?,
                    "next" => session.TrySkipNextAsync()
                        .map_err(|error| error.to_string())?.join()
                        .map_err(|error| error.to_string())?,
                    _ => return Err("Unknown media control action.".into()),
                };
                if succeeded { Ok(()) } else { Err("The media player did not accept that control.".into()) }
            })();
            result
        })
        .join()
        .map_err(|_| "Media control request stopped unexpectedly.".to_owned())?;
    }

    #[cfg(not(target_os = "windows"))]
    Err("Media controls are currently available on Windows.".into())
}

#[tauri::command]
fn adjust_system_volume(direction: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use windows::Win32::UI::Input::KeyboardAndMouse::{
            keybd_event, KEYEVENTF_KEYUP, VK_VOLUME_DOWN, VK_VOLUME_UP,
        };

        let key = match direction.as_str() {
            "up" => VK_VOLUME_UP,
            "down" => VK_VOLUME_DOWN,
            _ => return Err("Unknown volume direction.".into()),
        };
        unsafe {
            keybd_event(key.0 as u8, 0, Default::default(), 0);
            keybd_event(key.0 as u8, 0, KEYEVENTF_KEYUP, 0);
        }
        return Ok(());
    }

    #[cfg(not(target_os = "windows"))]
    Err("System volume controls are currently available on Windows.".into())
}

#[tauri::command]
fn get_system_volume() -> Result<f32, String> {
    #[cfg(target_os = "windows")]
    {
        return std::thread::spawn(|| unsafe {
            use windows::Win32::Media::Audio::{
                eMultimedia, eRender, IMMDeviceEnumerator, MMDeviceEnumerator,
            };
            use windows::Win32::Media::Audio::Endpoints::IAudioEndpointVolume;
            use windows::Win32::System::Com::{
                CoCreateInstance, CoInitializeEx, CoUninitialize, CLSCTX_ALL,
                COINIT_MULTITHREADED,
            };

            CoInitializeEx(None, COINIT_MULTITHREADED)
                .ok()
                .map_err(|error| format!("Could not initialize audio access: {error}"))?;
            struct ComApartment;
            impl Drop for ComApartment {
                fn drop(&mut self) { unsafe { CoUninitialize(); } }
            }
            let _apartment = ComApartment;
            let enumerator: IMMDeviceEnumerator = CoCreateInstance(
                &MMDeviceEnumerator,
                None,
                CLSCTX_ALL,
            ).map_err(|error| format!("Could not find the audio device: {error}"))?;
            let device = enumerator.GetDefaultAudioEndpoint(eRender, eMultimedia)
                .map_err(|error| format!("Could not read the default audio device: {error}"))?;
            let endpoint: IAudioEndpointVolume = device.Activate(CLSCTX_ALL, None)
                .map_err(|error| format!("Could not access the default audio device: {error}"))?;
            endpoint.GetMasterVolumeLevelScalar()
                .map(|level| (level * 100.0).round())
                .map_err(|error| format!("Could not read the device volume: {error}"))
        }).join().map_err(|_| "Audio volume detection stopped unexpectedly.".to_owned())?;
    }

    #[cfg(not(target_os = "windows"))]
    Err("System volume detection is currently available on Windows.".into())
}

#[tauri::command]
fn get_battery_percentage() -> Result<Option<u8>, String> {
    #[cfg(target_os = "windows")]
    {
        use windows::Win32::System::Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS};

        let mut status = SYSTEM_POWER_STATUS::default();
        unsafe { GetSystemPowerStatus(&mut status) }
            .map_err(|error| format!("Could not read battery status: {error}"))?;
        if status.BatteryFlag == 128 || status.BatteryLifePercent > 100 {
            return Ok(None);
        }
        return Ok(Some(status.BatteryLifePercent));
    }

    #[cfg(not(target_os = "windows"))]
    Ok(None)
}

#[tauri::command]
fn get_system_brightness() -> Result<u8, String> {
    #[cfg(target_os = "windows")]
    {
        let output = hidden_powershell()
            .args([
                "-NoProfile",
                "-Command",
                "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; $brightness = Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightness -ErrorAction Stop | Select-Object -First 1 -ExpandProperty CurrentBrightness; if ($null -eq $brightness) { exit 2 }; [Console]::Write([int]$brightness)",
            ])
            .output()
            .map_err(|error| format!("Could not read display brightness: {error}"))?;
        if !output.status.success() {
            return Err("This display does not support brightness controls.".into());
        }
        return String::from_utf8_lossy(&output.stdout)
            .trim()
            .parse::<u8>()
            .map_err(|error| format!("Could not read display brightness: {error}"));
    }

    #[cfg(not(target_os = "windows"))]
    Err("Display brightness controls are currently available on Windows.".into())
}

#[tauri::command]
fn set_system_brightness(brightness: u8) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let brightness = brightness.min(100);
        let script = format!(
            "$display = Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightnessMethods -ErrorAction Stop | Select-Object -First 1; if ($null -eq $display) {{ exit 2 }}; Invoke-CimMethod -InputObject $display -MethodName WmiSetBrightness -Arguments @{{Timeout=1; Brightness={brightness}}} -ErrorAction Stop | Out-Null",
        );
        let output = hidden_powershell()
            .args(["-NoProfile", "-Command", &script])
            .output()
            .map_err(|error| format!("Could not set display brightness: {error}"))?;
        if !output.status.success() {
            return Err("This display does not support brightness controls.".into());
        }
        return Ok(());
    }

    #[cfg(not(target_os = "windows"))]
    Err("Display brightness controls are currently available on Windows.".into())
}

#[tauri::command]
fn start_meeting_audio_capture(app: tauri::AppHandle) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let session = MEETING_AUDIO_SESSION.fetch_add(1, Ordering::SeqCst) + 1;
        std::thread::spawn(move || {
            if let Err(error) = capture_meeting_audio(app.clone(), session) {
                let _ = app.emit("meeting-audio-error", error);
            }
        });
        return Ok(());
    }

    #[cfg(not(target_os = "windows"))]
    Err("Direct system-audio capture is currently available on Windows.".into())
}

#[tauri::command]
fn stop_meeting_audio_capture() {
    MEETING_AUDIO_SESSION.fetch_add(1, Ordering::SeqCst);
}

#[cfg(target_os = "windows")]
fn capture_meeting_audio(app: tauri::AppHandle, session: usize) -> Result<(), String> {
    use std::{ffi::c_void, ptr, slice, time::Duration};
    use windows::Win32::Media::Audio::{
        eMultimedia, eRender, IAudioCaptureClient, IAudioClient, IMMDeviceEnumerator,
        MMDeviceEnumerator, AUDCLNT_BUFFERFLAGS_SILENT, AUDCLNT_SHAREMODE_SHARED,
        AUDCLNT_STREAMFLAGS_LOOPBACK,
    };
    use windows::Win32::System::Com::{
        CoCreateInstance, CoInitializeEx, CoTaskMemFree, CoUninitialize, CLSCTX_ALL,
        COINIT_MULTITHREADED,
    };

    unsafe { CoInitializeEx(None, COINIT_MULTITHREADED) }
        .ok()
        .map_err(|error| format!("Could not initialize audio capture: {error}"))?;
    struct ComApartment;
    impl Drop for ComApartment { fn drop(&mut self) { unsafe { CoUninitialize(); } } }
    let _apartment = ComApartment;

    let enumerator: IMMDeviceEnumerator = unsafe {
        CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)
    }.map_err(|error| format!("Could not find the audio device: {error}"))?;
    let device = unsafe { enumerator.GetDefaultAudioEndpoint(eRender, eMultimedia) }
        .map_err(|error| format!("Could not open the default audio output: {error}"))?;
    let client: IAudioClient = unsafe { device.Activate(CLSCTX_ALL, None) }
        .map_err(|error| format!("Could not start system-audio capture: {error}"))?;
    let mix_format = unsafe { client.GetMixFormat() }
        .map_err(|error| format!("Could not read the system-audio format: {error}"))?;
    if mix_format.is_null() { return Err("The system audio device returned no audio format.".into()); }
    let format = unsafe { *mix_format };
    let channels = usize::from(format.nChannels.max(1));
    let source_rate = f64::from(format.nSamplesPerSec);
    let bits = format.wBitsPerSample;
    unsafe {
        client.Initialize(
            AUDCLNT_SHAREMODE_SHARED,
            AUDCLNT_STREAMFLAGS_LOOPBACK,
            10_000_000,
            0,
            mix_format,
            None,
        )
    }.map_err(|error| format!("Could not initialize system-audio capture: {error}"))?;
    unsafe { CoTaskMemFree(Some(mix_format as *const c_void)); }

    let capture: IAudioCaptureClient = unsafe { client.GetService() }
        .map_err(|error| format!("Could not read system audio: {error}"))?;
    unsafe { client.Start() }
        .map_err(|error| format!("Could not begin system-audio capture: {error}"))?;

    let mut next_output_frame = 0.0_f64;
    let mut source_frame = 0_u64;
    let mut chunk = Vec::with_capacity(MEETING_AUDIO_CHUNK_SAMPLES);
    let output_frame_step = source_rate / 16_000.0;
    while MEETING_AUDIO_SESSION.load(Ordering::SeqCst) == session {
        let packet_size = unsafe { capture.GetNextPacketSize() }
            .map_err(|error| format!("Could not read system audio: {error}"))?;
        if packet_size == 0 {
            std::thread::sleep(Duration::from_millis(8));
            continue;
        }

        let mut data = ptr::null_mut();
        let mut frames = 0_u32;
        let mut flags = 0_u32;
        unsafe { capture.GetBuffer(&mut data, &mut frames, &mut flags, None, None) }
            .map_err(|error| format!("Could not access system-audio samples: {error}"))?;
        let frame_count = frames as usize;
        if flags as i32 & AUDCLNT_BUFFERFLAGS_SILENT.0 == 0 && !data.is_null() {
            for frame in 0..frame_count {
                let mono = if bits == 16 {
                    let samples = unsafe { slice::from_raw_parts(data as *const i16, frame_count * channels) };
                    let start = frame * channels;
                    samples[start..start + channels].iter().map(|sample| f32::from(*sample) / 32768.0).sum::<f32>() / channels as f32
                } else if bits == 32 {
                    let samples = unsafe { slice::from_raw_parts(data as *const f32, frame_count * channels) };
                    let start = frame * channels;
                    samples[start..start + channels].iter().copied().sum::<f32>() / channels as f32
                } else {
                    unsafe { capture.ReleaseBuffer(frames) }.ok();
                    unsafe { client.Stop() }.ok();
                    return Err(format!("Unsupported system-audio format ({bits}-bit samples)."));
                };
                let current_frame = source_frame + frame as u64;
                if current_frame as f64 >= next_output_frame {
                    chunk.push(mono.clamp(-1.0, 1.0));
                    next_output_frame += output_frame_step;
                }
            }
        } else {
            let source_end = source_frame + frame_count as u64;
            while next_output_frame < source_end as f64 {
                chunk.push(0.0);
                next_output_frame += output_frame_step;
            }
        }
        source_frame += frames as u64;
        unsafe { capture.ReleaseBuffer(frames) }
            .map_err(|error| format!("Could not release captured audio: {error}"))?;

        while chunk.len() >= MEETING_AUDIO_CHUNK_SAMPLES {
            let remaining = chunk.split_off(MEETING_AUDIO_CHUNK_SAMPLES);
            let ready = std::mem::replace(&mut chunk, remaining);
            app.emit("meeting-audio-chunk", ready)
                .map_err(|error| format!("Could not send audio for transcription: {error}"))?;
        }
    }
    unsafe { client.Stop() }.ok();
    if chunk.len() >= MEETING_AUDIO_CHUNK_SAMPLES / 2 {
        app.emit("meeting-audio-chunk", chunk)
            .map_err(|error| format!("Could not send audio for transcription: {error}"))?;
    }
    Ok(())
}

#[tauri::command]
async fn set_island_bounds(
    window: tauri::WebviewWindow,
    x: f64,
    y: f64,
    width: f64,
    height: f64,
    scale_factor: f64,
) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use std::sync::{
            atomic::{AtomicBool, Ordering},
            Mutex, OnceLock,
        };
        use windows::Win32::Foundation::POINT;
        use windows::Win32::UI::WindowsAndMessaging::{
            GetCursorPos, SetWindowPos, SWP_NOACTIVATE, SWP_NOZORDER,
        };

        // Keep the WebView2 HWND at a fixed container size so expand/collapse
        // never triggers a WebView2 surface reallocation or 1-frame crop blink,
        // and without SetWindowRgn so DWM per-pixel alpha transparency stays intact.
        // A lightweight cursor hit-test toggles set_ignore_cursor_events so clicks
        // outside the active island bounds pass through to underlying windows.
        static CONTAINER_BOUNDS: Mutex<Option<(i32, i32, i32, i32)>> = Mutex::new(None);
        static ACTIVE_RECT: Mutex<(i32, i32, i32, i32)> = Mutex::new((0, 0, 0, 0));
        static HIT_TEST_STARTED: OnceLock<()> = OnceLock::new();
        const MAX_ISLAND_W: f64 = 808.0;
        const MAX_ISLAND_H: f64 = 505.0;

        let hwnd = window.hwnd().map_err(|error| error.to_string())?;
        let physical_x = (x * scale_factor).round() as i32;
        let physical_y = (y * scale_factor).round() as i32;
        let physical_width = (width * scale_factor).round() as i32;
        let physical_height = (height * scale_factor).round() as i32;

        let monitor = window
            .current_monitor()
            .map_err(|error| error.to_string())?;
        let (container_x, container_y, container_w, container_h) = if let Some(monitor) = monitor {
            let mon_x = monitor.position().x;
            let mon_y = monitor.position().y;
            let mon_w = monitor.size().width as i32;
            let mon_h = monitor.size().height as i32;
            let max_w = ((MAX_ISLAND_W * scale_factor).round() as i32)
                .max(physical_width)
                .min(mon_w);
            let max_h = ((MAX_ISLAND_H * scale_factor).round() as i32)
                .max(physical_height)
                .min(mon_h);
            let cx = mon_x + (mon_w - max_w) / 2;
            let cy = mon_y;
            (cx, cy, max_w, max_h)
        } else {
            (physical_x, physical_y, physical_width, physical_height)
        };

        {
            let mut prev_container = CONTAINER_BOUNDS.lock().unwrap();
            let next_container = (container_x, container_y, container_w, container_h);
            if *prev_container != Some(next_container) {
                unsafe {
                    SetWindowPos(
                        hwnd,
                        None,
                        container_x,
                        container_y,
                        container_w,
                        container_h,
                        SWP_NOACTIVATE | SWP_NOZORDER,
                    )
                }
                .map_err(|error| format!("Could not resize the island window: {error}"))?;
                *prev_container = Some(next_container);
            }
        }

        let rect = (
            physical_x,
            physical_y,
            physical_x + physical_width,
            physical_y + physical_height,
        );
        *ACTIVE_RECT.lock().unwrap() = rect;

        let mut pt = POINT::default();
        if unsafe { GetCursorPos(&mut pt) }.is_ok() {
            let inside = pt.x >= rect.0 && pt.x < rect.2 && pt.y >= rect.1 && pt.y < rect.3;
            let _ = window.set_ignore_cursor_events(!inside);
        }

        HIT_TEST_STARTED.get_or_init(|| {
            let win = window.clone();
            static LAST_IGNORED: AtomicBool = AtomicBool::new(false);
            std::thread::spawn(move || loop {
                std::thread::sleep(std::time::Duration::from_millis(16));
                let r = *ACTIVE_RECT.lock().unwrap();
                let mut cursor = POINT::default();
                if unsafe { GetCursorPos(&mut cursor) }.is_ok() {
                    let inside =
                        cursor.x >= r.0 && cursor.x < r.2 && cursor.y >= r.1 && cursor.y < r.3;
                    let should_ignore = !inside;
                    if LAST_IGNORED.swap(should_ignore, Ordering::Relaxed) != should_ignore {
                        let _ = win.set_ignore_cursor_events(should_ignore);
                    }
                }
            });
        });

        return Ok(());
    }

    #[cfg(not(target_os = "windows"))]
    {
        let _ = scale_factor;
        window
            .set_size(tauri::LogicalSize::new(width, height))
            .await
            .map_err(|error| error.to_string())?;
        window
            .set_position(tauri::LogicalPosition::new(x, y))
            .await
            .map_err(|error| error.to_string())?;
        Ok(())
    }
}

#[tauri::command]
fn list_installed_apps() -> Result<Vec<InstalledApp>, String> {
    #[cfg(target_os = "windows")]
    {
        let output = hidden_powershell()
      .args([
        "-NoProfile",
        "-Command",
        "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; Get-StartApps | Select-Object Name, AppID | ConvertTo-Json -Compress",
      ])
      .output()
      .map_err(|error| format!("Could not list installed apps: {error}"))?;
        if !output.status.success() {
            return Err("Windows could not list Start menu apps.".into());
        }
        let value: serde_json::Value = serde_json::from_slice(&output.stdout)
            .map_err(|error| format!("Could not read the installed app list: {error}"))?;
        let entries = value.as_array().cloned().unwrap_or_else(|| vec![value]);
        return Ok(entries
            .into_iter()
            .filter_map(|entry| {
                let name = entry.get("Name")?.as_str()?.trim();
                let id = entry.get("AppID")?.as_str()?.trim();
                (!name.is_empty() && !id.is_empty()).then(|| InstalledApp {
                    id: id.to_owned(),
                    name: name.to_owned(),
                })
            })
            .collect());
    }

    #[cfg(not(target_os = "windows"))]
    Err("Installed app discovery is currently available on Windows.".into())
}

#[tauri::command]
fn launch_installed_app(app_id: String) -> Result<String, String> {
    let app = list_installed_apps()?
        .into_iter()
        .find(|app| app.id == app_id)
        .ok_or_else(|| "That app is not in the installed app list.".to_owned())?;

    #[cfg(target_os = "windows")]
    {
        return Command::new("explorer.exe")
            .arg(format!("shell:AppsFolder\\{}", app.id))
            .spawn()
            .map(|_| format!("Opening {}.", app.name))
            .map_err(|error| format!("Could not open {}: {error}", app.name));
    }

    #[cfg(not(target_os = "windows"))]
    {
        Err("Opening installed apps is currently available on Windows.".into())
    }
}

#[tauri::command]
fn close_installed_app(app_id: String) -> Result<String, String> {
    let app = list_installed_apps()?
        .into_iter()
        .find(|app| app.id == app_id)
        .ok_or_else(|| "That app is not in the installed app list.".to_owned())?;

    #[cfg(target_os = "windows")]
    {
        let encoded_name = encode_base64(app.name.as_bytes());
        let script = format!(
            r#"
$appName = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('{encoded_name}'))
function Normalize([string]$value) {{ [regex]::Replace($value.ToLowerInvariant(), '[^\p{{L}}\p{{N}}]', '') }}
$target = Normalize $appName
$terms = [regex]::Split($appName, '[^\p{{L}}\p{{N}}]+') | Where-Object {{ (Normalize $_).Length -ge 4 }}
$processes = @(Get-Process -ErrorAction SilentlyContinue | Where-Object {{
    if ($_.MainWindowHandle -eq 0) {{ return $false }}
    $procName = Normalize $_.ProcessName
    $title = Normalize $_.MainWindowTitle
    $candidate = $procName -eq $target -or ($procName.Length -ge 4 -and $target.Contains($procName)) -or ($target.Length -ge 4 -and $procName.Contains($target)) -or ($target.Length -ge 4 -and $title.Contains($target))
    foreach ($term in $terms) {{
        $token = Normalize $term
        if ($procName.Contains($token) -or $title.Contains($token)) {{ $candidate = $true }}
    }}
    return $candidate
}})
if ($processes.Count -eq 0) {{ Write-Error 'No open window matched this app.'; exit 2 }}
$closed = @()
foreach ($process in $processes) {{ if ($process.CloseMainWindow()) {{ $closed += $process.ProcessName }} }}
if ($closed.Count -eq 0) {{ Write-Error 'Windows could not close a matching app window.'; exit 3 }}
Write-Output ("Close request sent to {{0}}." -f ($closed -join ', '))
"#
        );
        let encoded_script = encode_base64(
            &script
                .encode_utf16()
                .flat_map(u16::to_le_bytes)
                .collect::<Vec<_>>(),
        );

        let output = hidden_powershell()
            .args([
                "-NoProfile",
                "-NonInteractive",
                "-EncodedCommand",
                &encoded_script,
            ])
            .output()
            .map_err(|error| format!("Could not request {} to close: {error}", app.name))?;
        if !output.status.success() {
            if output.status.code() == Some(2) {
                return Ok(format!("{} is already closed.", app.name));
            }
            let detail = String::from_utf8_lossy(&output.stderr).trim().to_owned();
            return Err(if detail.is_empty() {
                format!("I couldn't find {} running with an open window.", app.name)
            } else {
                detail
            });
        }
        return Ok(String::from_utf8_lossy(&output.stdout).trim().to_owned());
    }

    #[cfg(not(target_os = "windows"))]
    {
        Err("Closing installed apps is currently available on Windows.".into())
    }
}

#[tauri::command]
async fn open_settings(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("settings") {
        window.show().map_err(|error| error.to_string())?;
        window.set_focus().map_err(|error| error.to_string())?;
        return Ok(());
    }

    let url = if cfg!(debug_assertions) {
        tauri::WebviewUrl::External(
            "http://localhost:3000/settings"
                .parse::<tauri::Url>()
                .map_err(|error| error.to_string())?,
        )
    } else {
        tauri::WebviewUrl::App("settings.html".into())
    };

    tauri::WebviewWindowBuilder::new(&app, "settings", url)
        .title("Fudge Settings")
        .inner_size(1040.0, 760.0)
        .min_inner_size(820.0, 600.0)
        .center()
        .build()
        .map(|_| ())
        .map_err(|error| error.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_autostart::Builder::new().build())
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                window.set_always_on_top(true)?;

                if std::env::var_os("FUDGE_WEBVIEW_DEVTOOLS").is_some() {
                    window.open_devtools();
                }
            }
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            } else {
                use tauri_plugin_autostart::ManagerExt;

                // Register the installed app in the operating system's startup list.
                app.autolaunch().enable()?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list_installed_apps,
            launch_installed_app,
            close_installed_app,
            get_media_playback,
            control_media_session,
            adjust_system_volume,
            get_system_volume,
            get_battery_percentage,
            get_system_brightness,
            set_system_brightness,
            start_meeting_audio_capture,
            stop_meeting_audio_capture,
            set_island_bounds,
            open_settings
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
