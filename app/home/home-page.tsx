"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AppWindow, ArrowRight, AudioLines, BatteryMedium, BookOpen, Bug, Calculator, CalendarDays, ChartNoAxesCombined, Check, Clock3, Dumbbell, ImagePlus, Lightbulb, ListChecks, MessageSquareText, Palette, Send, Sun, Timer, Volume2, X, type LucideIcon } from "lucide-react";
import AppPreview, { modes, type ModeId, type ToolId } from "./app-preview";
import { redirect } from "next/navigation";
import { DownloadStore } from "@/store/download-store";

const modeCopy: Record<ModeId, { title: string; description: string; action: ToolId; note: string }> = {
  plan: {
    title: "Keep the next thing in view.",
    description: "Check your calendar, tasks, alarms, and stopwatch without losing your place.",
    action: "calendar",
    note: "Calendar, To-do, Clock",
  },
  focus: {
    title: "Stay with the work in front of you.",
    description: "Run a Pomodoro session and keep media controls close. The timer stays visible when the Island folds away.",
    action: "pomodoro",
    note: "Pomodoro and media controls",
  },
  spend: {
    title: "Know where your money goes.",
    description: "Log spending, follow your balance, and use the built-in calculator for quick totals.",
    action: "finance",
    note: "Finance tracker and Calculator",
  },
  train: {
    title: "Pick up at your next set.",
    description: "Keep your workout plan, rep target, and set count in sight while you train.",
    action: "gym",
    note: "Gym Buddy",
  },
};

const fudgeFeatures: { title: string; description: string; icon: LucideIcon }[] = [
  { title: "Music controls", description: "See what’s playing and control playback from the Island.", icon: AudioLines },
  { title: "Chat", description: "Keep your conversations close at hand.", icon: MessageSquareText },
  { title: "Calendar", description: "Check your day and upcoming events.", icon: CalendarDays },
  { title: "To-do list", description: "Keep tasks visible and mark them done.", icon: ListChecks },
  { title: "Pomodoro", description: "Work in focus sessions with timed breaks.", icon: Timer },
  { title: "Clock", description: "Use the clock, alarms, and stopwatch.", icon: Clock3 },
  { title: "Finance tracker", description: "Log spending and keep an eye on your balance.", icon: ChartNoAxesCombined },
  { title: "Calculator", description: "Work out quick totals without switching apps.", icon: Calculator },
  { title: "Gym Buddy", description: "Follow workouts and track your sets.", icon: Dumbbell },
  { title: "Prayer", description: "Find morning and evening prayers and a daily verse.", icon: BookOpen },
  { title: "Battery", description: "Keep your device’s battery level in view.", icon: BatteryMedium },
  { title: "Volume", description: "Check and adjust system volume.", icon: Volume2 },
  { title: "Brightness", description: "Check and adjust screen brightness.", icon: Sun },
  { title: "Island themes", description: "Choose the Island’s style, color, and music display.", icon: Palette },
  { title: "Apps & sites", description: "Pin installed apps and websites to open directly from the Island.", icon: AppWindow },
];

export default function HomePage() {
  const homeScrollRef = useRef<HTMLElement>(null);
  const [activeTool, setActiveTool] = useState<ToolId>("chat");
  const [expanded, setExpanded] = useState(false);
  const [islandStyle, setIslandStyle] = useState<"classic" | "floating">("classic");
  const activeMode = modes.find((mode) => mode.tools.includes(activeTool))?.id ?? "plan";

  function tryMode(tool: ToolId) {
    setActiveTool(tool);
    setExpanded(true);
    document.getElementById("demo")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "center",
    });
  }

  const scrollToSection = useCallback((id: string) => {
    const container = homeScrollRef.current;
    const target = document.getElementById(id);
    if (!container || !target) return;

    const containerTop = container.getBoundingClientRect().top;
    const targetTop = target.getBoundingClientRect().top;
    const scrollMarginTop = Number.parseFloat(window.getComputedStyle(target).scrollMarginTop) || 0;
    container.scrollTo({
      top: container.scrollTop + targetTop - containerTop - scrollMarginTop,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, []);

  return (
    <main ref={homeScrollRef} className="home-scroll min-h-dvh overflow-x-hidden bg-[#f8f9fc] text-[#151821]">
      <header className="mx-auto flex w-full max-w-[1180px] items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
        <a href="/home" aria-label="Fudge home" className="inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-4">
          <FudgeMark />
          <span className="font-display text-[19px] font-semibold tracking-[-.045em]">fudge</span>
        </a>
        <nav aria-label="Page navigation" className="flex items-center gap-4 text-[12px] text-[#596477] sm:gap-7">
          <button onClick={() => scrollToSection("features")} className="rounded-md outline-none hover:text-[#151821] focus-visible:ring-2 focus-visible:ring-[#315deb]">How it helps</button>
          <button onClick={() => scrollToSection("feedback")} className="hidden rounded-md outline-none hover:text-[#151821] focus-visible:ring-2 focus-visible:ring-[#315deb] sm:inline">Feedback</button>
          <button onClick={() => scrollToSection("privacy")} className="hidden rounded-md outline-none hover:text-[#151821] focus-visible:ring-2 focus-visible:ring-[#315deb] sm:inline">Privacy</button>
          <button onClick={() => scrollToSection("download")} className="rounded-full bg-[#17202e] px-4 py-2.5 font-semibold text-white outline-none transition-colors hover:bg-[#315deb] focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-2">Get Fudge</button>
        </nav>
      </header>

      <section className="mx-auto w-full max-w-[1180px] px-5 pb-12 pt-9 sm:px-8 sm:pb-16 sm:pt-14">
        <div className="mb-7 grid gap-6 sm:mb-9 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-2xl">
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#cfd8e8] bg-white px-3 py-1.5 text-[11px] font-medium text-[#4b5a70]">
              <WindowsMark /> Made for Windows
            </p>
            <h1 className="font-display max-w-3xl text-[clamp(2.6rem,6.4vw,5.4rem)] leading-[.97] tracking-[-.055em]">
              Your day, one glance away.
            </h1>
            <p className="mt-4 max-w-xl text-[14px] leading-6 text-[#5e697a] sm:text-[15px]">
              Check your calendar, start a focus timer, track spending, or control music without leaving the app you’re using.
            </p>
          </div>
          <StoreBlock id="download" />
        </div>

        <AppPreview
          activeTool={activeTool}
          setActiveTool={setActiveTool}
          expanded={expanded}
          setExpanded={setExpanded}
          islandStyle={islandStyle}
          setIslandStyle={setIslandStyle}
        />
      </section>

      <section id="features" className="scroll-mt-0 border-y border-[#e1e6ef] bg-white px-5 py-14 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-[1180px]">
          <div className="mb-8 flex flex-col justify-between gap-5 sm:mb-10 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display max-w-xl text-[clamp(2rem,4vw,3.3rem)] leading-[1.02] tracking-[-.045em]">A small space for the next thing.</h2>
              <p className="mt-3 max-w-lg text-[13px] leading-6 text-[#626d7c]">Choose what you need now, then see everything Fudge keeps close.</p>
            </div>
            <div className="flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-[#d9e0eb] bg-[#f3f6fa] p-1" role="tablist" aria-label="Explore Fudge by moment">
              {modes.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  role="tab"
                  aria-selected={activeMode === mode.id}
                  onClick={() => setActiveTool(mode.tools[0])}
                  className={"rounded-lg px-3.5 py-2 text-[11px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#315deb] " + (activeMode === mode.id ? "bg-white text-[#17202e] shadow-[0_1px_4px_rgba(25,39,62,.12)]" : "text-[#697589] hover:text-[#17202e]")}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <ModeSpotlight mode={activeMode} onTry={() => tryMode(modeCopy[activeMode].action)} />

          <div className="mt-12 border-t border-[#e5e9f0] pt-7 sm:mt-16 sm:pt-9">
            <div className="mb-5 flex flex-col gap-2 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
              <h3 className="font-display text-[21px] tracking-[-.035em] sm:text-2xl">Everything in your Island</h3>
              <p className="max-w-md text-[11px] leading-5 text-[#697589]">Everyday tools for planning, focus, and the things you do between.</p>
            </div>
            <ul className="grid list-none grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {fudgeFeatures.map(({ title, description, icon: Icon }) => (
                <li key={title} className="flex gap-3 border-t border-[#e8ecf2] py-4">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#f1f4f8] text-[#315deb]"><Icon aria-hidden="true" className="size-4" /></span>
                  <div><h4 className="text-[12px] font-semibold text-[#17202e]">{title}</h4><p className="mt-1 text-[10px] leading-[1.5] text-[#697589]">{description}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="privacy" className="scroll-mt-0 bg-[#17202e] px-5 py-14 text-white sm:px-8 sm:py-[72px]">
        <div className="mx-auto grid max-w-[1180px] gap-8 sm:grid-cols-[.9fr_1fr] sm:items-center sm:gap-16">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#c8f36a]"><span className="size-2 rounded-full bg-[#c8f36a]" /> Private by default</p>
            <h2 className="font-display mt-4 max-w-lg text-[clamp(2.1rem,4.8vw,4rem)] leading-[.98] tracking-[-.045em]">Your day stays yours.</h2>
          </div>
          <div className="max-w-xl border-l-2 border-[#c8f36a] pl-5 sm:pl-7">
            <p className="text-[15px] leading-7 text-white/85">Fudge keeps your calendar, tasks, budgets, settings, and activity on this device. They stay on your PC.</p>
          </div>
        </div>
      </section>

      <FeedbackSection />

      <section className="px-5 py-14 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-[1180px]">
          <div className="mb-8 flex flex-col gap-3 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="text-[12px] font-medium text-[#52617a]">Available now for Windows</p><h2 className="font-display mt-2 text-[clamp(2rem,4vw,3rem)] tracking-[-.04em]">Put Fudge at the top of your screen.</h2></div>
            <p className="max-w-sm text-[12px] leading-5 text-[#667184]">One quick glance for the things you use every day.</p>
          </div>
          <StoreBlock />
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-[1180px] items-center justify-between border-t border-[#e1e6ef] px-5 py-5 text-[10px] text-[#6c788a] sm:px-8">
        <span>© {new Date().getFullYear()} Fudge</span><span>Fudge for Windows</span>
      </footer>
    </main>
  );
}

function FeedbackSection() {
  const [kind, setKind] = useState<"idea" | "bug">("idea");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);

  async function sendFeedback(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = note.trim();
    if (!message || sending) return;
    setSending(true);
    setStatus("");
    try {
      const form = new FormData();
      form.set("type", kind);
      form.set("message", message);
      if (image) form.set("image", image);
      const response = await fetch("/api/feedback", { method: "POST", body: form });
      const result = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) throw new Error(result.error || "Your note could not be sent.");
      setNote("");
      setImage(null);
      setStatus("Sent. Thanks for helping improve Fudge.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Your note could not be sent. Try again.");
    } finally {
      setSending(false);
    }
  }

  return <section id="feedback" className="-scroll-mt-3 border-y border-[#e1e6ef] bg-[#f1f4f8] px-5 py-14 sm:px-8 sm:py-[72px]">
    <div className="mx-auto grid max-w-[1180px] gap-8 sm:grid-cols-[.8fr_1.2fr] sm:items-center sm:gap-14">
      <div>
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#315deb]"><span className="size-2 rounded-full bg-[#315deb]" /> Help shape Fudge</p>
        <h2 className="font-display mt-3 max-w-md text-[clamp(2rem,4vw,3.3rem)] leading-[1.02] tracking-[-.045em]">Found a rough edge? Have an idea?</h2>
        <p className="mt-3 max-w-md text-[13px] leading-6 text-[#626d7c]">Send a suggestion or bug report straight to the Fudge team on Telegram.</p>
      </div>
      <form onSubmit={sendFeedback} className="rounded-[18px] border border-[#d9e0eb] bg-white p-4 shadow-[0_3px_14px_rgba(23,40,68,.045)] sm:p-5">
        <div className="mb-3 flex gap-2" role="group" aria-label="Feedback type">
          <button type="button" aria-pressed={kind === "idea"} onClick={() => { setKind("idea"); setStatus(""); }} className={"inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[11px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#315deb] " + (kind === "idea" ? "bg-[#17202e] text-white" : "bg-[#f1f4f8] text-[#566276] hover:bg-[#e7ebf2]")}><Lightbulb aria-hidden="true" className="size-3.5" /> Suggest an idea</button>
          <button type="button" aria-pressed={kind === "bug"} onClick={() => { setKind("bug"); setStatus(""); }} className={"inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[11px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#315deb] " + (kind === "bug" ? "bg-[#17202e] text-white" : "bg-[#f1f4f8] text-[#566276] hover:bg-[#e7ebf2]")}><Bug aria-hidden="true" className="size-3.5" /> Report a bug</button>
        </div>
        <label htmlFor="fudge-feedback-note" className="sr-only">{kind === "idea" ? "Your idea" : "What went wrong"}</label>
        <textarea id="fudge-feedback-note" value={note} onChange={(event) => { setNote(event.target.value); setStatus(""); }} placeholder={kind === "idea" ? "What would you like Fudge to do?" : "What happened, and what did you expect?"} rows={4} className="w-full resize-y rounded-lg border border-[#dce2ec] bg-[#fbfcfe] px-3.5 py-3 text-[12px] leading-5 text-[#17202e] outline-none placeholder:text-[#8993a3] focus:border-[#315deb] focus:ring-2 focus:ring-[#315deb]/20" />
        <div className="mt-2 flex items-center gap-2">
          <button type="button" onClick={() => imageInput.current?.click()} className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#dce2ec] px-2.5 text-[10px] font-medium text-[#566276] outline-none hover:bg-[#f6f8fb] focus-visible:ring-2 focus-visible:ring-[#315deb]"><ImagePlus aria-hidden="true" className="size-3.5" /> Attach image</button>
          <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { setImage(event.target.files?.[0] ?? null); setStatus(""); }} />
          {image && <span className="flex min-w-0 items-center gap-1 text-[10px] text-[#687487]"><span className="max-w-[200px] truncate">{image.name}</span><button type="button" aria-label="Remove attached image" onClick={() => setImage(null)} className="rounded p-1 hover:bg-[#f1f4f8]"><X aria-hidden="true" className="size-3" /></button></span>}
          <span className="ml-auto text-[9px] text-[#8993a3]">JPG, PNG or WebP · up to 5 MB</span>
        </div>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p aria-live="polite" className="min-h-4 text-[10px] text-[#687487]">{status || "Your note will be sent to the Fudge Telegram bot."}</p>
          <button type="submit" disabled={!note.trim() || sending} className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#17202e] px-3.5 text-[11px] font-semibold text-white outline-none transition-colors hover:bg-[#315deb] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-2"><Send aria-hidden="true" className="size-3.5" /> {sending ? "Sending…" : `Send ${kind === "idea" ? "suggestion" : "bug report"}`}</button>
        </div>
      </form>
    </div>
  </section>;
}

function ModeSpotlight({ mode, onTry }: { mode: ModeId; onTry: () => void }) {
  const copy = modeCopy[mode];
  const surfaces: Record<ModeId, string> = {
    plan: "bg-[#eaf0fa]",
    focus: "bg-[#17202e] text-white",
    spend: "bg-[#f0f4f8]",
    train: "bg-[#c8f36a] text-[#17202e]",
  };
  return (
    <article key={mode} className={"mode-spotlight grid min-h-[270px] overflow-hidden rounded-[22px] " + surfaces[mode] + " sm:min-h-[310px] sm:grid-cols-[.8fr_1.2fr]"}>
      <div className="flex flex-col items-start justify-center px-6 py-7 sm:px-10 sm:py-10">
        <p className={"text-[11px] font-semibold " + (mode === "focus" ? "text-[#c8f36a]" : mode === "train" ? "text-[#304512]" : "text-[#315deb]")}>{copy.note}</p>
        <h3 className="font-display mt-3 max-w-sm text-[clamp(1.8rem,3vw,2.75rem)] leading-[1.02] tracking-[-.045em]">{copy.title}</h3>
        <p className={"mt-3 max-w-sm text-[12px] leading-5 " + (mode === "focus" ? "text-white/65" : mode === "train" ? "text-[#34461e]" : "text-[#586579]")}>{copy.description}</p>
        <button type="button" onClick={onTry} className={"mt-5 inline-flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-[11px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-2 " + (mode === "focus" ? "bg-[#c8f36a] text-[#17202e] hover:bg-[#d7fa8c] focus-visible:ring-offset-[#17202e]" : mode === "train" ? "bg-[#17202e] text-white hover:bg-[#315deb] focus-visible:ring-offset-[#c8f36a]" : "bg-[#17202e] text-white hover:bg-[#315deb]")}>
          Try {copy.action === "calendar" ? "Plan" : copy.action === "pomodoro" ? "Focus" : copy.action === "finance" ? "Spend" : "Train"} <ArrowRight aria-hidden="true" className="size-3.5" />
        </button>
      </div>
      <ModeSurface mode={mode} />
    </article>
  );
}

function ModeSurface({ mode }: { mode: ModeId }) {
  if (mode === "plan") return (
    <div className="relative flex min-h-[220px] items-center justify-center overflow-hidden p-5 sm:p-8">
      <div aria-hidden="true" className="absolute right-[12%] top-8 h-40 w-52 rotate-[-6deg] border border-white/70 bg-white/55" />
      <div className="relative w-full max-w-[430px] rounded-[17px] bg-[#151922] p-4 text-white shadow-[0_16px_32px_rgba(27,45,74,.2)] sm:p-5">
        <div className="flex items-center justify-between"><span className="text-[10px] font-semibold">Calendar</span><span className="text-[9px] text-white/45">TODAY</span></div>
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-white/10 bg-white/[.04] p-3.5"><span className="mt-0.5 h-9 w-[3px] rounded-full bg-[#315deb]" /><span><span className="block text-[11px] font-semibold">Product review</span><span className="mt-1 block text-[9px] text-white/50">10:30 AM, Design room</span></span><span className="ml-auto rounded-full bg-[#c8f36a] px-2 py-1 text-[8px] font-semibold text-[#17202e]">Next</span></div>
        <div className="mt-3 flex gap-2 text-[9px] text-white/60"><span className="rounded-md bg-white/[.07] px-2 py-1.5">2 tasks</span><span className="rounded-md bg-white/[.07] px-2 py-1.5">7:00 alarm</span></div>
      </div>
    </div>
  );
  if (mode === "focus") return (
    <div className="flex min-h-[220px] items-center justify-center bg-[#202a3b] p-5 sm:p-8">
      <div className="w-full max-w-[390px] rounded-[17px] border border-white/[.12] bg-white/[.045] p-5 text-white sm:p-6">
        <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-[10px] font-semibold"><Timer className="size-3.5 text-[#c8f36a]" /> Focus</span><span className="text-[9px] text-white/45">SESSION 2 OF 4</span></div>
        <div className="mt-5 flex items-end justify-between"><span className="font-display text-[43px] leading-none tracking-[-.06em]">24:18</span><AudioLines className="mb-1 size-5 text-[#c8f36a]" /></div>
        <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full w-[62%] rounded-full bg-[#c8f36a]" /></div>
        <div className="mt-4 flex items-center justify-between text-[9px] text-white/50"><span>Midnight City by M83</span><span>Break after this</span></div>
      </div>
    </div>
  );
  if (mode === "spend") return (
    <div className="flex min-h-[220px] items-center justify-center bg-[#e3e9f1] p-5 sm:p-8">
      <div className="w-full max-w-[430px] rounded-[17px] border border-white bg-white p-5 shadow-[0_14px_30px_rgba(27,45,74,.09)] sm:p-6">
        <div className="flex items-center justify-between text-[9px] text-[#778397]"><span>AVAILABLE BALANCE</span><span className="rounded-full bg-[#eaf4d3] px-2 py-1 text-[#476522]">This month</span></div>
        <div className="mt-2 font-display text-[36px] tracking-[-.05em] text-[#17202e]">₱12,450.80</div>
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#e7ebf1] pt-3"><div><span className="text-[9px] text-[#7b8798]">Spent</span><p className="mt-1 text-[12px] font-semibold text-[#17202e]">₱8,240.00</p></div><div><span className="text-[9px] text-[#7b8798]">Recent</span><p className="mt-1 text-[12px] font-semibold text-[#17202e]">Groceries, ₱840</p></div></div>
      </div>
    </div>
  );
  return (
    <div className="flex min-h-[220px] items-center justify-center bg-[#d6efa3] p-5 sm:p-8">
      <div className="w-full max-w-[400px] rounded-[17px] bg-[#17202e] p-5 text-white shadow-[0_15px_32px_rgba(35,55,22,.2)] sm:p-6">
        <div className="flex items-center justify-between"><span className="text-[10px] font-semibold">Upper body</span><span className="text-[9px] text-white/50">TODAY’S SESSION</span></div>
        <p className="mt-1 text-[9px] text-white/55">Dumbbell press, 18 kg</p>
        <div className="mt-5 flex gap-2">{[0, 1, 2, 3].map((set) => <span key={set} className={"h-2 flex-1 rounded-full " + (set < 2 ? "bg-[#c8f36a]" : "bg-white/15")} />)}</div>
        <div className="mt-2 flex justify-between text-[9px] text-white/55"><span>2 sets complete</span><span>10 reps each</span></div>
      </div>
    </div>
  );
}

function StoreBlock({ id }: { id?: string }) {
  return (
    <div id={id} className="relative isolate scroll-mt-8 overflow-hidden rounded-[26px] border border-[#dce3f0] bg-[linear-gradient(145deg,#fff_0%,#f8faff_55%,#eff3fb_100%)] p-5 shadow-[0_14px_34px_rgba(23,40,68,.08)] sm:p-7 lg:min-w-[445px]">
      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="grid size-[54px] shrink-0 place-items-center rounded-[18px] border border-[#e2e8f2] bg-white shadow-[0_5px_15px_rgba(23,40,68,.07)]">
              <WindowsMark className="size-[22px]" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[.13em] text-[#61718d]">Fudge for Windows</p>
              <p className="mt-1.5 text-[13px] font-semibold tracking-[-.01em] text-[#17202e]">Your day, in better flow.</p>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-display text-[28px] font-semibold leading-none tracking-[-.055em] text-[#101722]">₱149</p>
          </div>
        </div>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
          <WindowsDownloadBadge />
          <p className="text-[11px] leading-[1.9] text-[#52617a]">No subscription.<br />One-time purchase.</p>
        </div>
      </div>
    </div>
  );
}

function WindowsDownloadBadge() {
  const { checkout } = DownloadStore();
  return (
    <button type="button" onClick={() => checkout()} aria-disabled="true" tabIndex={-1} aria-label="Windows purchase button preview" className="group inline-flex h-[64px] shrink-0 cursor-pointer items-center gap-3 rounded-[14px] border border-[#27364f] bg-[#17202e] px-5 text-left text-white shadow-[0_7px_18px_rgba(23,32,46,.18)] outline-none transition duration-200 ease-out hover:-translate-y-0.5 hover:border-[#3d5275] hover:bg-[#202d42] hover:shadow-[0_11px_24px_rgba(23,32,46,.24)] active:translate-y-0">
      <WindowsMark className="size-5" />
      <span className="flex flex-col leading-none">
        <span className="text-[8px] tracking-[.08em] text-white/65">GET IT FOR</span>
        <span className="mt-1 text-[15px] font-semibold tracking-[-.03em]">Windows</span>
      </span>
      <ArrowRight aria-hidden="true" className="ml-1 size-[17px] text-[#8faaff] transition-transform duration-200 group-hover:translate-x-1" />
    </button>
  );
}

function FudgeMark() {
  return <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-[#17202e] text-[#c8f36a]">
    <AudioLines className="size-[18px]" />
  </span>;
}

function WindowsMark({ className = "size-3.5" }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={`${className} text-[#315deb]`} fill="currentColor"><path d="M2 4.9 10 3.8v7.3H2V4.9Zm9.2-1.3L22 2v9.1H11.2V3.6ZM2 12.3h8v7.4L2 18.6v-6.3Zm9.2 0H22v9.1l-10.8-1.5v-7.6Z" /></svg>;
}
