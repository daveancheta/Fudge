"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  AppWindow,
  BatteryMedium,
  BookOpen,
  Calculator,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  Clock3,
  Dumbbell,
  GripVertical,
  Globe2,
  ListChecks,
  Minus,
  Palette,
  Plus,
  Search,
  ShieldCheck,
  Sun,
  Timer,
  Volume2,
  type LucideIcon,
} from "lucide-react";
import { useFudgeSettings } from "@/lib/use-fudge-settings";
import { useIslandTheme } from "@/components/island-theme-provider";
import islandThemeStyles from "../island-theme.module.css";
import { getIslandTheme, ISLAND_THEMES, type IslandTheme, type IslandThemeId } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { useBatteryPercentage } from "@/lib/use-battery-percentage";
import { playButton, playSlider, playSwitch } from "@/lib/uiSound";
import { FINANCE_COUNTRIES, getCollapsedContentWidth, normalizeCollapsedContent, normalizeMusicContent, POMODORO_ALARM_SOUNDS, REQUIRED_MUSIC_CONTENT, type CollapsedContent, type ExpandedIslandFeature, type FinanceCountry, type FudgeSettings, type MusicContent } from "@/lib/fudge-settings";

type SectionId = "appearance" | "calendar" | "pomodoro" | "clock" | "apps" | "battery" | "volume" | "brightness" | "calculator" | "todo" | "finance" | "gym" | "prayer" | "privacy";
type SectionItem = { id: SectionId; label: string; icon: LucideIcon; description: string };
const expandedFeatureOptions: { id: ExpandedIslandFeature; label: string }[] = [
  { id: "calendar", label: "Calendar" }, { id: "pomodoro", label: "Pomodoro" },
  { id: "clock", label: "Clock" }, { id: "apps", label: "Apps & sites" },
  { id: "battery", label: "Battery" }, { id: "volume", label: "Volume" },
  { id: "brightness", label: "Brightness" }, { id: "calculator", label: "Calculator" },
  { id: "todo", label: "To-do list" }, { id: "finance", label: "Finance" },
  { id: "gym", label: "Gym Buddy" },
  { id: "prayer", label: "Prayer" },
];
const isExpandedIslandFeature = (value: string): value is ExpandedIslandFeature => expandedFeatureOptions.some(({ id }) => id === value);

const sections: { label: string; items: SectionItem[] }[] = [
  { label: "Personalize", items: [
    { id: "appearance", label: "Appearance", icon: Palette, description: "Island style and music wave" },
  ] },
  { label: "Stay in rhythm", items: [
    { id: "calendar", label: "Calendar", icon: CalendarDays, description: "A quick look at your day" },
    { id: "pomodoro", label: "Pomodoro", icon: Timer, description: "Focus sessions and breaks" },
    { id: "clock", label: "Clock", icon: Clock3, description: "Alarm sound effects for Clock and Pomodoro" },
  ] },
  { label: "Desktop tools", items: [
    { id: "apps", label: "Apps & sites", icon: AppWindow, description: "Pin installed apps and website shortcuts" },
    { id: "calculator", label: "Calculator", icon: Calculator, description: "Simple calculations on hand" },
  ] },
  { label: "Device controls", items: [
    { id: "battery", label: "Battery", icon: BatteryMedium, description: "Battery status on the Island" },
    { id: "volume", label: "Volume", icon: Volume2, description: "System volume controls on the Island" },
    { id: "brightness", label: "Brightness", icon: Sun, description: "Screen brightness controls on the Island" },
  ] },
  { label: "Keep track", items: [
    { id: "todo", label: "To-do list", icon: ListChecks, description: "Tasks and small wins" },
    { id: "finance", label: "Finance tracker", icon: ChartNoAxesCombined, description: "Country and currency for your tracker" },
    { id: "gym", label: "Gym Buddy", icon: Dumbbell, description: "Workouts and fitness tracking" },
  ] },
  { label: "Take a moment", items: [
    { id: "prayer", label: "Prayer", icon: BookOpen, description: "Morning and evening prayer with a daily Bible verse" },
  ] },
  { label: "Privacy", items: [
    { id: "privacy", label: "Website icons", icon: ShieldCheck, description: "Choose how Fudge finds website icons" },
  ] },
];
const navigationItems = sections.flatMap((group) => group.items);

export default function SettingsPage() {
  const { settings, saveSettings } = useFudgeSettings();
  const { themeId, setTheme } = useIslandTheme();
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [activeSection, setActiveSection] = useState<SectionId>("appearance");
  const [draggedFeatureId, setDraggedFeatureId] = useState<ExpandedIslandFeature | null>(null);
  const [dropTargetFeatureId, setDropTargetFeatureId] = useState<ExpandedIslandFeature | null>(null);
  const featureDrag = useRef<{ pointerId: number; id: ExpandedIslandFeature; startX: number; startY: number; started: boolean; targetId: ExpandedIslandFeature | null } | null>(null);
  const activeItem = sections.flatMap((group) => group.items).find((item) => item.id === activeSection)!;
  const navigationItemById = new Map<SectionId, SectionItem>();
  navigationItems.forEach((item) => navigationItemById.set(item.id, item));
  const orderedFeatureIds = [
    ...settings.expandedIslandFeatures,
    ...expandedFeatureOptions.map(({ id }) => id).filter((id) => !settings.expandedIslandFeatures.includes(id)),
  ];
  const orderedNavigationItems = [
    navigationItemById.get("appearance"),
    ...orderedFeatureIds.map((id) => navigationItemById.get(id)),
    navigationItemById.get("privacy"),
  ].filter((item): item is SectionItem => item !== undefined);

  const moveIslandFeature = (id: ExpandedIslandFeature, offset: number) => {
    const current = settings.expandedIslandFeatures;
    const sourceIndex = current.indexOf(id);
    const targetIndex = sourceIndex + offset;
    if (sourceIndex < 0 || targetIndex < 0 || targetIndex >= current.length) return;
    const next = current.slice();
    const [moved] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, moved);
    saveSettings({ ...settings, expandedIslandFeatures: next });
  };

  const reorderIslandFeature = (sourceId: ExpandedIslandFeature, targetId: ExpandedIslandFeature) => {
    if (sourceId === targetId) return;
    const current = settings.expandedIslandFeatures;
    const sourceIndex = current.indexOf(sourceId);
    const targetIndex = current.indexOf(targetId);
    if (sourceIndex < 0 || targetIndex < 0) return;
    const next = current.slice();
    const [moved] = next.splice(sourceIndex, 1);
    next.splice(targetIndex + (sourceIndex < targetIndex ? 1 : 0), 0, moved);
    saveSettings({ ...settings, expandedIslandFeatures: next });
  };

  const sortIslandFeaturesAlphabetically = () => {
    const next = [...settings.expandedIslandFeatures].sort((a, b) => {
      const labelA = expandedFeatureOptions.find((option) => option.id === a)?.label ?? a;
      const labelB = expandedFeatureOptions.find((option) => option.id === b)?.label ?? b;
      return labelA.localeCompare(labelB);
    });
    saveSettings({ ...settings, expandedIslandFeatures: next });
  };

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <main onClickCapture={(event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest("button");
      if (!button || button.dataset.sound === "skip") return;
      const role = button.getAttribute("role");
      if (role === "switch") playSwitch(button.getAttribute("aria-checked") !== "true", settings.uiSoundVolume);
      else if (role === "radio") playSwitch(button.getAttribute("aria-checked") !== "true", settings.uiSoundVolume);
      else if (button.hasAttribute("aria-pressed")) playSwitch(button.getAttribute("aria-pressed") !== "true", settings.uiSoundVolume);
      else playButton(settings.uiSoundVolume);
    }} onChangeCapture={(event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement)) return;
      if (target.dataset.sound === "skip") return;
      if (target.type === "checkbox" || target.type === "radio") playSwitch(target.checked, settings.uiSoundVolume);
      else if (target.type === "range") playSlider(Number(target.value), settings.uiSoundVolume);
    }} className="settings-scroll flex h-screen min-h-[560px] overflow-hidden bg-[#101010] text-[#ededed]">
      <aside className="flex w-[232px] shrink-0 flex-col border-r border-white/[0.08] bg-[#151515] px-3 py-5">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[9px] uppercase tracking-[0.12em] text-white/30">Island order</span>
          <button type="button" aria-label="Sort enabled Island features A to Z" title="Sort enabled Island features A to Z" onClick={sortIslandFeaturesAlphabetically}
            className="rounded px-2 py-1 text-[10px] text-white/45 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70">A–Z</button>
        </div>
        <nav aria-label="Settings sections" className="settings-sidebar-scroll flex-1 space-y-1 overflow-y-auto">
          {orderedNavigationItems.map(({ id, label, icon: Icon }) => {
            const featureId = isExpandedIslandFeature(id) ? id : null;
            const reorderable = featureId !== null && settings.expandedIslandFeatures.includes(featureId);
            return <div key={id} data-sidebar-feature-id={reorderable ? featureId : undefined} className={`group relative rounded-md ${featureId !== null && draggedFeatureId === featureId ? "opacity-50" : ""}`}>
              <button type="button" aria-current={activeSection === id ? "page" : undefined} onClick={() => setActiveSection(id)}
                style={dropTargetFeatureId === featureId ? { backgroundColor: "rgba(255,255,255,0.12)" } : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-md py-[9px] pl-3 pr-9 text-left text-[12px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60 ${activeSection === id ? "bg-white/[0.08] text-white" : "text-white/75 hover:bg-white/[0.035] hover:text-white"}`}>
                {activeSection === id && <span className="absolute bottom-2 left-0 top-2 w-px bg-white/80" />}<Icon className={`size-[15px] shrink-0 ${activeSection === id ? "text-white" : "text-white/60"}`} strokeWidth={1.7} /><span className="truncate">{label}</span>
              </button>
              {reorderable && featureId && <button type="button" data-sound="skip" aria-label={`Reorder ${label} in Island`} title="Drag to reorder; use arrow keys to move" onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                featureDrag.current = { pointerId: event.pointerId, id: featureId, startX: event.clientX, startY: event.clientY, started: false, targetId: null };
              }} onPointerMove={(event) => {
                const drag = featureDrag.current;
                if (!drag || drag.pointerId !== event.pointerId) return;
                if (!drag.started) {
                  if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
                  drag.started = true;
                  setDraggedFeatureId(drag.id);
                }
                const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-sidebar-feature-id]");
                const targetId = target?.dataset.sidebarFeatureId;
                drag.targetId = targetId && isExpandedIslandFeature(targetId) && settings.expandedIslandFeatures.includes(targetId) && targetId !== drag.id ? targetId : null;
                setDropTargetFeatureId(drag.targetId);
              }} onPointerUp={(event) => {
                const drag = featureDrag.current;
                if (drag?.pointerId === event.pointerId) {
                  if (drag.started && drag.targetId) reorderIslandFeature(drag.id, drag.targetId);
                  featureDrag.current = null;
                  setDraggedFeatureId(null);
                  setDropTargetFeatureId(null);
                }
              }} onPointerCancel={() => {
                featureDrag.current = null;
                setDraggedFeatureId(null);
                setDropTargetFeatureId(null);
              }} onKeyDown={(event) => {
                if (event.key === "ArrowUp") { event.preventDefault(); moveIslandFeature(featureId, -1); }
                if (event.key === "ArrowDown") { event.preventDefault(); moveIslandFeature(featureId, 1); }
              }} className={`absolute right-1 top-1/2 grid size-6 -translate-y-1/2 touch-none select-none cursor-grab place-items-center rounded text-white/40 transition-opacity hover:bg-white/[0.07] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70 active:cursor-grabbing ${draggedFeatureId === featureId ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"}`}><GripVertical aria-hidden="true" className="size-3.5" /></button>}
            </div>;
          })}
        </nav>
        <div className="mt-5 border-t border-white/[0.07] px-2 pt-4"><p className="text-[10px] text-white/35">Preferences stored locally</p><p className="mt-1 text-[9px] tracking-[0.12em] text-white/20">VERSION 0.1</p></div>
      </aside>

      <section className="min-w-0 flex-1 overflow-y-auto px-7 py-7 sm:px-9 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-[1040px]">
          <header className="mb-7 flex items-end justify-between gap-6 border-b border-white/[0.09] pb-5">
            <div><p className="mb-2 text-[10px] text-white/35">Settings</p><div className="flex items-center gap-4"><h1 className="text-[27px] font-medium tracking-[-0.045em]">{activeItem.label}</h1>{activeSection !== "appearance" && activeSection !== "pomodoro" && activeSection !== "clock" && activeSection !== "finance" && activeSection !== "prayer" && activeSection !== "privacy" && <span className="border-l border-white/15 pl-3 text-[10px] text-white/45">Draft</span>}</div><p className="mt-1.5 max-w-xl text-[12px] leading-5 text-white/42">{activeSection === "appearance" ? "Set the tone for your desktop island." : activeItem.description}</p></div>
              <span className="hidden pb-1 font-mono text-[11px] tabular-nums text-white/32 sm:block">{formatClockTime(currentTime)}</span>
          </header>

          {activeSection === "appearance" ? <AppearanceSettings settings={settings} saveSettings={saveSettings} currentTime={currentTime} themeId={themeId} setTheme={setTheme} /> : activeSection === "pomodoro" ? <PomodoroSettings settings={settings} saveSettings={saveSettings} /> : activeSection === "clock" ? <ClockSoundSettings kind="clock" settings={settings} saveSettings={saveSettings} /> : activeSection === "finance" ? <FinanceSettings settings={settings} saveSettings={saveSettings} /> : activeSection === "privacy" ? <WebsiteIconPrivacySettings settings={settings} saveSettings={saveSettings} /> : null}
          {activeSection !== "appearance" && activeSection !== "pomodoro" && activeSection !== "clock" && activeSection !== "finance" && activeSection !== "privacy" && <DraftSection item={activeItem} theme={getIslandTheme(themeId)} />}
        </div>
      </section>
    </main>
  );
}

function WebsiteIconPrivacySettings({ settings, saveSettings }: { settings: FudgeSettings; saveSettings: (next: FudgeSettings) => void }) {
  const enabled = settings.allowThirdPartyFaviconFallback;
  return <section aria-label="Website icon privacy" className="max-w-[760px] border-y border-white/[0.08]">
    <div className="flex flex-wrap items-center justify-between gap-6 py-5">
      <div className="max-w-lg"><h2 className="text-[12px] font-medium">Website icon lookup</h2><p className="mt-2 text-[11px] leading-5 text-white/45">Fudge contacts the website you add only to download its icon. Icons are cached locally on this device.</p></div>
      <div className="flex items-center gap-3">
        <span className="text-[10px] text-white/60">Third-party favicon fallback</span>
        <button type="button" role="switch" aria-checked={enabled} aria-label="Use third-party favicon fallback" onClick={() => saveSettings({ ...settings, allowThirdPartyFaviconFallback: !enabled })} className={`relative h-[18px] w-8 shrink-0 rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70 ${enabled ? "bg-white" : "bg-white/20"}`}>
          <span className={`absolute top-[3px] size-3 rounded-full transition-[left,background-color] ${enabled ? "left-[17px] bg-[#111111]" : "left-[3px] bg-white/60"}`} />
        </button>
      </div>
    </div>
    <p className="border-t border-white/[0.07] py-3 text-[9px] leading-4 text-white/35">When enabled, Fudge may also send the website hostname to Google’s favicon service if the website does not provide an icon. Turn this off to use only the website itself.</p>
  </section>;
}

function AppearanceSettings({ settings, saveSettings, currentTime, themeId, setTheme }: {
  settings: ReturnType<typeof useFudgeSettings>["settings"];
  saveSettings: ReturnType<typeof useFudgeSettings>["saveSettings"];
  currentTime: Date;
  themeId: IslandThemeId;
  setTheme: (themeId: IslandThemeId) => void;
}) {
  const batteryPercentage = useBatteryPercentage();
  const selectedTheme = getIslandTheme(themeId);
  const collapsedContents = normalizeCollapsedContent(settings.collapsedContent);
  const musicContents = normalizeMusicContent(settings.musicContent);
  const orderedFeatureOptions = [
    ...settings.expandedIslandFeatures.flatMap((id) => {
      const option = expandedFeatureOptions.find((item) => item.id === id);
      return option ? [option] : [];
    }),
    ...expandedFeatureOptions.filter((option) => !settings.expandedIslandFeatures.includes(option.id)),
  ];
  const contentWidth = Math.max(settings.islandStyle === "classic" ? 206 : 0, getCollapsedContentWidth(collapsedContents));
  const toggleCollapsedContent = (content: CollapsedContent) => {
    const selected = collapsedContents.includes(content);
    if (selected && collapsedContents.length <= 1) return;
    const collapsedContent = selected
      ? collapsedContents.filter((item) => item !== content)
      : [...collapsedContents, content];
    saveSettings({ ...settings, collapsedContent: normalizeCollapsedContent(collapsedContent) });
  };
  const toggleMusicContent = (content: MusicContent) => {
    const selected = musicContents.includes(content);
    if (selected && REQUIRED_MUSIC_CONTENT.includes(content)) return;
    if (!selected && musicContents.length >= 4) return;
    const musicContent = selected
      ? musicContents.length > 1 ? musicContents.filter((item) => item !== content) : musicContents
      : [...musicContents, content];
    saveSettings({ ...settings, musicContent });
  };
  return <div className="grid gap-9 pb-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(240px,.8fr)] lg:gap-9">
    <section>
      <div className="mb-4"><h2 className="text-[13px] font-medium">Island preview</h2><p className="mt-1 text-[11px] text-white/38">A live look at the top of your screen</p></div>
      <div aria-hidden="true" className="relative flex h-[250px] items-start justify-center overflow-hidden border border-white/[0.08] bg-[#0b0b0b]">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/wallpaper.jpg')" }} />
        <div className="absolute inset-0 bg-black/20" />
      <span data-theme={themeId} data-style={settings.islandStyle} style={{ width: contentWidth, height: settings.islandStyle === "classic" ? 36 : 34, marginTop: settings.islandStyle === "floating" ? 28 : 0, "--bg": selectedTheme.bg, "--fg": selectedTheme.fg, "--ac": selectedTheme.accent, "--f": "24px" } as CSSProperties} className={`${islandThemeStyles.themePreviewIsland} relative z-10`}>
          <div className={`flex items-center justify-center ${collapsedContents.length > 1 ? "gap-[50px]" : ""}`}>{collapsedContents.map((content) => content === "face" ? <PreviewFace key={content} theme={selectedTheme} /> : content === "time" ? <time key={content} className="w-[66px] shrink-0 text-center font-mono text-[10px] font-medium tabular-nums text-[color:var(--fg)]">{formatClockTime(currentTime)}</time> : <span key={content} className="flex items-center gap-1.5 text-[color:var(--fg)]"><BatteryMedium aria-hidden="true" className="size-[13px]" /><span className="font-mono text-[10px] font-medium tabular-nums">{batteryPercentage === null ? "--" : `${batteryPercentage}%`}</span></span>)}</div>
        </span>
      </div>
      <IslandThemePicker themeId={themeId} setTheme={setTheme} islandStyle={settings.islandStyle} />
      <div className="mt-6">
        <div className="mb-3 flex items-end justify-between gap-4"><div><h3 className="text-[12px] font-medium">When idle</h3><p className="mt-1 text-[10px] text-white/38">Choose what stays visible in the collapsed island.</p></div><span className="shrink-0 font-mono text-[9px] tabular-nums text-white/30">{collapsedContents.length} selected</span></div>
        <div role="group" aria-label="Collapsed island content" className="grid grid-cols-3 gap-2">
          {([ ["face", "Face", "Just the face"], ["time", "Time", "Local time"], ["battery", "Battery", "Device charge"] ] as const).map(([content, label, description]) => {
            const selected = collapsedContents.includes(content);
            const minimumReached = selected && collapsedContents.length <= 1;
            return <SelectionTile key={content} label={label} description={description} selected={selected} disabled={minimumReached} onClick={() => toggleCollapsedContent(content)} />;
          })}
        </div>
      </div>
      <div className="mt-7 border-t border-white/[0.08] pt-5">
        <div className="mb-3 flex items-end justify-between gap-4"><div><h3 className="text-[12px] font-medium">When music is playing</h3><p className="mt-1 text-[10px] text-white/38">Waveform, track details, and cover art stay on. Add up to one more item.</p></div><span className="shrink-0 font-mono text-[9px] tabular-nums text-white/30">{musicContents.length} / 4</span></div>
        <div role="group" aria-label="Compact island content while music is playing" className="grid grid-cols-3 gap-2">
          {([ ["visualizer", "Waveform", "Playback bars"], ["time", "Time", "Local clock"], ["artwork", "Cover art", "Album artwork"], ["track", "Track details", "Song and artist"], ["face", "Face", "Just the face"], ["battery", "Battery", "Device charge"] ] as const).map(([content, label, description]) => {
            const selected = musicContents.includes(content);
            const required = REQUIRED_MUSIC_CONTENT.includes(content);
            return <SelectionTile key={content} label={label} description={required ? "Always shown" : description} selected={selected} disabled={required || (!selected && musicContents.length >= 4)} title={required ? "Always shown while music is playing" : undefined} onClick={() => toggleMusicContent(content)} />;
          })}
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 border-b border-white/[0.08]">
        {(["classic", "floating"] as const).map((style, index) => <button key={style} type="button" aria-pressed={settings.islandStyle === style} onClick={() => saveSettings({ ...settings, islandStyle: style })}
          className={`group border-t border-white/[0.08] py-4 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60 ${index === 1 ? "pl-5" : "pr-5"}`}>
          <span className="flex items-center gap-2 text-[12px] font-medium capitalize"><span className={`size-1.5 rounded-full ${settings.islandStyle === style ? "bg-white" : "bg-white/20 group-hover:bg-white/45"}`} />{style}</span>
          <span className="mt-1.5 block pl-[14px] text-[10px] text-white/36">{style === "classic" ? "Attached to the screen edge" : "Floating below the screen edge"}</span>
        </button>)}
      </div>
      <div className="mt-5 border-b border-white/[0.08] pb-5">
        <div className="mb-3"><h3 className="text-[12px] font-medium">Expanded Island pages</h3><p className="mt-1 text-[10px] text-white/38">Choose which tools appear. Drag enabled features in the sidebar or use A–Z to change their order. Volume and brightness are on by default.</p></div>
        <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
          {orderedFeatureOptions.map(({ id, label }) => {
            const selected = settings.expandedIslandFeatures.includes(id);
            const nextFeatures = selected ? settings.expandedIslandFeatures.filter((feature) => feature !== id) : [...settings.expandedIslandFeatures, id];
            return <div key={id} className="flex min-h-10 items-center justify-between gap-3 border-t border-white/[0.06] py-2 text-[11px] text-white/75">
              <span>{label}</span>
              <button type="button" role="switch" aria-checked={selected} aria-label={`Show ${label} page`} onClick={() => saveSettings({ ...settings, expandedIslandFeatures: nextFeatures })} className={`relative h-[18px] w-8 shrink-0 rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70 ${selected ? "bg-white" : "bg-white/20"}`}>
                <span aria-hidden="true" className={`absolute top-[3px] size-3 rounded-full transition-[left,background-color] ${selected ? "left-[17px] bg-black" : "left-[3px] bg-white/70"}`} />
              </button>
            </div>;
          })}
        </div>
      </div>
    </section>

    <section className="xl:pt-0">
      <div className="mb-3"><h2 className="text-[13px] font-medium">Music wave</h2><p className="mt-1 text-[11px] text-white/38">Visualizer while music is playing</p></div>
      <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
        <label className="flex min-h-[65px] items-center justify-between gap-4 py-3">
          <span><span className="block text-[12px]">Random color</span><span className="mt-1 block text-[10px] text-white/38">A theme-matched hue picked for each track</span></span>
          <input type="checkbox" checked={settings.randomWaveColor} onChange={(event) => { playSwitch(event.currentTarget.checked, settings.uiSoundVolume); saveSettings({ ...settings, randomWaveColor: event.currentTarget.checked }); }} data-sound="skip" className="size-4 accent-white" />
        </label>
        <label className={`flex min-h-[65px] items-center justify-between gap-4 py-3 ${settings.randomWaveColor ? "opacity-35" : ""}`}>
          <span><span className="block text-[12px]">Wave color</span><span className="mt-1 block text-[10px] text-white/38">Your color when random color is off</span></span>
          <input aria-label="Wave color" type="color" value={settings.waveColor} disabled={settings.randomWaveColor} onChange={(event) => saveSettings({ ...settings, waveColor: event.target.value })} className="size-8 cursor-pointer rounded-md border border-white/10 bg-transparent p-1 disabled:cursor-default" />
        </label>
        <label className="flex min-h-[65px] items-center justify-between gap-4 py-3">
          <span><span className="block text-[12px]">Animate wave</span><span className="mt-1 block text-[10px] text-white/38">Bars move with the music</span></span>
          <input type="checkbox" checked={settings.animateWave} onChange={(event) => saveSettings({ ...settings, animateWave: event.target.checked })} className="size-4 accent-white" />
        </label>
      </div>
      <div className="mt-7 border-b border-white/[0.08] pb-5">
        <div className="flex items-center justify-between gap-4">
          <span><span className="block text-[12px]">Interface sound effects</span><span className="mt-1 block text-[10px] text-white/38">Island controls, buttons, switches, volume, and brightness</span></span>
          <output className="font-mono text-[11px] tabular-nums text-white/55">{settings.uiSoundVolume}%</output>
        </div>
        <input aria-label="Island sound effects volume" type="range" min="0" max="100" step="1" value={settings.uiSoundVolume} onChange={(event) => saveSettings({ ...settings, uiSoundVolume: Number(event.currentTarget.value) })} className="mt-4 w-full cursor-pointer accent-white" />
        <div className="flex justify-between text-[9px] text-white/30"><span>Muted</span><span>Maximum</span></div>
      </div>
      <p className="mt-5 text-[10px] leading-5 text-white/30">Appearance choices stay on this device.</p>
    </section>
  </div>;
}

function IslandThemePicker({ themeId, setTheme, islandStyle }: { themeId: IslandThemeId; setTheme: (themeId: IslandThemeId) => void; islandStyle: "classic" | "floating" }) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)) return;
    const currentId = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-theme-id]")?.dataset.themeId;
    const currentIndex = Math.max(0, ISLAND_THEMES.findIndex((theme) => theme.id === currentId));
    const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
    const nextIndex = (currentIndex + delta + ISLAND_THEMES.length) % ISLAND_THEMES.length;
    event.preventDefault();
    buttonRefs.current[nextIndex]?.focus();
  };
  return <section className="mt-6">
    <div className="mb-3"><h3 className="text-[12px] font-medium">Island theme</h3><p className="mt-1 text-[10px] text-white/42">Choose the colors of your island.</p></div>
    <div role="radiogroup" aria-label="Island theme" onKeyDown={handleKeyDown} className="grid grid-cols-2 gap-2">
      {ISLAND_THEMES.map((theme, index) => {
        const selected = themeId === theme.id;
        return <button key={theme.id} ref={(element) => { buttonRefs.current[index] = element; }} type="button" role="radio" aria-checked={selected} aria-label={theme.name} data-theme-id={theme.id} tabIndex={selected ? 0 : -1} onClick={() => setTheme(theme.id)} className={`group flex min-w-0 flex-col items-center gap-2 rounded-lg border px-1.5 py-3 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${selected ? "border-white/45 bg-white/[0.07]" : "border-white/[0.09] bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.04]"}`} style={selected ? { outlineColor: theme.accent } : undefined}>
          <span aria-hidden="true" data-theme={theme.id} className="flex h-7 w-[min(100%,88px)] items-center justify-center gap-[6px] rounded-full shadow-sm" style={{ backgroundColor: theme.bg, color: theme.fg, boxShadow: theme.id === "white" ? "0 0 0 1px rgba(0,0,0,.15)" : undefined }}>
            <span className="size-[7px] shrink-0 rounded-full" style={{ backgroundColor: theme.accent }} />
            <span className="h-[4px] w-6 rounded-full" style={{ backgroundColor: theme.fg, opacity: .84 }} />
            <span className="flex h-3 items-center gap-[2px]">{[4, 8, 5, 10, 6, 8].map((height, waveIndex) => <span key={waveIndex} className="w-[2px] rounded-full" style={{ height, backgroundColor: theme.fg }} />)}</span>
          </span>
          <span className="flex min-h-7 items-center justify-center gap-1 text-center text-[9px] font-medium leading-tight text-white/75">{theme.name}{selected && <Check aria-hidden="true" className="size-3 shrink-0" style={{ color: theme.accent }} />}</span>
        </button>;
      })}
    </div>
  </section>;
}

function SelectionTile({ label, description, selected, disabled, title, onClick }: {
  label: string;
  description: string;
  selected: boolean;
  disabled: boolean;
  title?: string;
  onClick: () => void;
}) {
  return <button type="button" aria-pressed={selected} disabled={disabled} title={title} onClick={onClick}
    className={`min-h-[78px] border p-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60 disabled:cursor-not-allowed ${selected ? "border-white/35 bg-white/[0.07] text-white" : "border-white/[0.09] bg-transparent text-white/48 hover:border-white/20 hover:bg-white/[0.025] hover:text-white/80"}`}>
    <span className="mb-3 flex items-center justify-between"><span className={`size-1.5 rounded-full ${selected ? "bg-white" : "bg-white/20"}`} />{selected && <Check aria-hidden="true" className="size-3 text-white/75" />}</span>
    <span className="block text-[11px] font-medium">{label}</span>
    <span className="mt-1 block text-[9px] text-white/35">{description}</span>
  </button>;
}

function PomodoroSettings({ settings, saveSettings }: {
  settings: ReturnType<typeof useFudgeSettings>["settings"];
  saveSettings: ReturnType<typeof useFudgeSettings>["saveSettings"];
}) {
  const sessionCount = settings.pomodoroSessionsUntilLongBreak;
  const updateSessionCount = (count: number) => saveSettings({ ...settings, pomodoroSessionsUntilLongBreak: Math.min(8, Math.max(2, count)) });
  return <div className="max-w-[720px] space-y-8">
  <section className="max-w-[620px] border-y border-white/[0.09]">
    <div className="flex min-h-[112px] items-center justify-between gap-6 py-5">
      <div><h2 className="text-[12px] font-medium">Focus sessions before a long break</h2><p className="mt-1.5 max-w-sm text-[10px] leading-5 text-white/38">Choose how many focus sessions make one cycle. Short breaks still follow each session.</p></div>
      <div className="flex shrink-0 flex-col items-center gap-2" role="group" aria-label="Focus sessions before a long break">
        <div className="flex items-center gap-1 rounded-lg border border-white/[0.12] bg-[#151515] p-1">
          <button type="button" aria-label="Fewer sessions before long break" disabled={sessionCount <= 2} onClick={() => updateSessionCount(sessionCount - 1)} className="grid size-8 place-items-center rounded-md text-white/55 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60 disabled:cursor-not-allowed disabled:opacity-25"><Minus aria-hidden="true" className="size-3.5" /></button>
          <output aria-live="polite" aria-label={`${sessionCount} focus sessions`} className="w-14 text-center font-mono text-[19px] tabular-nums text-white">{sessionCount}<span className="ml-1 text-[10px] text-white/40">×</span></output>
          <button type="button" aria-label="More sessions before long break" disabled={sessionCount >= 8} onClick={() => updateSessionCount(sessionCount + 1)} className="grid size-8 place-items-center rounded-md text-white/55 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60 disabled:cursor-not-allowed disabled:opacity-25"><Plus aria-hidden="true" className="size-3.5" /></button>
        </div>
        <span className="text-[9px] text-white/35">2–8 sessions</span>
      </div>
    </div>
    <div aria-hidden="true" className="flex items-center gap-2 border-t border-white/[0.07] py-4">{Array.from({ length: 8 }, (_, index) => <span key={index} className={`h-1 flex-1 rounded-full transition-colors ${index < sessionCount ? "bg-[#c8c8c8]" : "bg-white/[0.08]"}`} />)}<span className="ml-2 text-[9px] text-white/35">long break</span></div>
    <p className="border-t border-white/[0.07] py-3 text-[10px] text-white/35">Focus: 25 min <span className="mx-2 text-white/20">·</span> Short break: 5 min <span className="mx-2 text-white/20">·</span> Long break: 15 min</p>
  </section>
  <section className="max-w-[620px] border-b border-white/[0.09] pb-6">
    <div className="flex items-center justify-between gap-6"><div><h2 className="text-[12px] font-medium">Pomodoro start sound volume</h2><p className="mt-1.5 text-[10px] text-white/38">Adjust the three-second countdown sound.</p></div><output className="shrink-0 font-mono text-[11px] tabular-nums text-white/55">{settings.pomodoroStartSoundVolume}%</output></div>
    <input aria-label="Pomodoro start sound volume" type="range" min="0" max="100" step="1" value={settings.pomodoroStartSoundVolume} onChange={(event) => saveSettings({ ...settings, pomodoroStartSoundVolume: Number(event.currentTarget.value) })} className="mt-4 w-full cursor-pointer accent-white" />
    <div className="flex justify-between text-[9px] text-white/30"><span>Muted</span><span>Maximum</span></div>
  </section>
  <ClockSoundSettings kind="pomodoro" settings={settings} saveSettings={saveSettings} />
  </div>;
}

function ClockSoundSettings({ kind, settings, saveSettings }: {
  kind: "clock" | "pomodoro";
  settings: ReturnType<typeof useFudgeSettings>["settings"];
  saveSettings: ReturnType<typeof useFudgeSettings>["saveSettings"];
}) {
  const soundKey = kind === "clock" ? "clockAlarmSound" : "pomodoroAlarmSound";
  const volumeKey = kind === "clock" ? "clockAlarmVolume" : "pomodoroAlarmVolume";
  const selectedSound = settings[soundKey];
  const volume = settings[volumeKey];
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  useEffect(() => () => { audioRef.current?.pause(); }, []);
  const playPreview = () => {
    if (previewPlaying) {
      audioRef.current?.pause();
      setPreviewPlaying(false);
      return;
    }
    const audio = audioRef.current ?? new Audio();
    audioRef.current = audio;
    audio.src = POMODORO_ALARM_SOUNDS[selectedSound].src;
    audio.volume = volume / 100;
    audio.currentTime = 0;
    audio.onended = () => setPreviewPlaying(false);
    setPreviewPlaying(true);
    void audio.play().catch(() => setPreviewPlaying(false));
  };
  const choices = Object.entries(POMODORO_ALARM_SOUNDS) as [typeof selectedSound, (typeof POMODORO_ALARM_SOUNDS)[typeof selectedSound]][];
  return <section className="max-w-[720px]">
    <div className="mb-7 max-w-[620px] border-b border-white/[0.09] pb-6">
      <div className="flex items-center justify-between gap-6"><div><h2 className="text-[13px] font-medium">{kind === "clock" ? "Clock alarm volume" : "Pomodoro alarm volume"}</h2><p className="mt-1.5 text-[11px] text-white/42">Adjust {kind === "clock" ? "Clock" : "Pomodoro"} alarm loudness.</p></div><output className="shrink-0 font-mono text-[11px] tabular-nums text-white/55">{volume}%</output></div>
      <input aria-label={`${kind === "clock" ? "Clock" : "Pomodoro"} alarm volume`} type="range" min="0" max="100" step="1" value={volume} onChange={(event) => saveSettings({ ...settings, [volumeKey]: Number(event.currentTarget.value) })} className="mt-4 w-full cursor-pointer accent-white" />
      <div className="flex justify-between text-[9px] text-white/30"><span>Muted</span><span>Maximum</span></div>
    </div>
    <div className="mb-5"><h2 className="text-[13px] font-medium">{kind === "clock" ? "Clock alarm sound" : "Pomodoro alarm sound"}</h2><p className="mt-1.5 text-[11px] text-white/42">Choose the sound for {kind === "clock" ? "Clock alarms and timers" : "Pomodoro session changes"}.</p></div>
    <div role="radiogroup" aria-label={`${kind === "clock" ? "Clock" : "Pomodoro"} alarm sound`} className="grid gap-2 sm:grid-cols-2">
      {choices.map(([id, soundOption]) => {
        const selected = selectedSound === id;
        return <button key={id} type="button" role="radio" aria-checked={selected} onClick={() => { audioRef.current?.pause(); setPreviewPlaying(false); saveSettings({ ...settings, [soundKey]: id }); }} className={cn("group flex min-h-[70px] items-center gap-3 border px-3.5 py-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60", selected ? "border-white/40 bg-white/[0.07]" : "border-white/[0.09] hover:border-white/20 hover:bg-white/[0.025]")}>
          <span className={cn("grid size-4 shrink-0 place-items-center rounded-full border", selected ? "border-white" : "border-white/25")}><span className={cn("size-2 rounded-full", selected ? "bg-white" : "bg-transparent")} /></span>
          <span className="min-w-0 flex-1"><span className={cn("block text-[11px] font-medium", selected ? "text-white" : "text-white/65")}>{soundOption.label}</span><span className="mt-1 block text-[9px] text-white/35">{selected ? "Selected sound" : "Use for alarms"}</span></span>
          <span aria-hidden="true" className={cn("flex h-5 items-end gap-[2px]", selected ? "text-white/65" : "text-white/20")}>{[5, 10, 7, 14, 8].map((height, index) => <span key={index} className="w-[2px] rounded-full bg-current" style={{ height }} />)}</span>
        </button>;
      })}
    </div>
    <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4"><p className="text-[10px] text-white/35">Preview the selected sound before using it.</p><button data-sound="skip" type="button" onClick={playPreview} className="flex h-9 items-center gap-2 border border-white/15 px-3 text-[10px] text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60"><Volume2 aria-hidden="true" className="size-3.5" />{previewPlaying ? "Stop preview" : "Play preview"}</button></div>
  </section>;
}

function FinanceSettings({ settings, saveSettings }: {
  settings: ReturnType<typeof useFudgeSettings>["settings"];
  saveSettings: ReturnType<typeof useFudgeSettings>["saveSettings"];
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const country = settings.financeCountry;
  const currency = FINANCE_COUNTRIES[country].currency;
  const sample = new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(1234.56);
  const countries = Object.entries(FINANCE_COUNTRIES).filter(([, option]) => `${option.label} ${option.currency}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="max-w-[620px] border-y border-white/[0.09]">
    <div className="flex flex-wrap items-center justify-between gap-5 py-5">
      <div><h2 className="text-[12px] font-medium">Country and currency</h2><p className="mt-1.5 max-w-sm text-[10px] leading-5 text-white/38">Choose the country whose currency should appear throughout the Finance tracker.</p></div>
      <div className="relative z-20 w-full min-w-0 max-w-[280px]">
        <span className="mb-2 block text-[9px] text-white/45">Country</span>
        <button type="button" aria-haspopup="listbox" aria-expanded={pickerOpen} onClick={() => { setPickerOpen((open) => !open); setQuery(""); }} className="flex h-11 w-full items-center gap-3 border border-white/[0.14] bg-[#151515] px-3 text-left transition-colors hover:border-white/25 hover:bg-white/[0.025] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60">
          <span className="grid size-7 shrink-0 place-items-center rounded-md border border-white/[0.09] bg-white/[0.035] font-mono text-[9px] text-white/50">{country}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-[11px] text-white/85">{FINANCE_COUNTRIES[country].label}</span><span className="mt-0.5 block text-[9px] text-white/38">{currency} · {sample}</span></span>
          <ChevronDown aria-hidden="true" className={`size-3.5 text-white/40 transition-transform ${pickerOpen ? "rotate-180" : ""}`} />
        </button>
        {pickerOpen && <div className="relative mt-2 w-full overflow-hidden border border-white/[0.12] bg-[#191919] shadow-[0_16px_45px_rgba(0,0,0,0.55)]">
          <div className="border-b border-white/[0.08] p-2.5"><label className="flex h-9 items-center gap-2 border border-white/[0.09] bg-black/20 px-2.5"><Search aria-hidden="true" className="size-3.5 shrink-0 text-white/35" /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setPickerOpen(false); }} placeholder="Search country or currency" aria-label="Search countries" className="min-w-0 flex-1 bg-transparent text-[10px] text-white outline-none placeholder:text-white/28" /></label></div>
          <div role="listbox" aria-label="Countries" className="scrollable-div max-h-60 overflow-y-auto p-1.5">
            {countries.map(([code, option]) => {
              const selected = code === country;
              return <button key={code} type="button" role="option" aria-selected={selected} onClick={() => { saveSettings({ ...settings, financeCountry: code as FinanceCountry }); setPickerOpen(false); setQuery(""); }} className={`flex min-h-10 w-full items-center gap-2.5 px-2.5 text-left transition-colors ${selected ? "bg-white/[0.075]" : "hover:bg-white/[0.045]"}`}>
                <span className="grid size-6 shrink-0 place-items-center rounded border border-white/[0.08] font-mono text-[8px] text-white/43">{code}</span><span className="min-w-0 flex-1 truncate text-[10px] text-white/78">{option.label}</span><span className="font-mono text-[9px] text-white/38">{option.currency}</span>{selected && <Check aria-hidden="true" className="size-3 text-white/70" />}
              </button>;
            })}
            {countries.length === 0 && <p className="px-3 py-6 text-center text-[10px] text-white/38">No countries found</p>}
          </div>
          <div className="border-t border-white/[0.08] px-3 py-2 text-[8px] tracking-[0.08em] text-white/30">{countries.length} COUNTRIES · CURRENCY PREVIEW</div>
        </div>}
      </div>
    </div>
    <div className="flex items-center justify-between border-t border-white/[0.07] py-4"><span className="text-[10px] text-white/38">Selected currency</span><span className="font-mono text-[12px] text-white/75">{currency}<span className="ml-3 text-white/40">{sample}</span></span></div>
    <p className="border-t border-white/[0.07] py-3 text-[9px] leading-4 text-white/32">Changing country updates currency formatting only. Existing amounts are not converted.</p>
  </section>;
}

function DraftSection({ item, theme }: { item: SectionItem; theme: IslandTheme }) {
  const Icon = item.icon;
  const available = item.id === "todo" || item.id === "calendar" || item.id === "prayer" || item.id === "apps";
  const availableDescription = item.id === "calendar"
    ? "A local calendar for reviewing dates and scheduling events."
      : item.id === "prayer" ? "Choose a morning or evening prayer and find a Bible verse selected for today."
        : item.id === "apps" ? "Pin installed Windows apps or websites, let Fudge find their icons, and launch them directly from the Island."
      : "A focused task list for adding, completing, and removing tasks.";
  return <div className="grid max-w-[900px] items-center gap-8 pb-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-12">
    <div className="relative flex min-h-[330px] items-center justify-center overflow-hidden border border-white/[0.08] bg-[#151515] p-7">
      <div className="absolute left-4 top-4 text-[10px] text-white/35">{item.id === "prayer" ? "Prayer" : available ? "Available feature" : "Draft preview"}</div>
      <DraftPreview id={item.id} theme={theme} />
      <div className="absolute bottom-4 left-4 text-[10px] text-white/35">{available ? item.id === "prayer" ? "Verse rotates daily" : "Saved on this device" : "Concept only"}</div>
    </div>
    <div className="max-w-[340px]">
      <div className="mb-5 flex size-10 items-center justify-center border border-white/15 text-white/75"><Icon className="size-[18px]" strokeWidth={1.6} /></div>
      <h2 className="text-[23px] font-medium leading-tight tracking-[-0.04em]">Keep {item.label.toLowerCase()} close.</h2>
      <p className="mt-3 text-[12px] leading-6 text-white/48">{available ? availableDescription : `${item.description}. This concept shows one way it could fit into your everyday desktop.`}</p>
      <div className="mt-7 border-t border-white/[0.09] pt-4"><p className="text-[11px] text-white/65">{available ? "Available in your island" : "Planned for a future update"}</p><p className="mt-2 text-[11px] leading-5 text-white/35">{available ? item.id === "prayer" ? "Prayer text and the daily verse are available offline." : item.id === "apps" ? "Your shortcuts and icons are saved on this device." : "Your tasks are saved locally on this device." : "This is a visual draft. Nothing is saved or running yet."}</p></div>
    </div>
  </div>;
}

function DraftPreview({ id, theme }: { id: SectionId; theme: IslandTheme }) {
  if (id === "apps") return <div className="grid w-full max-w-[285px] grid-cols-3 gap-2 rounded-2xl border border-white/[0.08] bg-[#101010] p-4">
    {[{ name: "Browser", Icon: Globe2 }, { name: "Mail", Icon: AppWindow }, { name: "Notes", Icon: AppWindow }].map(({ name, Icon }) => <div key={name} className="flex flex-col items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3"><Icon className="size-6 text-white/65" /><span className="max-w-full truncate text-[9px] text-white/55">{name}</span></div>)}
  </div>;
  if (id === "prayer") return <div className="w-full max-w-[280px] space-y-3 rounded-2xl p-3" style={{ backgroundColor: theme.bg, color: theme.fg }}>
    <div className="border-l-2 p-4" style={{ borderColor: theme.accent }}><p className="text-[9px] uppercase tracking-[.15em] opacity-55">A prayer for the morning</p><p className="mt-3 text-[13px] leading-6 opacity-85">Begin the day with gratitude, patience, and courage for what lies ahead.</p></div>
    <div className="border-t p-4" style={{ borderColor: `color-mix(in srgb, ${theme.fg} 14%, transparent)` }}><p className="text-[9px] uppercase tracking-[.15em]" style={{ color: theme.accent }}>Verse of the day</p><p className="mt-3 font-serif text-[14px] leading-6">“Be still, and know that I am God.”</p><p className="mt-2 text-[9px] opacity-50">Psalm 46:10 - KJV</p></div>
  </div>;
  if (id === "calendar") return <div className="w-full max-w-[265px] border-y border-white/10 py-4"><div className="mb-4 flex items-end justify-between"><span className="text-[22px] font-light tracking-tight">Today</span><span className="text-[10px] text-white/35">MAY / 14</span></div><div className="grid grid-cols-7 gap-y-3 text-center text-[10px] text-white/35">{"MTWTFSS".split("").map((day, i) => <span key={`d${i}`}>{day}</span>)}{Array.from({ length: 21 }, (_, i) => <span key={i} className={i === 13 ? "mx-auto grid size-6 place-items-center rounded-full bg-[#c8c8c8] text-[#151515]" : ""}>{i + 1}</span>)}</div><div className="mt-4 border-t border-white/[0.08] pt-3 text-[10px] text-white/48">10:30 <span className="ml-3 text-white/75">A little breathing room</span></div></div>;
  if (id === "pomodoro") return <div className="flex flex-col items-center"><div className="grid size-44 place-items-center rounded-full border border-[#c8c8c8]/30"><div className="grid size-36 place-items-center rounded-full border border-white/[0.08]"><div className="text-center"><p className="font-mono text-[34px] font-light tabular-nums tracking-tight">25:00</p><p className="mt-1 text-[9px] tracking-[0.14em] text-white/38">FOCUS SESSION</p></div></div></div><div className="mt-4 h-1 w-44 overflow-hidden bg-white/[0.08]"><div className="h-full w-[38%] bg-[#c8c8c8]/70" /></div></div>;
  if (id === "clock") return <div className="text-center"><p className="font-mono text-[46px] font-light tabular-nums tracking-[-0.07em]">09:41<span className="text-[#c8c8c8]">:</span>08</p><p className="mt-2 text-[10px] tracking-[0.16em] text-white/38">THURSDAY Â· YOUR LOCAL TIME</p><div className="mx-auto mt-6 h-px w-44 bg-white/10" /><p className="mt-4 text-[11px] text-white/50">A quieter way to keep time</p></div>;
  if (id === "calculator") return <div className="w-full max-w-[230px]"><p className="mb-3 border-b border-white/10 pb-3 text-right font-mono text-[28px] font-light">1,248<span className="text-white/30">.00</span></p><div className="grid grid-cols-4 gap-2">{["AC", "Â±", "%", "Ã·", "7", "8", "9", "Ã—", "4", "5", "6", "âˆ’", "1", "2", "3", "+", "âŒ«", "0", ".", "="].map((key, i) => <span key={key} className={`grid h-8 place-items-center text-[11px] ${[3, 7, 11, 15, 19].includes(i) ? "bg-[#c8c8c8]/15 text-[#f0f0f0]" : "bg-white/[0.045] text-white/65"}`}>{key}</span>)}</div></div>;
  if (id === "todo") return <div className="w-full max-w-[255px]"><p className="mb-5 text-[18px] font-light">A clear little list</p><div className="space-y-4">{[["Review the week", true], ["Send that note", false], ["Take a proper break", false], ["Pick up groceries", false]].map(([label, done]) => <div key={String(label)} className="flex items-center gap-3"><span className={`grid size-4 place-items-center border ${done ? "border-[#c8c8c8] bg-[#c8c8c8] text-[#171916]" : "border-white/25"}`}>{done ? "âœ“" : ""}</span><span className={`text-[12px] ${done ? "text-white/35 line-through" : "text-white/75"}`}>{label}</span></div>)}</div></div>;
  if (id === "gym") return <div className="w-full max-w-[265px]"><div className="flex items-end justify-between"><div><p className="text-[10px] tracking-[0.12em] text-white/38">TODAY'S TRAINING</p><p className="mt-2 text-[24px] font-light">Upper body</p></div><span className="mb-1 font-mono text-[12px] text-[#c8c8c8]">45 min</span></div><div className="mt-6 space-y-3">{[["Bench press", "3 x 8"], ["Pull-ups", "3 x 10"], ["Shoulder press", "3 x 12"]].map(([exercise, sets]) => <div key={exercise} className="flex items-center justify-between border-b border-white/[0.08] pb-3"><span className="text-[12px] text-white/70">{exercise}</span><span className="font-mono text-[10px] text-white/38">{sets}</span></div>)}</div></div>;
  return <div className="w-full max-w-[265px]"><div className="flex items-end justify-between"><div><p className="text-[10px] tracking-[0.12em] text-white/38">THIS MONTH</p><p className="mt-2 font-mono text-[30px] font-light">$2,480</p></div><span className="mb-2 text-[10px] text-[#c8c8c8]">âˆ’8% spend</span></div><div className="mt-6 flex h-[92px] items-end gap-2 border-b border-white/10">{[34, 49, 38, 62, 46, 78, 57, 88, 52, 68, 42, 59].map((height, i) => <span key={i} className={`flex-1 ${i === 7 ? "bg-[#c8c8c8]" : "bg-[#c8c8c8]/30"}`} style={{ height: `${height}%` }} />)}</div><div className="mt-3 flex justify-between text-[9px] tracking-[0.1em] text-white/30"><span>WEEK 1</span><span>WEEK 4</span></div></div>;
}

function PreviewFace({ theme }: { theme: IslandTheme }) {
  return <span className="flex size-8 shrink-0 flex-col items-center justify-center gap-[3px]">
    <span aria-hidden="true" className="flex items-center gap-[9px]"><span className="size-[3px] rounded-full" style={{ backgroundColor: theme.accent }} /><span className="size-[3px] rounded-full" style={{ backgroundColor: theme.accent }} /></span>
    <span aria-hidden="true" className="flex h-[9px] items-center gap-[2px]">{[3, 5, 8, 6, 4].map((height, index) => <span key={index} className="w-[2px] rounded-full" style={{ height, backgroundColor: theme.fg }} />)}</span>
  </span>;
}

function formatClockTime(date: Date) { return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true }); }
