"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Accessibility,
  AppWindow,
  AudioLines,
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
  Info,
  Keyboard,
  ListChecks,
  Minus,
  Palette,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  Sun,
  Timer,
  Volume2,
  type LucideIcon,
} from "lucide-react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { emit } from "@tauri-apps/api/event";
import { disable, enable, isEnabled } from "@tauri-apps/plugin-autostart";
import packageJson from "@/package.json";
import { useFudgeSettings } from "@/lib/use-fudge-settings";
import { useIslandTheme } from "@/components/island-theme-provider";
import islandThemeStyles from "../island-theme.module.css";
import { getIslandTheme, ISLAND_THEMES, type IslandTheme, type IslandThemeId } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { useBatteryPercentage } from "@/lib/use-battery-percentage";
import { BatteryIndicator } from "@/components/battery-indicator";
import { playButton, playSlider, playSwitch } from "@/lib/uiSound";
import { DEFAULT_PRAYERS, FINANCE_COUNTRIES, getCollapsedContentWidth, MAX_COLLAPSED_CONTENT_COUNT, MAX_PRAYER_TEXT_LENGTH, MAX_PRAYER_TITLE_LENGTH, normalizeCollapsedContent, normalizeMusicContent, POMODORO_ALARM_SOUNDS, REQUIRED_MUSIC_CONTENT, resetFudgeSettingsSection, type CollapsedContent, type ExpandedIslandFeature, type FinanceCountry, type FudgeSettings, type MusicContent, type PrayerPeriod, type SettingsSectionId } from "@/lib/fudge-settings";
import { findHotkeyConflict, hotkeyFromEvent } from "@/lib/hotkeys";

type SectionId = Exclude<SettingsSectionId, "all"> | "about" | "advanced";
type SectionItem = { id: SectionId; label: string; icon: LucideIcon; description: string };
const expandedFeatureOptions: { id: ExpandedIslandFeature; label: string }[] = [
  { id: "calendar", label: "Calendar" }, { id: "pomodoro", label: "Pomodoro" },
  { id: "clock", label: "Clock" }, { id: "apps", label: "Apps & sites" },
  { id: "battery", label: "Battery" }, { id: "volume", label: "Volume" },
  { id: "brightness", label: "Brightness" }, { id: "calculator", label: "Calculator" },
  { id: "todo", label: "To-do list" }, { id: "finance", label: "Finance" },
  { id: "gym", label: "Gym Buddy" },
  { id: "prayer", label: "Prayer" },
  { id: "music", label: "Music" },
];
const isExpandedIslandFeature = (value: string): value is ExpandedIslandFeature => expandedFeatureOptions.some(({ id }) => id === value);

const sections: { label: string; items: SectionItem[] }[] = [
  { label: "Preferences", items: [
    { id: "general", label: "General", icon: Settings2, description: "Launch behavior" },
    { id: "island", label: "Island", icon: AppWindow, description: "Window behavior and pages" },
    { id: "appearance", label: "Appearance", icon: Palette, description: "Island style and collapsed layout" },
    { id: "music-settings", label: "Music settings", icon: AudioLines, description: "Now-playing display and waveform" },
    { id: "audio", label: "Audio", icon: Volume2, description: "Interface and alarm sounds" },
    { id: "accessibility", label: "Accessibility", icon: Accessibility, description: "Motion and keyboard use" },
    { id: "shortcuts", label: "Shortcuts", icon: Keyboard, description: "Keyboard shortcuts" },
    { id: "privacy", label: "Privacy & data", icon: ShieldCheck, description: "Local data and permissions" },
    { id: "advanced", label: "Advanced", icon: Settings2, description: "Reset preferences" },
    { id: "about", label: "About", icon: Info, description: "Fudge version and local storage" },
  ] },
  { label: "Island pages", items: [
    { id: "calendar", label: "Calendar", icon: CalendarDays, description: "A quick look at your day" },
    { id: "pomodoro", label: "Pomodoro", icon: Timer, description: "Focus sessions and breaks" },
    { id: "clock", label: "Clock", icon: Clock3, description: "Alarm sound effects for Clock and Pomodoro" },
    { id: "music", label: "Music page", icon: AudioLines, description: "Music controls on the Island" },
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
];
const navigationItems = sections.flatMap((group) => group.items);
const fixedNavigationIds: SectionId[] = ["general", "island", "appearance", "music-settings", "audio", "accessibility", "shortcuts", "privacy", "advanced", "about"];
const settingSearchIndex: { label: string; keywords: string; section: SectionId; targetId: string }[] = [
  { label: "Launch at startup", keywords: "launch startup autostart open windows", section: "general", targetId: "setting-launch-at-startup" },
  { label: "Always on top", keywords: "topmost window", section: "island", targetId: "setting-always-on-top" },
  { label: "Auto-hide Island", keywords: "hide island hover top edge reveal collapse", section: "island", targetId: "setting-hide-when-collapsed" },
  { label: "Island pages", keywords: "carousel reorder visibility show hide pages", section: "island", targetId: "setting-island-pages" },
  { label: "Island theme", keywords: "color theme palette preview", section: "appearance", targetId: "setting-island-theme" },
  { label: "Island style", keywords: "classic floating position edge", section: "appearance", targetId: "setting-island-style" },
  { label: "Collapsed content", keywords: "idle face time battery compact", section: "appearance", targetId: "setting-collapsed-content" },
  { label: "Music content", keywords: "playing track artwork waveform", section: "music-settings", targetId: "setting-music-content" },
  { label: "Waveform", keywords: "music color random animate", section: "music-settings", targetId: "setting-wave-controls" },
  { label: "Reduce motion", keywords: "accessibility animation transition", section: "accessibility", targetId: "setting-reduce-motion" },
  { label: "Pomodoro durations", keywords: "focus short long break minutes", section: "pomodoro", targetId: "setting-pomodoro-durations" },
  { label: "Interface sound effects", keywords: "button island volume brightness sound", section: "audio", targetId: "setting-ui-sounds" },
  { label: "Pomodoro sound", keywords: "alarm countdown volume", section: "audio", targetId: "setting-pomodoro-sound" },
  { label: "Clock alarm", keywords: "clock volume sound preview", section: "audio", targetId: "setting-clock-alarm" },
  { label: "Finance country", keywords: "currency philippines", section: "finance", targetId: "setting-finance-country" },
  { label: "Hide Finance amounts", keywords: "privacy screen share finance", section: "finance", targetId: "setting-finance-privacy" },
  { label: "Morning prayer", keywords: "edit customize title text default", section: "prayer", targetId: "setting-prayer-morning" },
  { label: "Evening prayer", keywords: "edit customize title text default", section: "prayer", targetId: "setting-prayer-evening" },
  { label: "Website icon fallback", keywords: "favicon google apps sites", section: "apps", targetId: "setting-icon-fallback" },
  { label: "Clear icon cache", keywords: "refresh icons apps sites cache", section: "apps", targetId: "setting-icon-cache" },
  { label: "Finance shortcut", keywords: "hotkey keyboard quick add expense", section: "shortcuts", targetId: "setting-finance-shortcut" },
  { label: "Context shortcuts", keywords: "calculator gym escape space f9", section: "shortcuts", targetId: "setting-context-shortcuts" },
  { label: "Export or clear data", keywords: "privacy delete download chat history", section: "privacy", targetId: "setting-local-data" },
  { label: "Reset preferences", keywords: "defaults reset", section: "advanced", targetId: "setting-reset-all" },
  { label: "Version", keywords: "about support license updates", section: "about", targetId: "setting-app-version" },
  ...expandedFeatureOptions.map(({ id, label }) => ({
    label: `Show ${label} page`,
    keywords: `${label} page carousel visibility show hide`,
    section: id,
    targetId: `setting-feature-${id}`,
  })),
];

export default function SettingsPage() {
  const { settings, saveSettings, storageError } = useFudgeSettings();
  const { themeId, setTheme } = useIslandTheme();
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [activeSection, setActiveSection] = useState<SectionId>("appearance");
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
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
  const fixedNavigationItems = fixedNavigationIds.flatMap((id) => {
    const item = navigationItemById.get(id);
    return item ? [item] : [];
  });
  const orderedFeatureItems = orderedFeatureIds.flatMap((id) => {
    const item = navigationItemById.get(id);
    return item ? [item] : [];
  });
  const searchResults = searchQuery.trim()
    ? settingSearchIndex.filter((item) => `${item.label} ${item.keywords} ${item.section}`.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : [];
  const openSearchResult = (result: (typeof settingSearchIndex)[number]) => {
    setActiveSection(result.section);
    setSearchQuery("");
    window.setTimeout(() => {
      const target = document.getElementById(result.targetId);
      target?.scrollIntoView({ behavior: settings.reduceMotion ? "auto" : "smooth", block: "center" });
      if (target instanceof HTMLElement) {
        target.focus({ preventScroll: true });
        target.classList.add("settings-search-highlight");
        window.setTimeout(() => target.classList.remove("settings-search-highlight"), 1000);
      }
    }, 80);
  };
  const resetActiveSection = () => {
    if (activeSection === "about") return;
    const resetId: SettingsSectionId = activeSection === "advanced" ? "all" : activeSection;
    saveSettings(resetFudgeSettingsSection(settings, resetId));
    setConfirmReset(false);
  };
  const renderNavigationItem = (item: SectionItem, reorderable: boolean) => {
    const { id, label, icon: Icon } = item;
    const featureId = reorderable && isExpandedIslandFeature(id) ? id : null;
    return <div key={id} data-sidebar-feature-id={featureId ?? undefined} className={`group relative rounded-md ${featureId !== null && draggedFeatureId === featureId ? "opacity-50" : ""}`}>
      <button type="button" aria-current={activeSection === id ? "page" : undefined} onClick={() => setActiveSection(id)}
        style={featureId !== null && dropTargetFeatureId === featureId ? { backgroundColor: "rgba(255,255,255,0.12)" } : undefined}
        className={`group relative flex w-full items-center gap-3 rounded-md py-[9px] pl-3 pr-9 text-left text-[12px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60 ${activeSection === id ? "bg-white/[0.08] text-white" : "text-white/75 hover:bg-white/[0.035] hover:text-white"}`}>
        {activeSection === id && <span className="absolute bottom-2 left-0 top-2 w-px bg-white/80" />}
        <Icon className={`size-[15px] shrink-0 ${activeSection === id ? "text-white" : "text-white/60"}`} strokeWidth={1.7} />
        <span className="truncate">{label}</span>
      </button>
      {featureId && settings.expandedIslandFeatures.includes(featureId) && <button type="button" data-sound="skip" aria-label={`Reorder ${label} in Island`} title="Drag to reorder; use arrow keys to move" onPointerDown={(event) => {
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
      }} className={`absolute right-1 top-1/2 grid size-6 -translate-y-1/2 touch-none select-none cursor-grab place-items-center rounded text-white/50 transition-opacity hover:bg-white/[0.07] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70 active:cursor-grabbing ${draggedFeatureId === featureId ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"}`}>
        <GripVertical aria-hidden="true" className="size-3.5" />
      </button>}
    </div>;
  };
  const resettable = activeSection !== "about" && activeSection !== "advanced" && activeSection !== "privacy";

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
        <div className="mb-4 px-1">
          <label className="flex h-9 items-center gap-2 rounded-md border border-white/[0.1] bg-white/[0.025] px-2.5 focus-within:border-white/30">
            <Search aria-hidden="true" className="size-3.5 shrink-0 text-white/50" />
            <input value={searchQuery} onChange={(event) => setSearchQuery(event.currentTarget.value)} placeholder="Search settings" aria-label="Search settings" className="min-w-0 flex-1 bg-transparent text-[10px] text-white outline-none placeholder:text-white/50" />
          </label>
          {searchQuery.trim() && <div role="listbox" aria-label="Matching settings" className="mt-1 max-h-52 overflow-y-auto rounded-md border border-white/[0.1] bg-[#191919] p-1">
            {searchResults.map((result) => <button key={`${result.section}-${result.targetId}`} type="button" role="option" aria-selected={false} onClick={() => openSearchResult(result)} className="block w-full rounded px-2 py-2 text-left text-[10px] text-white/70 hover:bg-white/[0.06] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60">{result.label}<span className="ml-1.5 text-white/50">· {navigationItemById.get(result.section)?.label}</span></button>)}
            {searchResults.length === 0 && <p className="px-2 py-3 text-[10px] text-white/50">No matching settings.</p>}
          </div>}
        </div>
        <nav aria-label="Settings sections" className="settings-sidebar-scroll flex-1 overflow-y-auto">
          <p className="mb-1 px-2 text-[9px] tracking-[0.12em] text-white/50">Preferences</p>
          <div className="space-y-1">{fixedNavigationItems.map((item) => renderNavigationItem(item, false))}</div>
          <div className="mb-1 mt-5 flex items-center justify-between px-2">
            <span className="text-[9px] tracking-[0.12em] text-white/50">Island pages</span>
            <button type="button" aria-label="Sort enabled Island features A to Z" title="Sort enabled Island features A to Z" onClick={sortIslandFeaturesAlphabetically}
              className="rounded px-2 py-1 text-[10px] text-white/50 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70">A–Z</button>
          </div>
          <div className="space-y-1">{orderedFeatureItems.map((item) => renderNavigationItem(item, true))}</div>
        </nav>
        <div className="mt-5 border-t border-white/[0.07] px-2 pt-4"><p className="text-[10px] text-white/50">Preferences stored on this device</p><p className="mt-1 text-[9px] text-white/50">Version {packageJson.version}</p></div>
      </aside>

      <section className="min-w-0 flex-1 overflow-y-auto px-7 py-7 sm:px-9 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-[1040px]">
          <header className="mb-7 flex items-end justify-between gap-6 border-b border-white/[0.09] pb-5">
            <div><p className="mb-2 text-[10px] text-white/50">Settings</p><h1 className="text-[27px] font-medium tracking-[-0.045em]">{activeItem.label}</h1><p className="mt-1.5 max-w-xl text-[12px] leading-5 text-white/55">{activeSection === "appearance" ? "Set the tone for your desktop Island." : activeItem.description}</p></div>
            <div className="flex items-center gap-4">
              <span className="hidden pb-1 font-mono text-[11px] tabular-nums text-white/50 sm:block">{formatClockTime(currentTime)}</span>
              {resettable && <button type="button" onClick={() => setConfirmReset(true)} className="flex h-9 items-center gap-2 border border-white/[0.12] px-3 text-[10px] text-white/65 transition-colors hover:bg-white/[0.05] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70"><RotateCcw aria-hidden="true" className="size-3" />Reset section</button>}
            </div>
          </header>

          {storageError && <p role="alert" className="mb-5 max-w-[760px] border border-amber-300/25 bg-amber-300/[0.06] px-3 py-2.5 text-[11px] leading-5 text-amber-100/85">{storageError}</p>}
          {confirmReset && <div role="alertdialog" aria-label="Confirm settings reset" className="mb-5 flex max-w-[760px] flex-wrap items-center justify-between gap-3 border border-white/[0.14] bg-white/[0.035] px-4 py-3">
            <p className="text-[11px] text-white/75">Reset {activeSection === "advanced" ? "all preferences" : `${activeItem.label} preferences`} to defaults? Your saved feature data will stay.</p>
            <div className="flex gap-2"><button type="button" onClick={() => setConfirmReset(false)} className="h-8 px-3 text-[10px] text-white/55 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70">Cancel</button><button type="button" onClick={resetActiveSection} className="h-8 border border-white/20 px-3 text-[10px] text-white hover:bg-white/[0.07] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70">Reset</button></div>
          </div>}

          {activeSection === "appearance" ? <AppearanceSettings settings={settings} saveSettings={saveSettings} currentTime={currentTime} themeId={themeId} setTheme={setTheme} />
            : activeSection === "music-settings" ? <MusicSettings settings={settings} saveSettings={saveSettings} />
            : activeSection === "general" ? <GeneralSettings settings={settings} saveSettings={saveSettings} />
              : activeSection === "island" ? <IslandSettings settings={settings} saveSettings={saveSettings} />
                : activeSection === "audio" ? <AudioSettings settings={settings} saveSettings={saveSettings} />
                  : activeSection === "accessibility" ? <AccessibilitySettings settings={settings} saveSettings={saveSettings} />
                  : activeSection === "shortcuts" ? <ShortcutsSettings settings={settings} saveSettings={saveSettings} />
                    : activeSection === "advanced" ? <AdvancedSettings onReset={() => setConfirmReset(true)} />
                      : activeSection === "about" ? <AboutSettings />
                        : activeSection === "apps" ? <AppsSettings settings={settings} saveSettings={saveSettings} />
                          : activeSection === "privacy" ? <PrivacyDataSettings />
                            : activeSection === "pomodoro" ? <PomodoroSettings settings={settings} saveSettings={saveSettings} />
                              : activeSection === "clock" ? <FeaturePageSettings item={activeItem} featureId="clock" settings={settings} saveSettings={saveSettings} />
                                : activeSection === "finance" ? <FinanceSettings settings={settings} saveSettings={saveSettings} />
                                  : activeSection === "prayer" ? <PrayerSettings settings={settings} saveSettings={saveSettings} />
                                    : <FeaturePageSettings item={activeItem} featureId={activeSection as ExpandedIslandFeature} settings={settings} saveSettings={saveSettings} />}
        </div>
      </section>
    </main>
  );
}

function SettingsSwitch({ id, label, description, checked, onChange, disabled = false, disabledReason }: {
  id?: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  disabledReason?: string;
}) {
  return <div id={id} tabIndex={-1} className="flex min-h-[72px] items-center justify-between gap-6 border-y border-white/[0.08] py-4">
    <div className="min-w-0"><p className="text-[12px] font-medium text-white/85">{label}</p><p className="mt-1 text-[10px] leading-5 text-white/50">{disabled && disabledReason ? disabledReason : description}</p></div>
    <button type="button" role="switch" aria-label={label} aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} className={`relative h-[20px] w-9 shrink-0 rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70 disabled:cursor-not-allowed disabled:opacity-40 ${checked ? "bg-white" : "bg-white/25"}`}>
      <span aria-hidden="true" className={`absolute top-[3px] size-3.5 rounded-full transition-[left,background-color] ${checked ? "left-[19px] bg-[#111111]" : "left-[3px] bg-white/75"}`} />
    </button>
  </div>;
}

function GeneralSettings({ settings, saveSettings }: { settings: FudgeSettings; saveSettings: (next: FudgeSettings) => boolean }) {
  const [startupStatus, setStartupStatus] = useState<"loading" | "enabled" | "disabled" | "unavailable" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void (async () => {
      if (!isTauri()) {
        if (active) setStartupStatus("unavailable");
        return;
      }
      try {
        const enabled = await isEnabled();
        if (active) setStartupStatus(enabled ? "enabled" : "disabled");
      } catch {
        if (active) setStartupStatus("error");
      }
    })();
    return () => { active = false; };
  }, []);

  const updateStartup = async (enabled: boolean) => {
    setError(null);
    try {
      const previous = await isEnabled();
      if (previous !== enabled) {
        if (enabled) await enable();
        else await disable();
      }
      if (!saveSettings({ ...settings, launchAtStartup: enabled })) {
        if (previous !== enabled) {
          if (previous) await enable();
          else await disable();
        }
        setError("The startup preference could not be saved.");
        return;
      }
      setStartupStatus(enabled ? "enabled" : "disabled");
    } catch (reason) {
      setError(reason instanceof Error ? `Windows could not update startup behavior: ${reason.message}` : "Windows could not update startup behavior.");
    }
  };

  return <section className="max-w-[720px]">
    <SettingsSwitch id="setting-launch-at-startup" label="Launch at startup" description="Start Fudge when you sign in to Windows." checked={settings.launchAtStartup} onChange={(enabled) => void updateStartup(enabled)} disabled={!isTauri() || startupStatus === "loading"} disabledReason="Available in the Windows desktop app." />
    <p className="mt-3 text-[10px] text-white/50" aria-live="polite">{startupStatus === "enabled" ? "Windows startup is enabled." : startupStatus === "disabled" ? "Windows startup is disabled." : startupStatus === "error" ? "Windows could not read startup status." : startupStatus === "loading" ? "Checking Windows startup status…" : "Startup controls are available in the desktop app."}</p>
    {error && <p role="alert" className="mt-2 text-[10px] text-amber-100/85">{error}</p>}
  </section>;
}

function IslandSettings({ settings, saveSettings }: { settings: FudgeSettings; saveSettings: (next: FudgeSettings) => boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [sortMessage, setSortMessage] = useState<string | null>(null);
  const setAlwaysOnTop = async (enabled: boolean) => {
    setError(null);
    try {
      await invoke("set_island_always_on_top", { enabled });
      if (!saveSettings({ ...settings, alwaysOnTop: enabled })) {
        await invoke("set_island_always_on_top", { enabled: settings.alwaysOnTop });
        setError("The preference could not be saved, so the Island window setting was restored.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? `Could not update the Island window: ${reason.message}` : "Could not update the Island window.");
    }
  };
  const sortAlphabetically = () => {
    const sorted = [...settings.expandedIslandFeatures].sort((a, b) => {
      const labelA = expandedFeatureOptions.find((option) => option.id === a)?.label ?? a;
      const labelB = expandedFeatureOptions.find((option) => option.id === b)?.label ?? b;
      return labelA.localeCompare(labelB);
    });
    if (saveSettings({ ...settings, expandedIslandFeatures: sorted })) setSortMessage("Island pages sorted A–Z.");
    else setSortMessage("Could not save the new page order.");
  };
  return <section className="max-w-[720px]">
    <SettingsSwitch id="setting-always-on-top" label="Always on top" description="Keep the Island above other windows." checked={settings.alwaysOnTop} onChange={(enabled) => void setAlwaysOnTop(enabled)} disabled={!isTauri()} disabledReason="Available in the Windows desktop app." />
    <SettingsSwitch id="setting-hide-when-collapsed" label="Auto-hide Island" description="Keep the Island hidden while idle. Move your pointer to the top edge to reveal it; expand it to keep it visible while you use it." checked={settings.hideWhenCollapsed} onChange={(enabled) => {
      if (saveSettings({ ...settings, hideWhenCollapsed: enabled }) && isTauri()) {
        void emit("fudge-auto-hide-updated", { enabled }).catch((reason) => console.error("Could not update Island auto-hide:", reason));
      }
    }} disabled={!isTauri()} disabledReason="Available in the Windows desktop app." />
    {error && <p role="alert" className="mt-2 text-[10px] text-amber-100/85">{error}</p>}
    <div id="setting-island-pages" tabIndex={-1} className="mt-7 border-y border-white/[0.08] py-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h2 className="text-[12px] font-medium">Page order</h2><p className="mt-1.5 text-[10px] leading-5 text-white/50">Drag enabled pages in the sidebar, or focus one and use the arrow keys.</p></div>
        <button type="button" onClick={sortAlphabetically} className="h-9 border border-white/[0.14] px-3 text-[10px] text-white/70 hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70">Sort A–Z</button>
      </div>
      {sortMessage && <p role="status" className="mt-2 text-[10px] text-white/50">{sortMessage}</p>}
    </div>
  </section>;
}

function AccessibilitySettings({ settings, saveSettings }: { settings: FudgeSettings; saveSettings: (next: FudgeSettings) => void }) {
  return <section id="setting-reduce-motion" tabIndex={-1} className="max-w-[720px]">
    <SettingsSwitch label="Reduce motion" description="Limit Island and Settings animations. Windows reduced-motion preferences are also respected." checked={settings.reduceMotion} onChange={(enabled) => saveSettings({ ...settings, reduceMotion: enabled })} />
    <p className="mt-4 text-[10px] leading-5 text-white/50">Settings controls support keyboard focus and screen readers.</p>
  </section>;
}

function ShortcutsSettings({ settings, saveSettings }: { settings: FudgeSettings; saveSettings: (next: FudgeSettings) => boolean }) {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const capture = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!recording) return;
    event.preventDefault();
    const keyboardEvent = event.nativeEvent;
    if (keyboardEvent.key === "Escape") { setRecording(false); setError(null); return; }
    const shortcut = hotkeyFromEvent(keyboardEvent);
    if (!shortcut) { setError("Press a key combination, not only a modifier."); return; }
    const conflict = findHotkeyConflict(shortcut);
    if (conflict) { setError(conflict); return; }
    if (!saveSettings({ ...settings, financeQuickAddShortcut: shortcut })) {
      setError("The shortcut could not be saved.");
      return;
    }
    setRecording(false);
    setError(null);
  };
  return <section className="max-w-[720px]">
    <div id="setting-finance-shortcut" tabIndex={-1} className="flex flex-wrap items-center justify-between gap-5 border-y border-white/[0.08] py-5">
      <div><h2 className="text-[12px] font-medium">Finance quick add</h2><p className="mt-1.5 text-[10px] leading-5 text-white/50">Works while the Island window is focused; it is not a Windows-global shortcut.</p></div>
      <button type="button" onClick={() => { setRecording(true); setError(null); }} onKeyDown={capture} className="min-w-[155px] border border-white/[0.14] px-3 py-2 text-[11px] text-white/80 hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70">
        {recording ? "Press a shortcut…" : <kbd>{settings.financeQuickAddShortcut}</kbd>}
      </button>
    </div>
    {recording && <p className="mt-2 text-[10px] text-white/50">Press Escape to cancel.</p>}
    {error && <p role="alert" className="mt-2 text-[10px] text-amber-100/85">{error}</p>}
    <div id="setting-context-shortcuts" tabIndex={-1} className="mt-7 border-y border-white/[0.08] py-4">
      <h2 className="text-[12px] font-medium">Context shortcuts</h2>
      <ul className="mt-3 space-y-2 text-[10px] text-white/55">
        <li className="flex justify-between gap-4"><span>Calculator · change sign</span><kbd>F9</kbd></li>
        <li className="flex justify-between gap-4"><span>Gym Buddy · collapse</span><kbd>Escape</kbd></li>
        <li className="flex justify-between gap-4"><span>Gym Buddy · complete a set</span><kbd>Space</kbd></li>
      </ul>
    </div>
  </section>;
}

function FeaturePageSettings({ item, featureId, settings, saveSettings }: {
  item: SectionItem;
  featureId: ExpandedIslandFeature;
  settings: FudgeSettings;
  saveSettings: (next: FudgeSettings) => void;
}) {
  const enabled = settings.expandedIslandFeatures.includes(featureId);
  return <section className="max-w-[720px]">
    <SettingsSwitch id={`setting-feature-${featureId}`} label={`Show ${item.label} page`} description="Add this page to the Island carousel." checked={enabled} onChange={(show) => {
      const expandedIslandFeatures = show
        ? [...settings.expandedIslandFeatures, featureId]
        : settings.expandedIslandFeatures.filter((id) => id !== featureId);
      saveSettings({ ...settings, expandedIslandFeatures });
    }} />
    {featureId === "gym" && <p className="mt-4 text-[10px] leading-5 text-white/50">Workout goals and equipment are configured inside Gym Buddy.</p>}
  </section>;
}

function PrayerSettings({ settings, saveSettings }: {
  settings: FudgeSettings;
  saveSettings: (next: FudgeSettings) => boolean;
}) {
  const updatePrayer = (period: PrayerPeriod, field: "title" | "text", value: string) => {
    saveSettings({
      ...settings,
      dailyPrayers: {
        ...settings.dailyPrayers,
        [period]: { ...settings.dailyPrayers[period], [field]: value },
      },
    });
  };
  const restoreDefault = (period: PrayerPeriod) => {
    saveSettings({
      ...settings,
      dailyPrayers: {
        ...settings.dailyPrayers,
        [period]: { ...DEFAULT_PRAYERS[period] },
      },
    });
  };

  return <section className="max-w-[760px]">
    <FeatureVisibilityControl featureId="prayer" label="Show Prayer page" settings={settings} saveSettings={saveSettings} />
    {(["morning", "evening"] as const).map((period) => {
      const prayer = settings.dailyPrayers[period];
      const defaultPrayer = DEFAULT_PRAYERS[period];
      const isDefault = prayer.title === defaultPrayer.title && prayer.text === defaultPrayer.text;
      const label = period === "morning" ? "Morning prayer" : "Evening prayer";
      return <section key={period} id={`setting-prayer-${period}`} tabIndex={-1} className="max-w-[680px] border-b border-white/[0.08] py-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[13px] font-medium">{label}</h2>
          <button type="button" aria-label={`Restore default ${period} prayer`} title="Replace your edits with the built-in prayer." disabled={isDefault} onClick={() => restoreDefault(period)} className="h-8 border border-white/[0.14] px-3 text-[10px] text-white/70 transition-colors hover:bg-white/[0.05] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70 disabled:cursor-not-allowed disabled:opacity-40">Add default prayer</button>
        </div>
        <label className="mb-4 block">
          <span className="mb-1.5 block text-[11px] font-medium">{label} title</span>
          <input aria-label={`${label} title`} value={prayer.title} maxLength={MAX_PRAYER_TITLE_LENGTH} onChange={(event) => updatePrayer(period, "title", event.currentTarget.value)} className="h-10 w-full border border-white/[0.14] bg-white/[0.025] px-3 text-[11px] text-white outline-none focus-visible:border-white/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-medium">{label} text</span>
          <textarea aria-label={`${label} text`} value={prayer.text} maxLength={MAX_PRAYER_TEXT_LENGTH} rows={6} onChange={(event) => updatePrayer(period, "text", event.currentTarget.value)} className="min-h-36 w-full resize-y border border-white/[0.14] bg-white/[0.025] px-3 py-2.5 text-[11px] leading-5 text-white outline-none focus-visible:border-white/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60" />
        </label>
        <p className="mt-1.5 text-right text-[10px] text-white/50">{prayer.text.length}/{MAX_PRAYER_TEXT_LENGTH}</p>
      </section>;
    })}
  </section>;
}

function AppsSettings({ settings, saveSettings }: { settings: FudgeSettings; saveSettings: (next: FudgeSettings) => void }) {
  const [cacheStatus, setCacheStatus] = useState<string | null>(null);
  const enabled = settings.allowThirdPartyFaviconFallback;
  const clearCache = async () => {
    setCacheStatus(null);
    try {
      await invoke("clear_icon_cache");
      setCacheStatus("Icon cache cleared. Icons will be fetched again when needed.");
    } catch (reason) {
      setCacheStatus(reason instanceof Error ? `Could not clear the icon cache: ${reason.message}` : "Could not clear the icon cache.");
    }
  };
  return <section className="max-w-[760px]">
    <FeatureVisibilityControl featureId="apps" label="Show Apps & Sites page" settings={settings} saveSettings={saveSettings} />
    <SettingsSwitch id="setting-icon-fallback" label="Third-party favicon fallback" description="If a site has no icon, Fudge may send its hostname to Google’s favicon service." checked={enabled} onChange={(value) => saveSettings({ ...settings, allowThirdPartyFaviconFallback: value })} />
    <div id="setting-icon-cache" tabIndex={-1} className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] py-5">
      <div><h2 className="text-[12px] font-medium">Icon cache</h2><p className="mt-1.5 text-[10px] text-white/50">Remove cached app and website icons; they are recreated when needed.</p></div>
      <button type="button" disabled={!isTauri()} onClick={() => void clearCache()} className="h-9 border border-white/[0.14] px-3 text-[10px] text-white/70 hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70 disabled:cursor-not-allowed disabled:opacity-40">Clear cache</button>
    </div>
    {!isTauri() && <p className="mt-2 text-[10px] text-white/50">Icon cache controls are available in the Windows desktop app.</p>}
    {cacheStatus && <p role="status" className="mt-2 text-[10px] text-white/55">{cacheStatus}</p>}
  </section>;
}

function PrivacyDataSettings() {
  const [confirmClear, setConfirmClear] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const ownedStorageKeys = () => Object.keys(localStorage).filter((key) => key.startsWith("fudge-") || key === "island-theme");
  const exportData = () => {
    setMessage(null);
    try {
      const data = Object.fromEntries(ownedStorageKeys().map((key) => [key, localStorage.getItem(key)]));
      const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), data }, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `fudge-local-data-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setMessage("Local Fudge data exported.");
    } catch (reason) {
      setMessage(reason instanceof Error ? `Could not export local data: ${reason.message}` : "Could not export local data.");
    }
  };
  const clearChat = () => {
    try {
      localStorage.removeItem("fudge-chat");
      window.dispatchEvent(new Event("fudge-chat-cleared"));
      setMessage("Chat history cleared.");
    } catch (reason) {
      setMessage(reason instanceof Error ? `Could not clear chat history: ${reason.message}` : "Could not clear chat history.");
    }
  };
  const clearAllData = async () => {
    setMessage(null);
    try {
      for (const key of ownedStorageKeys()) localStorage.removeItem(key);
      if (isTauri()) await invoke("reload_island_window");
      window.location.reload();
    } catch (reason) {
      setMessage(reason instanceof Error ? `Local data was removed, but the Island could not reload: ${reason.message}` : "Local data was removed, but the Island could not reload.");
    }
  };
  return <section className="max-w-[760px]">
    <div id="setting-local-data" tabIndex={-1} className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
      <div className="flex flex-wrap items-center justify-between gap-4 py-5">
        <div><h2 className="text-[12px] font-medium">Export local data</h2><p className="mt-1.5 text-[10px] text-white/50">Save Fudge-owned browser storage as a JSON file. The icon cache is separate.</p></div>
        <button type="button" onClick={exportData} className="h-9 border border-white/[0.14] px-3 text-[10px] text-white/70 hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70">Export data</button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 py-5">
        <div><h2 className="text-[12px] font-medium">Chat history</h2><p className="mt-1.5 text-[10px] text-white/50">Remove saved local chat messages.</p></div>
        <button type="button" onClick={clearChat} className="h-9 border border-white/[0.14] px-3 text-[10px] text-white/70 hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70">Clear history</button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 py-5">
        <div><h2 className="text-[12px] font-medium">Clear local data</h2><p className="mt-1.5 text-[10px] text-white/50">Delete Fudge preferences, chat, shortcuts, and feature records from this device.</p></div>
        <button type="button" onClick={() => setConfirmClear(true)} className="h-9 border border-white/[0.18] px-3 text-[10px] text-white/75 hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70">Clear all data</button>
      </div>
    </div>
    {confirmClear && <div role="alertdialog" aria-label="Confirm data deletion" className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-white/[0.14] bg-white/[0.035] px-4 py-3">
      <p className="text-[11px] text-white/75">Delete all Fudge-owned local data? This cannot be undone.</p>
      <div className="flex gap-2"><button type="button" onClick={() => setConfirmClear(false)} className="h-8 px-3 text-[10px] text-white/55 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70">Cancel</button><button type="button" onClick={() => void clearAllData()} className="h-8 border border-white/20 px-3 text-[10px] text-white hover:bg-white/[0.07] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70">Delete data</button></div>
    </div>}
    {message && <p role="status" className="mt-3 text-[10px] text-white/55">{message}</p>}
    <p className="mt-5 text-[10px] leading-5 text-white/50">Camera, microphone, and notification permissions are not requested by the active Island features.</p>
  </section>;
}

function AdvancedSettings({ onReset }: { onReset: () => void }) {
  return <section id="setting-reset-all" tabIndex={-1} className="max-w-[720px] border-y border-white/[0.08] py-5">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><h2 className="text-[12px] font-medium">Reset all preferences</h2><p className="mt-1.5 text-[10px] text-white/50">Restore defaults without deleting saved feature data.</p></div>
      <button type="button" onClick={onReset} className="h-9 border border-white/[0.14] px-3 text-[10px] text-white/70 hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70">Reset all settings</button>
    </div>
  </section>;
}

function AboutSettings() {
  return <section id="setting-app-version" tabIndex={-1} className="max-w-[720px] border-y border-white/[0.08] py-5">
    <div className="flex items-center justify-between gap-4"><h2 className="text-[12px] font-medium">Fudge version</h2><span className="font-mono text-[11px] text-white/65">{packageJson.version}</span></div>
    <p className="mt-3 text-[10px] leading-5 text-white/50">Preferences and feature data are stored on this device. Website icon lookup and currency conversion may contact external services.</p>
  </section>;
}

function FeatureVisibilityControl({ featureId, label, settings, saveSettings }: {
  featureId: ExpandedIslandFeature;
  label: string;
  settings: FudgeSettings;
  saveSettings: (next: FudgeSettings) => void;
}) {
  const enabled = settings.expandedIslandFeatures.includes(featureId);
  return <SettingsSwitch id={`setting-feature-${featureId}`} label={label} description="Add this page to the Island carousel." checked={enabled} onChange={(show) => {
    const expandedIslandFeatures = show
      ? [...settings.expandedIslandFeatures, featureId]
      : settings.expandedIslandFeatures.filter((id) => id !== featureId);
    saveSettings({ ...settings, expandedIslandFeatures });
  }} />;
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
  const contentWidth = Math.max(settings.islandStyle === "classic" ? 206 : 0, getCollapsedContentWidth(collapsedContents));
  const toggleCollapsedContent = (content: CollapsedContent) => {
    const selected = collapsedContents.includes(content);
    if (selected && collapsedContents.length <= 1) return;
    if (!selected && collapsedContents.length >= MAX_COLLAPSED_CONTENT_COUNT) return;
    const collapsedContent = selected
      ? collapsedContents.filter((item) => item !== content)
      : [...collapsedContents, content];
    saveSettings({ ...settings, collapsedContent: normalizeCollapsedContent(collapsedContent) });
  };
  return <div className="grid max-w-[760px] gap-9 pb-8">
    <section>
      <div className="mb-4"><h2 className="text-[13px] font-medium">Island preview</h2><p className="mt-1 text-[11px] text-white/50">A live look at the top of your screen</p></div>
      <div aria-hidden="true" className="relative flex h-[250px] items-start justify-center overflow-hidden border border-white/[0.08] bg-[#0b0b0b]">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/wallpaper.jpg')" }} />
        <div className="absolute inset-0 bg-black/20" />
      <span data-theme={themeId} data-style={settings.islandStyle} style={{ width: contentWidth, height: settings.islandStyle === "classic" ? 36 : 34, marginTop: settings.islandStyle === "floating" ? 28 : 0, "--bg": selectedTheme.bg, "--fg": selectedTheme.fg, "--ac": selectedTheme.accent, "--f": "24px" } as CSSProperties} className={`${islandThemeStyles.themePreviewIsland} relative z-10`}>
          <div className={`flex items-center justify-center ${collapsedContents.length > 1 ? "gap-[50px]" : ""}`}>{collapsedContents.map((content) => content === "face" ? <PreviewFace key={content} theme={selectedTheme} /> : content === "time" ? <time key={content} className="w-[66px] shrink-0 text-center font-mono text-[10px] font-medium tabular-nums text-[color:var(--fg)]">{formatClockTime(currentTime)}</time> : <span key={content} className="flex items-center gap-1.5 text-[color:var(--fg)]"><BatteryIndicator percentage={batteryPercentage} /><span className="font-mono text-[10px] font-medium tabular-nums">{batteryPercentage === null ? "--" : `${batteryPercentage}%`}</span></span>)}</div>
        </span>
      </div>
      <IslandThemePicker themeId={themeId} setTheme={setTheme} />
      <div id="setting-collapsed-content" tabIndex={-1} className="mt-6">
        <div className="mb-3 flex items-end justify-between gap-4"><div><h3 className="text-[12px] font-medium">When idle</h3><p className="mt-1 text-[10px] text-white/50">Choose what stays visible in the collapsed island.</p></div><span className="shrink-0 font-mono text-[9px] tabular-nums text-white/50">{collapsedContents.length} / {MAX_COLLAPSED_CONTENT_COUNT} selected</span></div>
        <div role="group" aria-label="Collapsed island content" className="grid grid-cols-3 gap-2">
          {([ ["face", "Face", "Just the face"], ["time", "Time", "Local time"], ["battery", "Battery", "Device charge"] ] as const).map(([content, label, description]) => {
            const selected = collapsedContents.includes(content);
            const minimumReached = selected && collapsedContents.length <= 1;
            const maximumReached = !selected && collapsedContents.length >= MAX_COLLAPSED_CONTENT_COUNT;
            return <SelectionTile key={content} label={label} description={description} selected={selected} disabled={minimumReached || maximumReached} title={maximumReached ? "The collapsed Island can show up to two indicators." : undefined} onClick={() => toggleCollapsedContent(content)} />;
          })}
        </div>
      </div>
      <div id="setting-island-style" tabIndex={-1} className="mt-5 grid grid-cols-2 border-b border-white/[0.08]">
        {(["classic", "floating"] as const).map((style, index) => <button key={style} type="button" aria-pressed={settings.islandStyle === style} onClick={() => saveSettings({ ...settings, islandStyle: style })}
          className={`group border-t border-white/[0.08] py-4 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60 ${index === 1 ? "pl-5" : "pr-5"}`}>
          <span className="flex items-center gap-2 text-[12px] font-medium capitalize"><span className={`size-1.5 rounded-full ${settings.islandStyle === style ? "bg-white" : "bg-white/20 group-hover:bg-white/45"}`} />{style}</span>
          <span className="mt-1.5 block pl-[14px] text-[10px] text-white/50">{style === "classic" ? "Attached to the screen edge" : "Floating below the screen edge"}</span>
        </button>)}
      </div>
    </section>

  </div>;
}

function MusicSettings({ settings, saveSettings }: {
  settings: ReturnType<typeof useFudgeSettings>["settings"];
  saveSettings: ReturnType<typeof useFudgeSettings>["saveSettings"];
}) {
  const musicContents = normalizeMusicContent(settings.musicContent);
  const toggleMusicContent = (content: MusicContent) => {
    const selected = musicContents.includes(content);
    if (selected && REQUIRED_MUSIC_CONTENT.includes(content)) return;
    if (!selected && musicContents.length >= 4) return;
    const musicContent = selected
      ? musicContents.length > 1 ? musicContents.filter((item) => item !== content) : musicContents
      : [...musicContents, content];
    saveSettings({ ...settings, musicContent });
  };

  return <div className="grid max-w-[760px] gap-9 pb-8">
    <section id="setting-music-content" tabIndex={-1}>
      <div className="mb-3 flex items-end justify-between gap-4"><div><h2 className="text-[13px] font-medium">When music is playing</h2><p className="mt-1 text-[11px] text-white/50">Choose what appears in the collapsed Island.</p></div><span className="shrink-0 font-mono text-[9px] tabular-nums text-white/50">{musicContents.length} / 4</span></div>
      <div role="group" aria-label="Compact island content while music is playing" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {([ ["visualizer", "Waveform", "Playback bars"], ["time", "Time", "Local clock"], ["artwork", "Cover art", "Album artwork"], ["track", "Track details", "Song and artist"], ["face", "Face", "Just the face"], ["battery", "Battery", "Device charge"] ] as const).map(([content, label, description]) => {
          const selected = musicContents.includes(content);
          const required = REQUIRED_MUSIC_CONTENT.includes(content);
          return <SelectionTile key={content} label={label} description={required ? "Always shown" : description} selected={selected} disabled={required || (!selected && musicContents.length >= 4)} title={required ? "Always shown while music is playing" : undefined} onClick={() => toggleMusicContent(content)} />;
        })}
      </div>
    </section>
    <section id="setting-wave-controls" tabIndex={-1}>
      <div className="mb-3"><h2 className="text-[13px] font-medium">Music wave</h2><p className="mt-1 text-[11px] text-white/50">Color and motion for the now-playing visualizer.</p></div>
      <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
        <label className="flex min-h-[65px] items-center justify-between gap-4 py-3">
          <span><span className="block text-[12px]">Random color</span><span className="mt-1 block text-[10px] text-white/50">A theme-matched hue picked for each track</span></span>
          <input type="checkbox" checked={settings.randomWaveColor} onChange={(event) => { playSwitch(event.currentTarget.checked, settings.uiSoundVolume); saveSettings({ ...settings, randomWaveColor: event.currentTarget.checked }); }} data-sound="skip" className="size-4 accent-white" />
        </label>
        <label className={`flex min-h-[65px] items-center justify-between gap-4 py-3 ${settings.randomWaveColor ? "opacity-35" : ""}`}>
          <span><span className="block text-[12px]">Wave color</span><span className="mt-1 block text-[10px] text-white/50">Your color when random color is off</span></span>
          <input aria-label="Wave color" type="color" value={settings.waveColor} disabled={settings.randomWaveColor} onChange={(event) => saveSettings({ ...settings, waveColor: event.target.value })} className="size-8 cursor-pointer rounded-md border border-white/10 bg-transparent p-1 disabled:cursor-default" />
        </label>
        <label className="flex min-h-[65px] items-center justify-between gap-4 py-3">
          <span><span className="block text-[12px]">Animate wave</span><span className="mt-1 block text-[10px] text-white/50">Bars move with the music</span></span>
          <input type="checkbox" checked={settings.animateWave} onChange={(event) => saveSettings({ ...settings, animateWave: event.target.checked })} className="size-4 accent-white" />
        </label>
      </div>
      <p className="mt-5 text-[10px] leading-5 text-white/50">Music preferences stay on this device.</p>
    </section>
  </div>;
}

function IslandThemePicker({ themeId, setTheme }: { themeId: IslandThemeId; setTheme: (themeId: IslandThemeId) => void }) {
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
  return <section id="setting-island-theme" tabIndex={-1} className="mt-6">
    <div className="mb-3"><h3 className="text-[12px] font-medium">Island theme</h3><p className="mt-1 text-[10px] text-white/50">Choose the colors of your island.</p></div>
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
    className={`min-h-[78px] border p-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60 disabled:cursor-not-allowed ${selected ? "border-white/35 bg-white/[0.07] text-white" : "border-white/[0.09] bg-transparent text-white/50 hover:border-white/20 hover:bg-white/[0.025] hover:text-white/80"}`}>
    <span className="mb-3 flex items-center justify-between"><span className={`size-1.5 rounded-full ${selected ? "bg-white" : "bg-white/20"}`} />{selected && <Check aria-hidden="true" className="size-3 text-white/75" />}</span>
    <span className="block text-[11px] font-medium">{label}</span>
    <span className="mt-1 block text-[9px] text-white/50">{description}</span>
  </button>;
}

function AudioSettings({ settings, saveSettings }: {
  settings: FudgeSettings;
  saveSettings: (next: FudgeSettings) => boolean;
}) {
  return <section className="max-w-[760px]">
    <div id="setting-ui-sounds" tabIndex={-1} className="max-w-[620px] border-y border-white/[0.08] py-5">
      <div className="flex items-center justify-between gap-4">
        <span><span className="block text-[12px]">Interface sound effects</span><span className="mt-1 block text-[10px] text-white/50">Sounds for Island controls, switches, volume, and brightness.</span></span>
        <output className="font-mono text-[11px] tabular-nums text-white/55">{settings.uiSoundVolume}%</output>
      </div>
      <input aria-label="Interface sound effects volume" type="range" min="0" max="100" step="1" value={settings.uiSoundVolume} onChange={(event) => saveSettings({ ...settings, uiSoundVolume: Number(event.currentTarget.value) })} className="mt-4 w-full cursor-pointer accent-white" />
      <div className="flex justify-between text-[9px] text-white/50"><span>Muted</span><span>Maximum</span></div>
    </div>
    <div className="max-w-[620px] pt-7">
      <h2 className="text-[13px] font-medium">Alarm sounds</h2>
      <p className="mt-1.5 text-[11px] text-white/50">Choose and preview sounds for Clock and Pomodoro.</p>
    </div>
    <div className="mt-6 space-y-8">
      <ClockSoundSettings kind="pomodoro" settings={settings} saveSettings={saveSettings} />
      <ClockSoundSettings kind="clock" settings={settings} saveSettings={saveSettings} />
    </div>
    <section id="setting-pomodoro-start-volume" tabIndex={-1} className="mt-8 max-w-[620px] border-y border-white/[0.08] py-5">
      <div className="flex items-center justify-between gap-6"><div><h2 className="text-[12px] font-medium">Pomodoro start sound volume</h2><p className="mt-1.5 text-[10px] text-white/50">Adjust the three-second countdown sound.</p></div><output className="shrink-0 font-mono text-[11px] tabular-nums text-white/55">{settings.pomodoroStartSoundVolume}%</output></div>
      <input aria-label="Pomodoro start sound volume" type="range" min="0" max="100" step="1" value={settings.pomodoroStartSoundVolume} onChange={(event) => saveSettings({ ...settings, pomodoroStartSoundVolume: Number(event.currentTarget.value) })} className="mt-4 w-full cursor-pointer accent-white" />
      <div className="flex justify-between text-[9px] text-white/50"><span>Muted</span><span>Maximum</span></div>
    </section>
  </section>;
}

function PomodoroSettings({ settings, saveSettings }: {
  settings: ReturnType<typeof useFudgeSettings>["settings"];
  saveSettings: ReturnType<typeof useFudgeSettings>["saveSettings"];
}) {
  const sessionCount = settings.pomodoroSessionsUntilLongBreak;
  const updateSessionCount = (count: number) => saveSettings({ ...settings, pomodoroSessionsUntilLongBreak: Math.min(8, Math.max(2, count)) });
  return <div className="max-w-[720px] space-y-8">
  <FeatureVisibilityControl featureId="pomodoro" label="Show Pomodoro page" settings={settings} saveSettings={saveSettings} />
  <section id="setting-pomodoro-cycle" tabIndex={-1} className="max-w-[620px] border-y border-white/[0.09]">
    <div className="flex min-h-[112px] items-center justify-between gap-6 py-5">
      <div><h2 className="text-[12px] font-medium">Focus sessions before a long break</h2><p className="mt-1.5 max-w-sm text-[10px] leading-5 text-white/50">Choose how many focus sessions make one cycle. Short breaks still follow each session.</p></div>
      <div className="flex shrink-0 flex-col items-center gap-2" role="group" aria-label="Focus sessions before a long break">
        <div className="flex items-center gap-1 rounded-lg border border-white/[0.12] bg-[#151515] p-1">
          <button type="button" aria-label="Fewer sessions before long break" disabled={sessionCount <= 2} onClick={() => updateSessionCount(sessionCount - 1)} className="grid size-8 place-items-center rounded-md text-white/55 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60 disabled:cursor-not-allowed disabled:opacity-25"><Minus aria-hidden="true" className="size-3.5" /></button>
          <output aria-live="polite" aria-label={`${sessionCount} focus sessions`} className="w-14 text-center font-mono text-[19px] tabular-nums text-white">{sessionCount}<span className="ml-1 text-[10px] text-white/50">×</span></output>
          <button type="button" aria-label="More sessions before long break" disabled={sessionCount >= 8} onClick={() => updateSessionCount(sessionCount + 1)} className="grid size-8 place-items-center rounded-md text-white/55 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60 disabled:cursor-not-allowed disabled:opacity-25"><Plus aria-hidden="true" className="size-3.5" /></button>
        </div>
        <span className="text-[9px] text-white/50">2–8 sessions</span>
      </div>
    </div>
    <div aria-hidden="true" className="flex items-center gap-2 border-t border-white/[0.07] py-4">{Array.from({ length: 8 }, (_, index) => <span key={index} className={`h-1 flex-1 rounded-full transition-colors ${index < sessionCount ? "bg-[#c8c8c8]" : "bg-white/[0.08]"}`} />)}<span className="ml-2 text-[9px] text-white/50">long break</span></div>
    <div id="setting-pomodoro-durations" tabIndex={-1} className="space-y-4 border-t border-white/[0.07] py-4">
      {([
        ["Focus", "pomodoroFocusMinutes", 5, 90, 5],
        ["Short break", "pomodoroShortBreakMinutes", 1, 30, 1],
        ["Long break", "pomodoroLongBreakMinutes", 5, 60, 5],
      ] as const).map(([label, key, min, max, step]) => <label key={key} id={`setting-${key}`} tabIndex={-1} className="grid grid-cols-[90px_1fr_48px] items-center gap-3 text-[10px] text-white/65">
        <span>{label}</span>
        <input aria-label={`${label} duration`} type="range" min={min} max={max} step={step} value={settings[key]} onChange={(event) => saveSettings({ ...settings, [key]: Number(event.currentTarget.value) })} className="w-full cursor-pointer accent-white" />
        <output className="text-right font-mono tabular-nums text-white/55">{settings[key]} min</output>
      </label>)}
    </div>
  </section>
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
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  useEffect(() => () => { audio?.pause(); }, [audio]);
  const playPreview = () => {
    if (previewPlaying) {
      audio?.pause();
      setPreviewPlaying(false);
      return;
    }
    const player = audio ?? new Audio();
    if (!audio) setAudio(player);
    player.src = POMODORO_ALARM_SOUNDS[selectedSound].src;
    player.volume = volume / 100;
    player.currentTime = 0;
    player.onended = () => setPreviewPlaying(false);
    setPreviewPlaying(true);
    void player.play().catch(() => setPreviewPlaying(false));
  };
  const choices = Object.entries(POMODORO_ALARM_SOUNDS) as [typeof selectedSound, (typeof POMODORO_ALARM_SOUNDS)[typeof selectedSound]][];
  return <section id={kind === "clock" ? "setting-clock-alarm" : "setting-pomodoro-sound"} tabIndex={-1} className="max-w-[720px]">
    <div className="mb-7 max-w-[620px] border-b border-white/[0.09] pb-6">
      <div className="flex items-center justify-between gap-6"><div><h2 className="text-[13px] font-medium">{kind === "clock" ? "Clock alarm volume" : "Pomodoro alarm volume"}</h2><p className="mt-1.5 text-[11px] text-white/50">Adjust {kind === "clock" ? "Clock" : "Pomodoro"} alarm loudness.</p></div><output className="shrink-0 font-mono text-[11px] tabular-nums text-white/55">{volume}%</output></div>
      <input aria-label={`${kind === "clock" ? "Clock" : "Pomodoro"} alarm volume`} type="range" min="0" max="100" step="1" value={volume} onChange={(event) => saveSettings({ ...settings, [volumeKey]: Number(event.currentTarget.value) })} className="mt-4 w-full cursor-pointer accent-white" />
      <div className="flex justify-between text-[9px] text-white/50"><span>Muted</span><span>Maximum</span></div>
    </div>
    <div className="mb-5"><h2 className="text-[13px] font-medium">{kind === "clock" ? "Clock alarm sound" : "Pomodoro alarm sound"}</h2><p className="mt-1.5 text-[11px] text-white/50">Choose the sound for {kind === "clock" ? "Clock alarms and timers" : "Pomodoro session changes"}.</p></div>
    <div role="radiogroup" aria-label={`${kind === "clock" ? "Clock" : "Pomodoro"} alarm sound`} className="grid gap-2 sm:grid-cols-2">
      {choices.map(([id, soundOption]) => {
        const selected = selectedSound === id;
        return <button key={id} type="button" role="radio" aria-checked={selected} onClick={() => { audio?.pause(); setPreviewPlaying(false); saveSettings({ ...settings, [soundKey]: id }); }} className={cn("group flex min-h-[70px] items-center gap-3 border px-3.5 py-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60", selected ? "border-white/40 bg-white/[0.07]" : "border-white/[0.09] hover:border-white/20 hover:bg-white/[0.025]")}>
          <span className={cn("grid size-4 shrink-0 place-items-center rounded-full border", selected ? "border-white" : "border-white/25")}><span className={cn("size-2 rounded-full", selected ? "bg-white" : "bg-transparent")} /></span>
          <span className="min-w-0 flex-1"><span className={cn("block text-[11px] font-medium", selected ? "text-white" : "text-white/65")}>{soundOption.label}</span><span className="mt-1 block text-[9px] text-white/50">{selected ? "Selected sound" : "Use for alarms"}</span></span>
          <span aria-hidden="true" className={cn("flex h-5 items-end gap-[2px]", selected ? "text-white/65" : "text-white/50")}>{[5, 10, 7, 14, 8].map((height, index) => <span key={index} className="w-[2px] rounded-full bg-current" style={{ height }} />)}</span>
        </button>;
      })}
    </div>
    <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4"><p className="text-[10px] text-white/50">Preview the selected sound before using it.</p><button data-sound="skip" type="button" onClick={playPreview} className="flex h-9 items-center gap-2 border border-white/15 px-3 text-[10px] text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60"><Volume2 aria-hidden="true" className="size-3.5" />{previewPlaying ? "Stop preview" : "Play preview"}</button></div>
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
    <FeatureVisibilityControl featureId="finance" label="Show Finance page" settings={settings} saveSettings={saveSettings} />
    <div id="setting-finance-country" tabIndex={-1} className="flex flex-wrap items-center justify-between gap-5 py-5">
      <div><h2 className="text-[12px] font-medium">Country and currency</h2><p className="mt-1.5 max-w-sm text-[10px] leading-5 text-white/50">Choose the country whose currency should appear throughout the Finance tracker.</p></div>
      <div className="relative z-20 w-full min-w-0 max-w-[280px]">
        <span className="mb-2 block text-[9px] text-white/50">Country</span>
        <button type="button" aria-haspopup="listbox" aria-expanded={pickerOpen} onClick={() => { setPickerOpen((open) => !open); setQuery(""); }} className="flex h-11 w-full items-center gap-3 border border-white/[0.14] bg-[#151515] px-3 text-left transition-colors hover:border-white/25 hover:bg-white/[0.025] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60">
          <span className="grid size-7 shrink-0 place-items-center rounded-md border border-white/[0.09] bg-white/[0.035] font-mono text-[9px] text-white/50">{country}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-[11px] text-white/85">{FINANCE_COUNTRIES[country].label}</span><span className="mt-0.5 block text-[9px] text-white/50">{currency} · {sample}</span></span>
          <ChevronDown aria-hidden="true" className={`size-3.5 text-white/50 transition-transform ${pickerOpen ? "rotate-180" : ""}`} />
        </button>
        {pickerOpen && <div className="relative mt-2 w-full overflow-hidden border border-white/[0.12] bg-[#191919] shadow-[0_16px_45px_rgba(0,0,0,0.55)]">
          <div className="border-b border-white/[0.08] p-2.5"><label className="flex h-9 items-center gap-2 border border-white/[0.09] bg-black/20 px-2.5"><Search aria-hidden="true" className="size-3.5 shrink-0 text-white/50" /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setPickerOpen(false); }} placeholder="Search country or currency" aria-label="Search countries" className="min-w-0 flex-1 bg-transparent text-[10px] text-white outline-none placeholder:text-white/50" /></label></div>
          <div role="listbox" aria-label="Countries" className="scrollable-div max-h-60 overflow-y-auto p-1.5">
            {countries.map(([code, option]) => {
              const selected = code === country;
              return <button key={code} type="button" role="option" aria-selected={selected} onClick={() => { saveSettings({ ...settings, financeCountry: code as FinanceCountry }); setPickerOpen(false); setQuery(""); }} className={`flex min-h-10 w-full items-center gap-2.5 px-2.5 text-left transition-colors ${selected ? "bg-white/[0.075]" : "hover:bg-white/[0.045]"}`}>
                <span className="grid size-6 shrink-0 place-items-center rounded border border-white/[0.08] font-mono text-[8px] text-white/50">{code}</span><span className="min-w-0 flex-1 truncate text-[10px] text-white/78">{option.label}</span><span className="font-mono text-[9px] text-white/50">{option.currency}</span>{selected && <Check aria-hidden="true" className="size-3 text-white/70" />}
              </button>;
            })}
            {countries.length === 0 && <p className="px-3 py-6 text-center text-[10px] text-white/50">No countries found</p>}
          </div>
          <div className="border-t border-white/[0.08] px-3 py-2 text-[8px] tracking-[0.08em] text-white/50">{countries.length} countries · currency preview</div>
        </div>}
      </div>
    </div>
    <div className="flex items-center justify-between border-t border-white/[0.07] py-4"><span className="text-[10px] text-white/50">Selected currency</span><span className="font-mono text-[12px] text-white/75">{currency}<span className="ml-3 text-white/50">{sample}</span></span></div>
    <SettingsSwitch id="setting-finance-privacy" label="Hide Finance amounts" description="Mask amounts while sharing your screen." checked={settings.financeAmountsHidden} onChange={(hidden) => saveSettings({ ...settings, financeAmountsHidden: hidden })} />
    <p className="border-t border-white/[0.07] py-3 text-[9px] leading-4 text-white/50">Changing country updates currency formatting only. Existing amounts are not converted.</p>
  </section>;
}

function PreviewFace({ theme }: { theme: IslandTheme }) {
  return <span className="flex size-8 shrink-0 flex-col items-center justify-center gap-[3px]">
    <span aria-hidden="true" className="flex items-center gap-[9px]"><span className="size-[3px] rounded-full" style={{ backgroundColor: theme.accent }} /><span className="size-[3px] rounded-full" style={{ backgroundColor: theme.accent }} /></span>
    <span aria-hidden="true" className="flex h-[9px] items-center gap-[2px]">{[3, 5, 8, 6, 4].map((height, index) => <span key={index} className="w-[2px] rounded-full" style={{ height, backgroundColor: theme.fg }} />)}</span>
  </span>;
}

function formatClockTime(date: Date) { return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true }); }
