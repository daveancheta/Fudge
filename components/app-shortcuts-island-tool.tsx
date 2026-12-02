"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { useRouter } from "next/navigation";
import { AppWindow, ArrowDownAZ, GripVertical, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { ShortcutItemIcon } from "@/components/shortcut-item-icon";

type InstalledApp = { id: string; name: string };
type Shortcut = { id: string; kind: "app" | "site"; name: string; target: string; icon?: string };
type ShortcutKind = Shortcut["kind"];

const STORAGE_KEY = "fudge-app-shortcuts";

export function AppShortcutsIslandTool({ installedApps, allowThirdPartyFaviconFallback }: { installedApps: InstalledApp[]; allowThirdPartyFaviconFallback: boolean }) {
  const router = useRouter();
  const [shortcuts, setShortcuts] = useState<Shortcut[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<ShortcutKind>("app");
  const [query, setQuery] = useState("");
  const [selectedApp, setSelectedApp] = useState<InstalledApp | null>(null);
  const [siteName, setSiteName] = useState("");
  const [siteUrl, setSiteUrl] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [draggedShortcutId, setDraggedShortcutId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const pointerDrag = useRef<{ pointerId: number; id: string; startX: number; startY: number; started: boolean; targetId: string | null } | null>(null);
  const [refreshTokens, setRefreshTokens] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]") as unknown;
      if (Array.isArray(saved)) {
        setShortcuts(saved.filter((item): item is Shortcut => !!item && typeof item === "object"
          && typeof item.id === "string" && (item.kind === "app" || item.kind === "site")
          && typeof item.name === "string" && typeof item.target === "string"
          && (item.icon === undefined || typeof item.icon === "string")));
      }
    } catch { /* Ignore invalid local shortcut data. */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(shortcuts)); }
    catch { setError("Shortcut storage is full. Remove a shortcut and try again."); }
  }, [loaded, shortcuts]);

  const matchingApps = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return installedApps.filter((app) => !shortcuts.some((shortcut) => shortcut.kind === "app" && shortcut.target === app.id)
      && (!normalized || app.name.toLocaleLowerCase().includes(normalized)));
  }, [installedApps, query, shortcuts]);

  const resetForm = () => {
    setAdding(false);
    setSelectedApp(null);
    setQuery("");
    setSiteName("");
    setSiteUrl("");
    setError("");
  };

  const moveShortcut = (id: string, offset: number) => {
    setShortcuts((current) => {
      const sourceIndex = current.findIndex((shortcut) => shortcut.id === id);
      const targetIndex = sourceIndex + offset;
      if (sourceIndex < 0 || targetIndex < 0 || targetIndex >= current.length) return current;
      const next = current.slice();
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const reorderShortcut = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setShortcuts((current) => {
      const sourceIndex = current.findIndex((shortcut) => shortcut.id === sourceId);
      const targetIndex = current.findIndex((shortcut) => shortcut.id === targetId);
      if (sourceIndex < 0 || targetIndex < 0) return current;
      const next = current.slice();
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(targetIndex + (sourceIndex < targetIndex ? 1 : 0), 0, moved);
      return next;
    });
  };

  const sortShortcutsAlphabetically = () => {
    setShortcuts((current) => current.slice().sort((first, second) => first.name.localeCompare(second.name, undefined, { sensitivity: "base" })));
  };

  const saveShortcut = async () => {
    setError("");
    if (kind === "app") {
      if (!selectedApp) { setError("Choose an installed app first."); return; }
      setSaving(true);
      setShortcuts((current) => [...current, { id: crypto.randomUUID(), kind, name: selectedApp.name, target: selectedApp.id }]);
    } else {
      const trimmedUrl = siteUrl.trim();
      let parsed: URL;
      try { parsed = new URL(trimmedUrl); } catch { setError("Enter a valid website address."); return; }
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") { setError("Use a website address that starts with http:// or https://."); return; }
      const name = siteName.trim() || parsed.hostname.replace(/^www\./, "");
      setShortcuts((current) => [...current, { id: crypto.randomUUID(), kind, name, target: parsed.href }]);
    }
    resetForm();
    setSaving(false);
  };

  const openShortcut = async (shortcut: Shortcut) => {
    setBusyId(shortcut.id);
    setError("");
    try {
      if (shortcut.kind === "app") await invoke("launch_installed_app", { appId: shortcut.target });
      else if (isTauri()) await invoke("open_external_url", { url: shortcut.target });
      else window.open(shortcut.target, "_blank", "noopener,noreferrer");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not open that shortcut.");
    } finally { setBusyId(null); }
  };

  return <div className="flex h-full min-h-0 w-full flex-col">
    <div className="mb-3 flex shrink-0 items-center justify-between">
      <div><p className="text-[9px] tracking-[0.14em] text-[color:var(--ac)]">QUICK LAUNCH</p><h2 className="mt-1 text-[17px] font-light tracking-[-0.035em]">Apps &amp; sites</h2></div>
      <div className="flex items-center gap-1.5">
        <button type="button" onClick={sortShortcutsAlphabetically} disabled={shortcuts.length < 2} aria-label="Sort shortcuts A to Z" title="Sort shortcuts A to Z" className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 px-2 text-[10px] text-white/75 hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)] disabled:cursor-not-allowed disabled:opacity-40"><ArrowDownAZ aria-hidden="true" className="size-3.5" /> A-Z</button>
        <button type="button" onClick={() => { setAdding((value) => !value); setError(""); }} aria-expanded={adding} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-[10px] text-white/75 hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)]"><Plus className="size-3.5" /> Add</button>
      </div>
    </div>

    {adding && <div className="mb-3 shrink-0 rounded-xl border border-white/10 bg-white/[0.035] p-3">
      <div className="mb-2 flex gap-1 rounded-lg bg-black/25 p-1" role="group" aria-label="Shortcut type">
        {(["app", "site"] as const).map((option) => <button key={option} type="button" aria-pressed={kind === option} onClick={() => { setKind(option); setError(""); }} className={`flex-1 rounded-md py-1.5 text-[9px] capitalize ${kind === option ? "bg-white text-black" : "text-white/55 hover:text-white"}`}>{option === "app" ? "Installed app" : "Website"}</button>)}
      </div>
      {kind === "app" ? <>
        {selectedApp ? <div className="flex items-center justify-between rounded-lg border border-white/10 px-2.5 py-2 text-[10px]"><span className="flex min-w-0 items-center gap-2 truncate"><ShortcutItemIcon kind="app" target={selectedApp.id} name={selectedApp.name} allowThirdParty={false} /><span className="truncate">{selectedApp.name}</span></span><button type="button" aria-label="Choose a different app" onClick={() => setSelectedApp(null)} className="rounded p-1 text-white/50 hover:text-white"><X className="size-3" /></button></div> : <>
          <label className="flex h-8 items-center gap-2 rounded-lg border border-white/10 px-2.5"><Search className="size-3 text-white/45" /><input autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find an installed app" className="min-w-0 flex-1 bg-transparent text-[10px] outline-none placeholder:text-white/35" /></label>
          <div className="scrollable-div mt-1 max-h-40 overflow-y-auto overscroll-y-contain">
            {matchingApps.length ? matchingApps.map((app) => <button key={app.id} type="button" onClick={() => setSelectedApp(app)} className="flex w-full items-center gap-2 truncate rounded-md px-2.5 py-1.5 text-left text-[10px] text-white/75 hover:bg-white/[0.08]"><ShortcutItemIcon kind="app" target={app.id} name={app.name} allowThirdParty={false} loadWhenVisible /><span className="truncate">{app.name}</span></button>) : <p className="px-2.5 py-2 text-[9px] text-white/40">{installedApps.length ? "No matching apps found." : "Installed apps are available in the Windows app."}</p>}
          </div>
        </>}
      </> : <div className="space-y-1.5">
        <input value={siteName} onChange={(event) => setSiteName(event.target.value)} placeholder="Name (optional)" className="h-8 w-full rounded-lg border border-white/10 bg-transparent px-2.5 text-[10px] outline-none placeholder:text-white/35 focus:border-white/35" />
        <input type="url" value={siteUrl} onChange={(event) => setSiteUrl(event.target.value)} placeholder="https://example.com" className="h-8 w-full rounded-lg border border-white/10 bg-transparent px-2.5 text-[10px] outline-none placeholder:text-white/35 focus:border-white/35" />
      </div>}
      <div className="mt-2 flex items-center gap-2">
        <p className="text-[9px] text-white/40">Fudge finds the icon automatically.</p>
        <button type="button" disabled={saving} onClick={() => void saveShortcut()} className="ml-auto h-7 rounded-md bg-white px-3 text-[9px] font-medium text-black hover:bg-white/85 disabled:opacity-50">{saving ? "Saving…" : "Save shortcut"}</button>
      </div>
      {error && <p role="alert" className="mt-2 text-[9px] text-rose-300">{error}</p>}
    </div>}

    <div className="scrollable-div min-h-0 flex-1 overflow-y-auto">
      <ul className="grid list-none grid-cols-3 gap-2 pb-1 sm:grid-cols-4">
        <li className="group relative min-w-0">
          <button type="button" onClick={() => {
            setError("");
            if (!isTauri()) { router.push("/settings"); return; }
            void invoke("open_settings").catch((cause: unknown) => setError(String(cause)));
          }} title="Open Fudge Settings" className="flex min-h-[68px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.025] px-2 py-2 text-center hover:border-white/20 hover:bg-white/[0.07] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)]">
            <img src="/fudge-app-icon.png" alt="" width="28" height="28" className="size-7 rounded-[7px] object-contain" />
            <span className="w-full truncate text-[9px] text-white/80">Fudge Settings</span>
          </button>
        </li>
        {shortcuts.map((shortcut) => <li key={shortcut.id} data-shortcut-id={shortcut.id} className={`group relative min-w-0 ${draggedShortcutId === shortcut.id ? "opacity-50" : ""}`}>
          <button type="button" onClick={() => void openShortcut(shortcut)} disabled={busyId === shortcut.id} title={`Open ${shortcut.name}`} style={dropTargetId === shortcut.id ? { borderColor: "var(--ac)" } : undefined} className="flex min-h-[68px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.025] px-2 py-2 text-center hover:border-white/20 hover:bg-white/[0.07] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)] disabled:opacity-50">
            <ShortcutItemIcon kind={shortcut.kind} target={shortcut.target} name={shortcut.name} allowThirdParty={allowThirdPartyFaviconFallback} refreshToken={refreshTokens[shortcut.id] ?? 0} />
            <span className="w-full truncate text-[9px] text-white/80">{shortcut.name}</span>
          </button>
          <button type="button" aria-label={`Reorder ${shortcut.name}. Use arrow keys to move.`} title="Drag to reorder; use arrow keys to move" onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            pointerDrag.current = { pointerId: event.pointerId, id: shortcut.id, startX: event.clientX, startY: event.clientY, started: false, targetId: null };
          }} onPointerMove={(event) => {
            const drag = pointerDrag.current;
            if (!drag || drag.pointerId !== event.pointerId) return;
            if (!drag.started) {
              if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
              drag.started = true;
              setDraggedShortcutId(drag.id);
            }
            const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-shortcut-id]");
            drag.targetId = target?.dataset.shortcutId === drag.id ? null : target?.dataset.shortcutId ?? null;
            setDropTargetId(drag.targetId);
          }} onPointerUp={(event) => {
            const drag = pointerDrag.current;
            if (drag?.pointerId === event.pointerId) {
              if (drag.started && drag.targetId) reorderShortcut(drag.id, drag.targetId);
              pointerDrag.current = null;
              setDraggedShortcutId(null);
              setDropTargetId(null);
            }
          }} onPointerCancel={() => {
            pointerDrag.current = null;
            setDraggedShortcutId(null);
            setDropTargetId(null);
          }} onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); moveShortcut(shortcut.id, -1); }
            if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); moveShortcut(shortcut.id, 1); }
          }} className={`absolute left-1/2 top-1 grid size-5 -translate-x-1/2 touch-none select-none cursor-grab place-items-center rounded-full bg-black/70 text-white/45 transition-opacity hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)] active:cursor-grabbing ${draggedShortcutId === shortcut.id ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"}`}><GripVertical aria-hidden="true" className="size-3" /></button>
          <button type="button" aria-label={`Refresh ${shortcut.name} icon`} title="Refresh icon" onClick={(event) => { event.stopPropagation(); setRefreshTokens((tokens) => ({ ...tokens, [shortcut.id]: (tokens[shortcut.id] ?? 0) + 1 })); }} className="absolute left-1 top-1 grid size-5 place-items-center rounded-full bg-black/70 text-white/45 opacity-100 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)] sm:opacity-0 sm:group-hover:opacity-100"><RefreshCw aria-hidden="true" className="size-3" /></button>
          <button type="button" aria-label={`Remove ${shortcut.name}`} title="Remove shortcut" onClick={() => setShortcuts((current) => current.filter((item) => item.id !== shortcut.id))} className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-black/70 text-white/45 opacity-100 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)] sm:opacity-0 sm:group-hover:opacity-100"><Trash2 aria-hidden="true" className="size-3" /></button>
        </li>)}
        {!shortcuts.length && <li className="col-span-full flex h-full min-h-[112px] flex-col items-center justify-center px-4 text-center"><AppWindow aria-hidden="true" className="mb-2 size-5 text-white/35" /><p className="text-[10px] text-white/65">Pin your everyday apps and websites here.</p><p className="mt-1 text-[9px] text-white/35">Add an app or a site, then open it with one click.</p></li>}
      </ul>
    </div>
    {!adding && error && <p role="alert" className="mt-1 shrink-0 truncate text-[9px] text-rose-300">{error}</p>}
  </div>;
}
