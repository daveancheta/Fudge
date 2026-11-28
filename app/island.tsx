"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow, primaryMonitor, LogicalSize, LogicalPosition } from "@tauri-apps/api/window";
import { ArrowUp, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFudgeSettings } from "@/lib/use-fudge-settings";
import { useChatHistory } from "@/lib/use-chat-history";

const COLLAPSED = { w: 176, h: 34 };
const PLAYING = { w: 260, h: 40 };
const CLASSIC_WINDOW = { w: 206, h: 36 };
const CLASSIC_PLAYING_WINDOW = { w: 316, h: 40 };
const EXPANDED = { w: 560, h: 360 };
const CLASSIC_EXPANDED_WINDOW = { w: 632, h: 360 };
const FLOATING_TOP_GAP = 5;
const SCREEN_GAP = 8;
type InstalledApp = { id: string; name: string };
type MediaPlayback = {
  title: string; artist: string; artwork: string | null; sourceId: string; appName: string;
  isPlaying: boolean; canPlay: boolean; canPause: boolean; canSkipPrevious: boolean; canSkipNext: boolean;
};
async function placeWindow(w: number, h: number, style: "classic" | "floating") {
  const win = getCurrentWindow();
  const monitor = await primaryMonitor();
  if (!monitor) return;
  const scale = monitor.scaleFactor;
  const screenW = monitor.size.width / scale;
  const screenH = monitor.size.height / scale;
  const screenLeft = monitor.position.x / scale;
  const screenTop = monitor.position.y / scale;
  const maxX = screenLeft + screenW - w - SCREEN_GAP;
  const minY = screenTop + (style === "floating" ? FLOATING_TOP_GAP : 0);
  const maxY = screenTop + screenH - h - SCREEN_GAP;
  const desiredX = screenLeft + (screenW - w) / 2;
  const desiredY = minY;
  await win.setSize(new LogicalSize(w, h));
  await win.setPosition(new LogicalPosition(
    Math.max(screenLeft + SCREEN_GAP, Math.min(maxX, desiredX)),
    Math.max(minY, Math.min(maxY, desiredY)),
  ));
}

export default function Island() {
  const { settings } = useFudgeSettings();
  const [expanded, setExpanded] = useState(false);
  const [message, setMessage] = useState("");
  const [installedApps, setInstalledApps] = useState<InstalledApp[]>([]);
  const [mediaPlayback, setMediaPlayback] = useState<MediaPlayback | null>(null);
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [thinking, setThinking] = useState(false);
  const [focusStartedAt, setFocusStartedAt] = useState<number | null>(null);
  const [focusElapsedSeconds, setFocusElapsedSeconds] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const styleTransitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expandedRef = useRef(false);
  const previousIslandStyle = useRef(settings.islandStyle);
  const [styleTransitioning, setStyleTransitioning] = useState(false);
  const chatListRef = useRef<HTMLOListElement>(null);
  const { messages, addMessage } = useChatHistory();
  const floating = settings.islandStyle === "floating";
  const expandedSize = EXPANDED;
  const expandedWindowSize = floating ? expandedSize : CLASSIC_EXPANDED_WINDOW;
  const compactWindowSize = floating ? (mediaPlayback ? PLAYING : COLLAPSED) : mediaPlayback ? CLASSIC_PLAYING_WINDOW : CLASSIC_WINDOW;
  const waveColor = mediaPlayback && settings.randomWaveColor
    ? `hsl(${trackHue(`${mediaPlayback.title}:${mediaPlayback.artist}`)} 90% 65%)`
    : settings.waveColor;

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const reply = useCallback((text: string) => {
    addMessage(text, "assistant");
    if (settings.voiceFeedback && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
  }, [addMessage, settings.voiceFeedback]);

  useEffect(() => {
    const win = getCurrentWindow();
    let disposed = false;
    void (async () => {
      try { await placeWindow(compactWindowSize.w, compactWindowSize.h, settings.islandStyle); }
      finally { if (!disposed) await win.show(); }
    })();
    invoke<InstalledApp[]>("list_installed_apps").then(setInstalledApps).catch(() => setInstalledApps([]));
    return () => { disposed = true; };
  }, []);

  useEffect(() => {
    if (previousIslandStyle.current === settings.islandStyle) return;
    previousIslandStyle.current = settings.islandStyle;
    setStyleTransitioning(true);
    if (styleTransitionTimer.current) clearTimeout(styleTransitionTimer.current);
    styleTransitionTimer.current = setTimeout(() => setStyleTransitioning(false), 420);
    return () => { if (styleTransitionTimer.current) clearTimeout(styleTransitionTimer.current); };
  }, [settings.islandStyle]);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const next = await invoke<MediaPlayback | null>("get_media_playback");
        if (active) setMediaPlayback((current) => JSON.stringify(current) === JSON.stringify(next) ? current : next);
      } catch { if (active) setMediaPlayback(null); }
    };
    void refresh();
    const interval = setInterval(refresh, 2500);
    return () => { active = false; clearInterval(interval); };
  }, []);

  useEffect(() => {
    if (expanded && chatListRef.current) chatListRef.current.scrollTo({ top: chatListRef.current.scrollHeight, behavior: "smooth" });
  }, [expanded, messages, thinking]);

  useEffect(() => {
    if (focusStartedAt === null) { setFocusElapsedSeconds(0); return; }
    const update = () => setFocusElapsedSeconds(Math.floor((Date.now() - focusStartedAt) / 1000));
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [focusStartedAt]);

  useEffect(() => {
    const size = expandedRef.current ? expandedWindowSize : compactWindowSize;
    void placeWindow(size.w, size.h, settings.islandStyle);
  }, [compactWindowSize.w, compactWindowSize.h, expandedWindowSize.w, expandedWindowSize.h, settings.islandStyle]);

  const expand = async () => {
    if (timer.current) clearTimeout(timer.current);
    expandedRef.current = true;
    setExpanded(true);
    await placeWindow(expandedWindowSize.w, expandedWindowSize.h, settings.islandStyle);
  };
  const collapse = () => {
    setExpanded(false);
    timer.current = setTimeout(() => {
      expandedRef.current = false;
      const size = compactWindowSize;
      void placeWindow(size.w, size.h, settings.islandStyle);
    }, 450);
  };

  const controlMedia = async (action: "previous" | "playPause" | "next") => {
    if (!mediaPlayback) return;
    try {
      await invoke("control_media_session", { sourceId: mediaPlayback.sourceId, action });
      setMediaPlayback(await invoke<MediaPlayback | null>("get_media_playback"));
    } catch (error) { console.error("Could not control media playback:", error); }
  };

  const executeCommand = async (text: string) => {
    const value = text.trim();
    if (/^(?:please\s+)?(?:start|activate|enable|turn on)\s+(?:the\s+)?focus(?:\s+mode)?(?:\s+(?:for|on)\s+.+?)?[.!?]*$/i.test(value)
      || /^focus mode(?:\s+(?:for|on)\s+.+?)?[.!?]*$/i.test(value)) {
      if (focusStartedAt !== null) reply("Focus timer is already running. Say ‘stop focus mode’ to end it.");
      else { setFocusStartedAt(Date.now()); reply("Focus timer started. Say ‘stop focus mode’ when you’re done."); }
      return;
    }
    if (/^(?:please\s+)?(?:stop|end|disable|turn off)\s+(?:the\s+)?focus(?:\s+mode)?[.!?]*$/i.test(value)) {
      setFocusStartedAt(null);
      reply("Focus timer stopped.");
      return;
    }
    if (/^(?:please\s+)?(?:open|show|launch)\s+fudge\s+settings[.!?]*$/i.test(value)) {
      try { await invoke("open_settings"); reply("Opening Fudge settings."); }
      catch (error) { reply(String(error)); }
      return;
    }
    if (/^(?:what|which|list)\s+(?:apps|applications)(?:\s+can\s+you\s+open)?[?!.]*$/i.test(value)) {
      reply(installedApps.length ? `Installed apps: ${installedApps.slice(0, 20).map((app) => app.name).join(", ")}.` : "I couldn’t load the installed app list.");
      return;
    }
    const close = value.match(/^(?:please\s+)?(?:close|quit|exit|stop)\s+(?:the\s+)?(.+?)[.!?]*$/i);
    const open = value.match(/^(?:please\s+)?(?:open|launch|start)\s+(?:the\s+)?(.+?)[.!?]*$/i);
    const action = close ? "close" : open ? "open" : null;
    const name = (close ?? open)?.[1];
    if (action && name) {
      const normalize = (input: string) => input.toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      const matches = installedApps.filter((app) => normalize(app.name).includes(normalize(name)));
      if (matches.length !== 1) {
        reply(matches.length ? `Several apps match: ${matches.slice(0, 5).map((app) => app.name).join(", ")}.` : `I couldn’t find an installed app named “${name}”.`);
      } else {
        reply(`${action === "open" ? "Opening" : "Closing"} ${matches[0].name}…`);
        try { await invoke(action === "open" ? "launch_installed_app" : "close_installed_app", { appId: matches[0].id }); }
        catch (error) { reply(String(error)); }
      }
      return;
    }
    reply("I work offline. I can start or stop a focus timer, list installed apps, open or close an app, open settings, and control the music shown above.");
  };

  const sendMessage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = message.trim();
    if (!value) return;
    addMessage(value, "user");
    setMessage("");
    setThinking(true);
    try { await executeCommand(value); }
    finally { setThinking(false); }
  };

  const compactSize = compactWindowSize;
  return (
    <main className="flex h-screen w-screen justify-center bg-transparent">
      <section aria-label={expanded ? "Dynamic Island" : "Expand Dynamic Island"} role={expanded ? "region" : "button"} tabIndex={expanded ? undefined : 0} onMouseEnter={() => { if (!expanded) void expand(); }} onMouseLeave={() => { if (expanded) collapse(); }} onClick={!expanded && !mediaPlayback ? () => void expand() : undefined} onKeyDown={!expanded ? (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); void expand(); } } : undefined}
        className={`relative top-0 flex shrink-0 flex-col select-none ${floating ? "overflow-hidden" : "overflow-visible"} border-0 text-white ${expanded ? "" : "cursor-pointer"} ${styleTransitioning ? "island-style-transition" : ""} ${!floating ? "[--f:24px] before:content-[''] before:absolute before:top-0 before:right-full before:w-[var(--f)] before:h-[var(--f)] before:pointer-events-none before:bg-[radial-gradient(circle_at_0_100%,transparent_calc(var(--f)_-_.5px),#050505_var(--f))] after:content-[''] after:absolute after:top-0 after:left-full after:w-[var(--f)] after:h-[var(--f)] after:pointer-events-none after:bg-[radial-gradient(circle_at_100%_100%,transparent_calc(var(--f)_-_.5px),#050505_var(--f))]" : ""}`}
        style={{ width: expanded ? expandedSize.w : floating ? compactSize.w : mediaPlayback ? CLASSIC_PLAYING_WINDOW.w : 150, height: expanded ? expandedSize.h : floating ? compactSize.h : mediaPlayback ? CLASSIC_PLAYING_WINDOW.h : CLASSIC_WINDOW.h, borderRadius: expanded ? (floating ? 28 : "0 0 28px 28px") : floating ? 9999 : "0 0 16px 16px",
          backgroundColor: "#050505",
          boxShadow: "none",
          backdropFilter: "none",
          WebkitBackdropFilter: "none",
          transition: "width 420ms cubic-bezier(0.22,1,0.36,1), height 420ms cubic-bezier(0.22,1,0.36,1), border-radius 420ms cubic-bezier(0.22,1,0.36,1), box-shadow 240ms ease" }}>
        {expanded ? <div className="island-expanded-content flex h-full w-full flex-col">
          <header className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
            <div className="flex items-center gap-3"><img src="/icon.svg" alt="" width="32" height="32" className="size-8 rounded-[9px]" /><span className="text-[11px] font-semibold text-white/90">Fudge</span>
              {focusStartedAt !== null && <span aria-label={`Focus time ${formatFocusTime(focusElapsedSeconds)}`} className="flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.08] px-2 py-1 font-mono text-[10px] tabular-nums text-white/85"><span className="size-1.5 rounded-full bg-white" /><span className="font-sans text-[9px] font-semibold tracking-wide text-white/70">FOCUS</span>{formatFocusTime(focusElapsedSeconds)}</span>}
            </div>
          </header>
          {mediaPlayback && <div className="mx-3 mt-2 flex min-w-0 items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.04] px-2 py-1.5">
            <span className="relative size-8 shrink-0 rounded-lg bg-white/10 bg-cover bg-center" style={mediaPlayback.artwork ? { backgroundImage: `url(${mediaPlayback.artwork})` } : undefined} />
            <span className="flex min-w-0 flex-col"><span className="truncate text-[11px] font-medium text-white/90">{mediaPlayback.title}</span><span className="truncate text-[10px] text-white/50">{mediaPlayback.artist} · {mediaPlayback.appName}</span></span>
            <div className="ml-auto flex shrink-0 items-center gap-0.5"><MediaControlButton label="Previous track" disabled={!mediaPlayback.canSkipPrevious} onClick={() => void controlMedia("previous")}><SkipBack className="size-3" /></MediaControlButton><MediaControlButton label={mediaPlayback.isPlaying ? "Pause playback" : "Resume playback"} disabled={mediaPlayback.isPlaying ? !mediaPlayback.canPause : !mediaPlayback.canPlay} onClick={() => void controlMedia("playPause")}>{mediaPlayback.isPlaying ? <Pause className="size-3" /> : <Play className="size-3" />}</MediaControlButton><MediaControlButton label="Next track" disabled={!mediaPlayback.canSkipNext} onClick={() => void controlMedia("next")}><SkipForward className="size-3" /></MediaControlButton></div>
            <span aria-hidden="true" className="flex h-5 shrink-0 items-center gap-[2px] px-1">{["h-2", "h-4", "h-2.5", "h-5", "h-3", "h-4"].map((height, index) => <span key={index} className={`${mediaPlayback.isPlaying && settings.animateWave ? "music-bar" : "music-bar-still"} w-[3px] rounded-full ${height}`} style={{ backgroundColor: waveColor, animationDelay: `${index * 90}ms`, animationDuration: `${560 + (index % 3) * 130}ms` }} />)}</span>
          </div>}
          <ol ref={chatListRef} aria-live="polite" className="scrollable-div flex min-h-0 flex-1 list-none flex-col gap-3 overflow-y-auto px-5 py-4 text-xs">
            <li className="flex max-w-[92%] items-end self-start"><div className="rounded-2xl rounded-bl-md border border-white/[0.08] bg-[#151515] px-3.5 py-3 text-[11px] leading-[1.65] text-white/70"><p className="mb-1.5 text-[15px] font-medium text-white/90">Your offline companion</p>Start a focus timer or use local shortcuts such as <span className="text-white/90">“open Notepad”</span>. No account, AI service, or cloud connection is used.</div></li>
            {messages.map((item, index) => <li key={`${index}-${item.text}`} className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[11px] leading-[1.6] ${item.from === "user" ? "self-end rounded-br-md bg-white text-black" : "self-start rounded-bl-md border border-white/[0.08] bg-[#151515] text-white/85"}`}>{item.text}</li>)}
            {thinking && <li role="status" className="max-w-[86%] self-start rounded-2xl rounded-bl-md border border-white/[0.08] bg-[#151515] px-3.5 py-2.5 text-[11px] text-white/50">Working…</li>}
          </ol>
          <form onSubmit={sendMessage} className="shrink-0 border-t border-white/[0.08] px-4 pb-3.5 pt-3"><div className="flex items-center gap-2 rounded-xl border border-white/[0.12] bg-black p-1.5 pl-3.5 focus-within:border-white/40">
            <Input aria-label="Local command" value={message} onChange={(event) => setMessage(event.target.value)} onFocus={() => { if (timer.current) clearTimeout(timer.current); }} placeholder="Enter a local command" className="h-8 min-w-0 flex-1 cursor-text select-text border-0 bg-transparent px-0 text-[11px] text-white placeholder:text-white/30 shadow-none focus-visible:ring-0" />
            <Button type="submit" disabled={!message.trim()} size="icon-sm" aria-label="Run command" className="size-8 rounded-lg bg-white text-black shadow-none hover:bg-white/85 disabled:bg-white/[0.07] disabled:text-white/25"><ArrowUp className="size-4" /></Button>
          </div><p className="mt-2 text-center text-[9px] text-white/25">“start focus mode” · “open [app name]” · “list apps”</p></form>
        </div> : mediaPlayback ? <p aria-label={`Now playing ${mediaPlayback.title} by ${mediaPlayback.artist} in ${mediaPlayback.appName}`} onClick={() => void expand()} className="island-compact-content flex h-full cursor-pointer items-center gap-2 px-3">
          <time className="shrink-0 font-mono text-[10px] font-medium tabular-nums text-white/75">{formatClockTime(currentTime)}</time>
          <span className="flex min-w-0 flex-1 items-center justify-center gap-2"><span aria-hidden="true" className="flex h-5 shrink-0 items-center gap-[2px]">{["h-2", "h-4", "h-2.5", "h-5", "h-3", "h-4"].map((height, index) => <span key={index} className={`${mediaPlayback.isPlaying && settings.animateWave ? "music-bar" : "music-bar-still"} w-[3px] rounded-full ${height}`} style={{ backgroundColor: waveColor, animationDelay: `${index * 90}ms` }} />)}</span><span className="flex min-w-0 flex-col text-left"><span className="truncate text-[10px] font-medium text-white/90">{limitText(mediaPlayback.title, 14)}</span><span className="truncate text-[9px] text-white/45">{limitText(mediaPlayback.artist, 14)} · {mediaPlayback.appName}</span></span></span>
          <span className="relative size-8 shrink-0 rounded-full bg-white/10 bg-cover bg-center" style={mediaPlayback.artwork ? { backgroundImage: `url(${mediaPlayback.artwork})` } : undefined} />
          <IslandFace />
        </p> : <div className="island-compact-content flex h-full w-full items-center justify-between px-3">
          <time className="font-mono text-[10px] font-medium tabular-nums text-white/75">{formatClockTime(currentTime)}</time>
          <IslandFace />
        </div>}
        {expanded && <button type="button" aria-label="Collapse Dynamic Island" title="Collapse" onClick={collapse} onContextMenu={(event) => event.preventDefault()} className="absolute z-20 flex size-6 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/60" style={{ left: 520, top: 8 }}><span aria-hidden="true" className="size-2 rounded-full bg-white" /></button>}
      </section>
    </main>
  );
}

function MediaControlButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return <Button type="button" variant="ghost" size="icon-xs" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="size-6 rounded-md text-white/65 hover:bg-white/10 hover:text-white disabled:text-white/20">{children}</Button>;
}
function IslandFace() {
  return <span aria-label="Fudge bot face" className="flex shrink-0 flex-col items-center justify-center gap-[3px]">
    <span aria-hidden="true" className="flex items-center gap-[9px]"><span className="size-[3px] rounded-full bg-white/90" /><span className="size-[3px] rounded-full bg-white/90" /></span>
    <span aria-hidden="true" className="flex h-[9px] items-center gap-[2px]">{[3, 5, 8, 6, 4].map((height, index) => <span key={index} className="music-bar-still w-[2px] rounded-full bg-white/85" style={{ height }} />)}</span>
  </span>;
}
function trackHue(value: string) { let hash = 0; for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0; return hash % 360; }
function formatClockTime(date: Date) { return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }
function formatFocusTime(totalSeconds: number) { const hours = Math.floor(totalSeconds / 3600); const minutes = Math.floor((totalSeconds % 3600) / 60); const seconds = totalSeconds % 60; const clock = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`; return hours ? `${String(hours).padStart(2, "0")}:${clock}` : clock; }
function limitText(value: string, maxLength: number) { return value.length > maxLength ? `${value.slice(0, maxLength)}…` : value; }
