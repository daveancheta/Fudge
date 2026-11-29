"use client";

import { useRef, useState, type FormEvent, type Ref } from "react";
import { ArrowUp, AudioLines, BatteryFull, Pause, Play, Search, SkipBack, SkipForward, Volume2, Wifi } from "lucide-react";

type ChatLine = { from: "user" | "assistant"; text: string };
export default function AppPreview({ sectionRef }: { sectionRef?: Ref<HTMLElement> }) {
  const [expanded, setExpanded] = useState(false);
  const [islandStyle, setIslandStyle] = useState<"classic" | "floating">("classic");
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatLine[]>([]);
  const audioRef = useRef<HTMLAudioElement>(null);

  function togglePlayback() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) void audio.play().catch(() => setPlaying(false));
    else audio.pause();
  }

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = message.trim();
    if (!text) return;
    const localReply = "This preview simulates local app shortcuts and media controls.";
    setMessages((current) => [...current, { from: "user", text }, { from: "assistant", text: localReply }]);
    setMessage("");
  }

  return (
    <section ref={sectionRef} aria-labelledby="preview-title" className="home-scroll-target mx-auto w-full max-w-6xl scroll-mt-20 px-5 pb-16 sm:px-9 sm:pb-24">
      <audio ref={audioRef} src="/What%20If%20I%20Call%20(Merry%20Christmas,%20i%20miss%20you)%20-%20Alex%20Crichton.mp3" preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-semibold tracking-[.18em] text-[#a8775c]">THE FUDGE DYNAMIC ISLAND</p>
          <h2 id="preview-title" className="mt-3 text-3xl font-medium tracking-[-.06em] sm:text-4xl">Meet the island.</h2>
        </div>
        <div className="flex items-center justify-between gap-4 sm:justify-end"><p className="max-w-sm text-[12px] leading-6 text-[#69717a]">Switch between the two Island styles. Click it to expand.</p><div role="group" aria-label="Island style" className="flex shrink-0 rounded-lg border border-[#dfe2e5] bg-white p-1 text-[10px]"><button type="button" aria-pressed={islandStyle === "classic"} onClick={() => { setIslandStyle("classic"); setExpanded(false); }} className={`rounded-md px-3 py-1.5 ${islandStyle === "classic" ? "bg-[#17191c] text-white" : "text-[#69717a]"}`}>Classic</button><button type="button" aria-pressed={islandStyle === "floating"} onClick={() => { setIslandStyle("floating"); setExpanded(false); }} className={`rounded-md px-3 py-1.5 ${islandStyle === "floating" ? "bg-[#17191c] text-white" : "text-[#69717a]"}`}>Floating</button></div></div>
      </div>

      <div className="mx-auto max-w-[900px]">
        {/* Flat monitor illustration */}
        <div className="rounded-[20px] border-[5px] border-[#343330] bg-[#171716] p-[5px] shadow-[0_20px_55px_rgba(38,35,30,.2)] sm:rounded-[26px] sm:border-[7px] sm:p-[7px]">
          <div className="relative overflow-hidden rounded-[12px] bg-cover bg-center px-3 pb-7 pt-0 sm:rounded-[16px] sm:px-6 sm:pb-9 sm:pt-0 md:px-9" style={{ backgroundImage: "url('/wallpaper.jpg')" }}>
            <div aria-hidden="true" className="absolute inset-0 opacity-[.12]" style={{ backgroundImage: "radial-gradient(#fff 0.7px, transparent 0.7px)", backgroundSize: "5px 5px" }} />
            <div className="relative mx-auto min-h-[350px] max-w-[730px] px-0 pb-4 sm:min-h-[460px] sm:px-4 sm:pb-3">
              <div
                aria-label={expanded ? "Expanded Dynamic Island preview" : "Collapsed Dynamic Island preview"}
                onClick={() => {
                  if (expanded) return;
                  setExpanded(true);
                }}
                className={`absolute left-1/2 z-10 flex -translate-x-1/2 select-none flex-col overflow-visible border-0 bg-[#050505] text-white shadow-none ${islandStyle === "classic" ? "preview-classic-flare" : ""}`}
                style={{
                  top: islandStyle === "classic" ? 0 : 12,
                  width: expanded ? "min(560px, calc(100% - 20px))" : islandStyle === "classic" ? "min(206px, 100%)" : "min(250px, 100%)",
                  height: expanded ? "min(360px, calc(100vw - 48px))" : islandStyle === "classic" ? 36 : 44,
                  borderRadius: islandStyle === "classic" ? expanded ? "0 0 28px 28px" : "0 0 16px 16px" : expanded ? 28 : 9999,
                  transition: "width 500ms cubic-bezier(0.22,1,0.36,1), height 500ms cubic-bezier(0.22,1,0.36,1), border-radius 500ms cubic-bezier(0.22,1,0.36,1)",
                }}
              >
                {expanded ? (
                  <>
                    <div className="island-expanded-content flex h-full w-full flex-col overflow-hidden" style={{ borderRadius: islandStyle === "classic" ? "0 0 28px 28px" : 28 }}>
                    <header className="flex h-[52px] shrink-0 items-center border-b border-white/[.08] px-5">
                      <div className="flex items-center gap-2.5">
                        <span aria-hidden="true" className="grid size-7 place-items-center rounded-[8px] bg-white text-black"><svg viewBox="0 0 24 24" className="size-[17px]" fill="none"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg></span>
                        <span className="text-[12px] font-medium tracking-[-0.02em] text-white/90">Fudge</span>
                      </div>
                    </header>

                    <nav aria-label="Expanded sections" className="flex h-10 shrink-0 items-center justify-between border-b border-white/[.08] px-5"><span className="rounded-md bg-white px-2.5 py-1.5 text-[11px] text-black">Chat</span><span aria-hidden="true" /></nav>

                    <div className="mx-5 mt-3 flex min-w-0 items-center gap-2.5 border-b border-white/[.08] pb-3">
                      <span className="relative size-9 shrink-0 rounded-md bg-white/[.08] bg-cover bg-center" style={{ backgroundImage: "url('/alex_crichton.jpg')" }} />
                      <span className="flex min-w-0 flex-col"><span className="truncate text-[11px] font-medium text-white/90">What If I Call (Merry Christmas, I Miss You)</span><span className="truncate text-[10px] text-white/50">Alex Crichton · Music</span></span>
                      <div className="ml-auto flex shrink-0 items-center gap-0.5">
                        <button type="button" aria-label="Previous track unavailable in preview" disabled className="grid size-6 place-items-center rounded-md text-white/25"><SkipBack aria-hidden="true" className="size-3" /></button>
                        <button type="button" aria-label={playing ? "Pause playback" : "Play preview song"} onClick={togglePlayback} className="grid size-6 place-items-center rounded-md text-white/75 transition hover:bg-white/10 hover:text-white">{playing ? <Pause aria-hidden="true" className="size-3" /> : <Play aria-hidden="true" className="size-3" />}</button>
                        <button type="button" aria-label="Next track unavailable in preview" disabled className="grid size-6 place-items-center rounded-md text-white/25"><SkipForward aria-hidden="true" className="size-3" /></button>
                      </div>
                      <span aria-hidden="true" className="ml-1 flex h-5 shrink-0 items-center gap-[2px] px-1">{["h-2", "h-4", "h-2.5", "h-5", "h-3", "h-4"].map((height, index) => <span key={index} className={`${playing ? "music-bar" : "music-bar-still"} w-[3px] rounded-full bg-white/70 ${height}`} style={{ animationDelay: `${index * 90}ms` }} />)}</span>
                    </div>

                    <ol aria-live="polite" className="scrollable-div flex min-h-0 flex-1 list-none flex-col gap-3 overflow-y-auto px-5 py-4 text-xs">
                      <li className="flex max-w-[92%] items-end self-start"><div className="rounded-2xl rounded-bl-md border border-white/[.08] bg-white/[.035] px-3.5 py-3 text-[11px] leading-[1.65] text-white/55"><p className="mb-1.5 text-[15px] font-medium tracking-[-.03em] text-white/90">Your offline companion</p>Use a shortcut like <span className="rounded-md bg-white/[.08] px-1 py-0.5 font-medium text-white/85">“open Chrome”</span> to launch an app.</div></li>
                      {messages.map((item, index) => <li key={`${index}-${item.text}`} className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[11px] leading-[1.6] ${item.from === "user" ? "self-end rounded-br-md bg-white text-black" : "self-start rounded-bl-md border border-white/[.08] bg-[#151515] text-white/85"}`}>{item.text}</li>)}
                    </ol>

                    <form onSubmit={sendMessage} className="shrink-0 border-t border-white/[.08] px-4 pb-3.5 pt-3">
                      <div className="flex items-center gap-2 rounded-xl border border-white/[.12] bg-black p-1.5 pl-3.5 focus-within:border-white/40">
                        <input aria-label="Local command" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Enter a local command" className="h-8 min-w-0 flex-1 bg-transparent text-[11px] text-white outline-none placeholder:text-white/30" />
                        <button type="submit" disabled={!message.trim()} aria-label="Send message" className="grid size-8 place-items-center rounded-lg bg-white text-black transition hover:bg-white/85 disabled:bg-white/[.07] disabled:text-white/25"><ArrowUp aria-hidden="true" className="size-4" /></button>
                      </div>
                      <p className="mt-2 text-center text-[9px] text-white/25">Try “open [app name]” · “list apps”</p>
                    </form>

                    <nav aria-label="Choose a tool page" className="flex h-9 shrink-0 items-center justify-center gap-[7px] border-t border-white/[.08]">{["chat", "pomodoro", "clock", "meeting", "calculator", "todo", "finance", "gym"].map((tool, index) => <span key={tool} title={tool} className={`h-[5px] rounded-full ${index === 0 ? "w-[18px] bg-white" : "w-[5px] bg-white/30"}`} />)}</nav>
                    <button type="button" aria-label="Collapse Dynamic Island" title="Collapse" onClick={() => setExpanded(false)} className="absolute right-4 top-2 z-20 grid size-6 place-items-center rounded-full transition hover:bg-white/[.08] focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/60"><span aria-hidden="true" className="size-2 rounded-full bg-white" /></button>
                    </div>
                  </>
                ) : (
                  <div role="button" tabIndex={0} aria-label="Expand Dynamic Island" onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setExpanded(true); } }} className="flex h-full w-full items-center justify-between gap-2 px-3 text-left">
                      <span className="flex min-w-0 items-center gap-2">
                      <span aria-hidden="true" className="flex h-5 shrink-0 items-center gap-[2px]">{["h-2", "h-4", "h-2.5", "h-5", "h-3", "h-4"].map((height, index) => <span key={index} className={`${playing ? "music-bar" : "music-bar-still"} w-[3px] rounded-full bg-white/70 ${height}`} style={{ animationDelay: `${index * 90}ms` }} />)}</span>
                      <span className="flex min-w-0 flex-col text-left"><span className="truncate text-[10px] font-medium text-white/90">What If I Call</span><span className="truncate text-[9px] text-white/45">Alex Crichton</span></span>
                    </span>
                    <span className="relative size-8 shrink-0 rounded-full bg-cover bg-center" style={{ backgroundImage: "url('/alex_crichton.jpg')" }} />
                  </div>
                )}
              </div>
            </div>
            <div aria-label="Desktop taskbar" className="absolute inset-x-0 bottom-0 flex h-8 items-center justify-between border-t border-white/35 bg-[#a9b694]/80 px-2 text-[#384136] backdrop-blur-md sm:h-10 sm:px-4">
              <div className="flex min-w-0 flex-1 items-center justify-center gap-1 sm:gap-2">
                <span aria-label="Start" className="grid size-6 place-items-center rounded-md sm:size-7"><img src="/windows-logo.svg" alt="" aria-hidden="true" className="size-4" /></span>
                <span aria-label="Search" className="flex h-6 w-7 items-center justify-center gap-1.5 rounded-full border border-white/60 bg-white/55 px-1.5 sm:h-7 sm:w-[108px] sm:justify-start sm:px-2.5"><Search className="size-4 shrink-0" /><span className="hidden text-[9px] text-[#596253]/80 sm:inline">Search</span></span>
                <span aria-label="File Explorer" className="grid size-6 place-items-center rounded-md sm:size-7"><img src="/file-explorer.png" alt="" aria-hidden="true" className="size-4 object-contain" /></span>
                <span aria-label="Fudge" className="grid size-6 place-items-center rounded-md bg-white text-black shadow-sm sm:size-7"><AudioLines className="size-4" /></span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 text-[#384136] sm:gap-2.5">
                <Wifi aria-label="Wi-Fi" className="size-3.5" /><Volume2 aria-label="Volume" className="size-3.5" /><BatteryFull aria-label="Battery" className="hidden size-3.5 sm:block" />
                <span className="ml-0.5 flex flex-col items-end text-[7px] leading-[1.2] sm:ml-1 sm:text-[9px]"><time>6:24 AM</time><span>6/24/1982</span></span>
              </div>
            </div>
          </div>
        </div>
        <div aria-hidden="true" className="mx-auto h-8 w-[12%] bg-[#d3d0c9] sm:h-11" />
        <div aria-hidden="true" className="mx-auto h-2 w-[24%] rounded-full bg-[#c4c1ba]" />
      </div>
      <p className="mt-4 text-right text-[9px] text-[#a19a90]">Illustrative monitor and interface preview. Controls are simulated here.</p>
    </section>
  );
}
