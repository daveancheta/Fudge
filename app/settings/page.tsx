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
          <p className="mt-1 text-xs text-white/45">Classic follows the Mac-style music island. Floating keeps the full desktop panel.</p>
          <div role="group" aria-label="Island style" className="mt-3 grid grid-cols-2 rounded-xl border border-white/10 bg-white/[0.03] p-1">
            {(["classic", "floating"] as const).map((style) => (
              <button key={style} type="button" aria-pressed={settings.islandStyle === style} onClick={() => saveSettings({ ...settings, islandStyle: style })}
                className={`rounded-lg px-3 py-2.5 text-xs font-medium capitalize transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d99476] ${settings.islandStyle === style ? "bg-white/[0.12] text-white shadow-sm" : "text-white/45 hover:text-white/80"}`}>
                {style}
              </button>
            ))}
          </div>
          <div aria-hidden="true" className="mt-3 flex h-20 items-center justify-center rounded-xl border border-white/[0.06] bg-black/20">
            {settings.islandStyle === "classic" ? <span className="relative flex h-12 w-72 items-center gap-2 rounded-[24px] border border-white/15 bg-[#050505] px-2.5 shadow-[0_8px_22px_rgba(0,0,0,.3)]">
              <span className="size-8 rounded-lg bg-gradient-to-br from-[#d99476]/70 to-[#51423b]" />
              <span className="flex flex-col gap-1"><span className="h-1.5 w-14 rounded-full bg-white/65" /><span className="h-1 w-10 rounded-full bg-white/30" /><span className="mt-0.5 h-1 w-16 rounded-full bg-white/50" /></span>
              <span className="ml-auto size-8 rounded-full border border-white/15 bg-white/[0.08]" />
              <span className="absolute left-1/2 top-1 size-1.5 -translate-x-1/2 rounded-full bg-[#35d05b]" />
            </span> : <span className="block h-14 w-64 rounded-2xl border border-white/20 bg-white/[0.10] shadow-[0_8px_22px_rgba(0,0,0,.35)] backdrop-blur-md" />}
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
