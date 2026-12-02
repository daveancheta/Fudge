"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { runIconTask } from "@/lib/icon-task-queue";

type ShortcutKind = "app" | "site";
type IconPayload = { dataUrl: string; source: string; fetchedAt: number; stale: boolean };

export function ShortcutItemIcon({ kind, target, name, allowThirdParty, refreshToken = 0, loadWhenVisible = false }: {
  kind: ShortcutKind;
  target: string;
  name: string;
  allowThirdParty: boolean;
  refreshToken?: number;
  loadWhenVisible?: boolean;
}) {
  const [icon, setIcon] = useState<IconPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const [hasLoadedIcon, setHasLoadedIcon] = useState(false);
  const previousRefreshToken = useRef(refreshToken);
  const live = useRef(true);
  const iconRef = useRef<HTMLSpanElement | null>(null);
  const [isVisible, setIsVisible] = useState(!loadWhenVisible);

  const resolve = useCallback(async (refresh = false) => {
    if (!isTauri()) { setLoading(false); return; }
    setLoading(true);
    setImageFailed(false);
    try {
      const result = await runIconTask(() => kind === "app"
        ? invoke<IconPayload>("resolve_app_icon", { appId: target, refresh, size: 64 })
        : invoke<IconPayload>("resolve_website_icon", { url: target, name, allowThirdParty, refresh, size: 64 }));
      if (live.current && result.dataUrl) { setIcon(result); setAttempt(0); }
    } catch {
      if (live.current) setAttempt((current) => Math.min(current + 1, 10));
    } finally { if (live.current) setLoading(false); }
  }, [allowThirdParty, kind, name, target]);

  useEffect(() => {
    if (!loadWhenVisible || isVisible || !iconRef.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "48px" });
    observer.observe(iconRef.current);
    return () => observer.disconnect();
  }, [isVisible, loadWhenVisible]);

  useEffect(() => {
    if (!isVisible) return;
    let cancelled = false;
    live.current = true;
    if (!isTauri()) { setLoading(false); return; }
    const forceRefresh = refreshToken !== previousRefreshToken.current && refreshToken > 0;
    previousRefreshToken.current = refreshToken;
    void invoke<IconPayload | null>("get_cached_item_icon", { kind, target, name, size: 64 })
      .then((cached) => { if (!cancelled && cached?.dataUrl) setIcon(cached); })
      .catch(() => undefined)
      .finally(() => { if (!cancelled) void resolve(forceRefresh); });
    return () => { cancelled = true; live.current = false; };
  }, [allowThirdParty, isVisible, kind, name, refreshToken, resolve, target]);

  useEffect(() => {
    if (!attempt) return;
    const delay = Math.min(60_000 * 2 ** (attempt - 1), 24 * 60 * 60 * 1000);
    const timer = window.setTimeout(() => void resolve(), delay);
    const retryWhenOnline = () => void resolve(true);
    window.addEventListener("online", retryWhenOnline);
    return () => { window.clearTimeout(timer); window.removeEventListener("online", retryWhenOnline); };
  }, [attempt, resolve]);

  const showFallback = !icon || imageFailed;
  return <span ref={iconRef} aria-label={`${name} icon${loading ? " loading" : ""}`} className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-[9px]" style={{ backgroundColor: "color-mix(in srgb, var(--fg) 8%, var(--bg))" }}>
    {showFallback && <span aria-hidden="true" className="grid size-full place-items-center text-[13px] font-semibold" style={{ color: "var(--fg)", backgroundColor: "color-mix(in srgb, var(--ac) 18%, var(--bg))" }}>{loading ? <span className="size-3 rounded-sm icon-skeleton" style={{ backgroundColor: "color-mix(in srgb, var(--fg) 18%, var(--bg))" }} /> : (name.trim()[0] || "?").toLocaleUpperCase()}</span>}
    {icon && !imageFailed && <img src={icon.dataUrl} alt="" draggable={false} onLoad={() => { setHasLoadedIcon(true); setLoading(false); }} onError={() => { setImageFailed(true); setLoading(false); setAttempt((current) => Math.min(current + 1, 10)); }} className="absolute inset-0 size-full object-contain p-0.5 opacity-0 transition-opacity duration-200 data-[loaded=true]:opacity-100" data-loaded={hasLoadedIcon ? "true" : undefined} />}
  </span>;
}
