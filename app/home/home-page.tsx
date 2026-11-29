"use client";

import { useRef } from "react";
import { AlarmClock, ArrowDownToLine, Calculator, CalendarDays, Check, ChartNoAxesCombined, Download, Dumbbell, ListChecks, Timer, Video } from "lucide-react";
import AppPreview from "./app-preview";

const installers = [
  { name: "Fudge Setup", detail: "Recommended · guided installation", file: "fudge_0.1.0_x64-setup.exe", size: "10.94 MiB", href: "/downloads/fudge_0.1.0_x64-setup.exe", primary: true },
  { name: "Windows Installer", detail: "MSI package", file: "fudge_0.1.0_x64_en-US.msi", size: "11.80 MiB", href: "/downloads/fudge_0.1.0_x64_en-US.msi", primary: false },
];

const tools = [
  { icon: CalendarDays, name: "Calendar", description: "Keep upcoming dates and plans close at hand.", done: false },
  { icon: Timer, name: "Pomodoro", description: "Focus in timed sessions, take restorative breaks, and keep your timer close.", done: false },
  { icon: AlarmClock, name: "Clock", description: "Set alarms, check world clocks, run a timer, or track laps on a stopwatch.", done: false },
  { icon: Video, name: "Meeting", description: "Keep meeting details and your next session in view.", done: false },
  { icon: Calculator, name: "Calculator", description: "Make quick calculations without leaving your current task.", done: false },
  { icon: ListChecks, name: "To-do list", description: "Capture tasks, organize projects, and see what needs your attention today." },
  { icon: ChartNoAxesCombined, name: "Finance tracker", description: "Log spending, follow budgets, and keep account balances in view." },
  { icon: Dumbbell, name: "Gym Buddy", description: "Keep workout plans and progress close during your day.", done: false },
];

export default function DownloadPage() {
  const downloadRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLElement>(null);
  const toolsRef = useRef<HTMLElement>(null);
  const pageRef = useRef<HTMLElement>(null);
  const scrollTo = (ref: { current: HTMLElement | null }) => {
    const page = pageRef.current;
    const target = ref.current;
    if (!page || !target) return;
    const top = target.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop - 80;
    page.scrollTo({ top: Math.max(0, Math.min(top, page.scrollHeight - page.clientHeight)), behavior: "smooth" });
  };
  return (
    <main ref={pageRef} className="home-scroll min-h-dvh overflow-x-hidden bg-white text-[#17191c]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-9 sm:py-7">
        <a href="/home" aria-label="Fudge home" className="inline-flex items-center gap-2.5">
          <FudgeMark />
          <span className="text-[19px] font-semibold tracking-[-.055em]">fudge</span>
        </a>
        <nav aria-label="Page navigation" className="flex items-center gap-5 text-[12px] text-[#69717a] sm:gap-8">
          <button type="button" onClick={() => scrollTo(toolsRef)} className="transition-colors hover:text-[#17191c]">Features</button>
          <button type="button" onClick={() => scrollTo(previewRef)} className="transition-colors hover:text-[#17191c]">Preview</button>
          <button type="button" onClick={() => scrollTo(downloadRef)} className="rounded-full bg-[#17191c] px-4 py-2.5 font-medium text-white transition-colors hover:bg-[#34383d]">Download</button>
        </nav>
      </header>

      <section className="mx-auto grid w-full max-w-6xl gap-12 px-5 pb-12 pt-14 sm:px-9 sm:pb-16 sm:pt-20 lg:grid-cols-[1fr_.72fr] lg:items-end lg:gap-20">
        <div>
          <h1 className="max-w-2xl text-[clamp(3.3rem,8vw,6.5rem)] font-medium leading-[.94] tracking-[-.075em]">Make room for<br />what matters.</h1>
          <p className="mt-6 max-w-lg text-[15px] leading-7 text-[#69717a]">Focus, plan your day, track spending, and keep useful controls a glance away in the Fudge Dynamic Island.</p>
        </div>
        <div ref={downloadRef} className="home-scroll-target scroll-mt-20 border-t border-[#e7e9ec]">
          {installers.map((installer) => <div key={installer.file} className="flex items-center gap-4 border-b border-[#e7e9ec] py-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f3f4f5] text-[#444b53]">{installer.primary ? <Download className="size-4" /> : <ArrowDownToLine className="size-4" />}</span>
            <span className="min-w-0 flex-1"><span className="block text-[13px] font-medium">{installer.name}</span><span className="mt-1 block truncate text-[11px] text-[#818890]">{installer.detail} · {installer.size}</span></span>
            <a href={installer.href} download={installer.file} aria-label={`Download ${installer.name}`} className={`rounded-lg px-3.5 py-2.5 text-[11px] font-medium transition-colors ${installer.primary ? "bg-[#17191c] text-white hover:bg-[#34383d]" : "border border-[#e2e5e8] text-[#34383d] hover:bg-[#f6f7f8]"}`}>Download</a>
          </div>)}
          <p className="mt-3 flex items-center gap-1.5 text-[10px] text-[#858c93]"><Check className="size-3 text-[#5e9a78]" /> Windows 10 and 11 · x64</p>
        </div>
      </section>

      <div className="border-y border-[#eceef0] bg-[#f7f8f9] pt-12 sm:pt-16"><AppPreview sectionRef={previewRef} /></div>

      <section ref={toolsRef} className="home-scroll-target mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-16 sm:px-9 sm:py-24">
        <div className="max-w-xl"><p className="text-[12px] font-medium text-[#69717a]">One small place for the essentials</p><h2 className="mt-3 text-4xl font-medium leading-[1.02] tracking-[-.06em] sm:text-5xl">Your day, within reach.</h2><p className="mt-4 text-[14px] leading-6 text-[#69717a]">Open the Island when you need more room. Collapse it to keep the next useful thing in sight.</p></div>
        <div className="mt-10 grid border-t border-[#e7e9ec] sm:grid-cols-2">
          {tools.map(({ icon: Icon, name, description, done }, index) => <article key={name} className={`flex gap-4 border-b border-[#e7e9ec] py-6 ${index % 2 === 0 ? "sm:pr-8" : "sm:border-l sm:pl-8"}`}>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f3f4f5] text-[#3f474f]"><Icon aria-hidden="true" className="size-[17px]" /></span>
            <div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-3"><h3 className="text-[14px] font-semibold">{name}</h3>{done && <span className="shrink-0 rounded-full bg-[#edf5ef] px-2 py-1 text-[9px] font-medium text-[#4b7c5b]">Done</span>}</div><p className="mt-1.5 max-w-sm text-[12px] leading-5 text-[#737b83]">{description}</p></div>
          </article>)}
        </div>
        <p className="mt-8 max-w-2xl text-[12px] leading-6 text-[#858c93]">The Island also brings together media controls, quick commands, and customizable settings. Your tasks, budgets, and preferences stay on your device.</p>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl items-center justify-between border-t border-[#e7e9ec] px-5 py-5 text-[10px] text-[#858c93] sm:px-9"><span>© {new Date().getFullYear()} Fudge</span><span className="inline-flex items-center gap-2"><FudgeMark small /> Built to stay out of the way</span></footer>
    </main>
  );
}

function FudgeMark({ small = false }: { small?: boolean }) {
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-xl bg-[#17191c] text-white ${small ? "size-6 rounded-lg" : "size-9"}`}>
    <svg viewBox="0 0 36 36" className={small ? "size-4" : "size-[23px]"} fill="none">
      <circle cx="12" cy="12.5" r="1.8" fill="currentColor" />
      <circle cx="24" cy="12.5" r="1.8" fill="currentColor" />
      <path d="M9 22.5h2.4l2-3.5 3.1 7 3.1-7 2 3.5H27" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>;
}
