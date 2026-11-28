"use client";

import { useFudgeSettings } from "@/lib/use-fudge-settings";

export default function SettingsPage() {
  const { settings, saveSettings } = useFudgeSettings();

  return (
    <main className="h-screen overflow-y-auto bg-[#0b0b0c] px-8 py-7 text-white">
      <header className="mb-8">
        <p className="text-xs font-medium tracking-wide text-white/40">FUDGE</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Settings</h1>
      </header>
      <section className="space-y-5">
        <div>
          <h2 className="text-sm font-medium">Island style</h2>
          <p className="mt-1 text-xs text-white/45">Classic is a compact bot face attached to the top edge. Floating opens as a desktop panel below it.</p>
          <div role="group" aria-label="Island style" className="mt-3 grid grid-cols-2 rounded-xl border border-white/10 bg-white/[0.03] p-1">
            {(["classic", "floating"] as const).map((style) => (
              <button key={style} type="button" aria-pressed={settings.islandStyle === style} onClick={() => saveSettings({ ...settings, islandStyle: style })}
                className={`rounded-lg px-3 py-2.5 text-xs font-medium capitalize transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d99476] ${settings.islandStyle === style ? "bg-white/[0.12] text-white shadow-sm" : "text-white/45 hover:text-white/80"}`}>
                {style}
              </button>
            ))}
          </div>
          <div aria-hidden="true" className="mt-3 flex h-20 items-start justify-center rounded-xl border border-white/[0.06] bg-[#0b0b0c]">
            {settings.islandStyle === "classic" ? <span className="relative top-0 flex h-9 w-[150px] items-center justify-center rounded-b-[16px] bg-[#050505] [--f:24px] before:content-[''] before:absolute before:top-0 before:right-full before:w-[var(--f)] before:h-[var(--f)] before:pointer-events-none before:bg-[radial-gradient(circle_at_0_100%,transparent_calc(var(--f)_-_.5px),#050505_var(--f))] after:content-[''] after:absolute after:top-0 after:left-full after:w-[var(--f)] after:h-[var(--f)] after:pointer-events-none after:bg-[radial-gradient(circle_at_100%_100%,transparent_calc(var(--f)_-_.5px),#050505_var(--f))]">
              <span className="flex flex-col items-center gap-[3px]"><span className="flex items-center gap-[9px]"><span className="size-[3px] rounded-full bg-white/90" /><span className="size-[3px] rounded-full bg-white/90" /></span><span className="flex h-[9px] items-center gap-[2px]">{[3, 5, 8, 6, 4].map((height) => <span key={height} className="music-bar-still w-[2px] rounded-full bg-white/85" style={{ height }} />)}</span></span>
            </span> : <span className="relative mt-[5px] flex h-[34px] w-44 items-center justify-center rounded-full bg-[#050505] shadow-[0_8px_22px_rgba(0,0,0,.35)]">
              <span className="flex flex-col items-center gap-[3px]"><span className="flex items-center gap-[9px]"><span className="size-[3px] rounded-full bg-white/90" /><span className="size-[3px] rounded-full bg-white/90" /></span><span className="flex h-[9px] items-center gap-[2px]">{[3, 5, 8, 6, 4].map((height) => <span key={height} className="music-bar-still w-[2px] rounded-full bg-white/85" style={{ height }} />)}</span></span>
            </span>}
          </div>
        </div>
        <div>
          <h2 className="text-sm font-medium">Voice feedback</h2>
          <p className="mt-1 text-xs text-white/45">Choose whether Fudge speaks local command confirmations.</p>
        </div>
        <label className="flex items-center justify-between rounded-xl border border-white/10 px-4 py-3">
          <span><span className="block text-sm">Speak replies</span><span className="mt-1 block text-xs text-white/45">Turn spoken responses on or off</span></span>
          <input type="checkbox" checked={settings.voiceFeedback} onChange={(event) => saveSettings({ ...settings, voiceFeedback: event.target.checked })} className="size-4 accent-white" />
        </label>
        <div>
          <h2 className="text-sm font-medium">Music wave</h2>
          <p className="mt-1 text-xs text-white/45">Choose how the island looks while music is playing.</p>
        </div>
        <label className="flex items-center justify-between rounded-xl border border-white/10 px-4 py-3">
          <span><span className="block text-sm">Random color</span><span className="mt-1 block text-xs text-white/45">Change color for each track</span></span>
          <input type="checkbox" checked={settings.randomWaveColor} onChange={(event) => saveSettings({ ...settings, randomWaveColor: event.target.checked })} className="size-4 accent-white" />
        </label>
        <label className={`flex items-center justify-between rounded-xl border border-white/10 px-4 py-3 ${settings.randomWaveColor ? "opacity-40" : ""}`}>
          <span><span className="block text-sm">Wave color</span><span className="mt-1 block text-xs text-white/45">Used when random color is off</span></span>
          <input aria-label="Wave color" type="color" value={settings.waveColor} disabled={settings.randomWaveColor} onChange={(event) => saveSettings({ ...settings, waveColor: event.target.value })} className="size-8 cursor-pointer rounded-md border-0 bg-transparent disabled:cursor-default" />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-white/10 px-4 py-3">
          <span><span className="block text-sm">Animate wave</span><span className="mt-1 block text-xs text-white/45">Show the dancing music bars</span></span>
          <input type="checkbox" checked={settings.animateWave} onChange={(event) => saveSettings({ ...settings, animateWave: event.target.checked })} className="size-4 accent-white" />
        </label>
        <p className="pt-2 text-xs text-white/35">Settings are saved on this device.</p>
      </section>
    </main>
  );
}
