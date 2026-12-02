"use client";

import { useEffect, useState } from "react";
import { BookOpen, MoonStar, Sun } from "lucide-react";
import { loadKjvVerseLibrary, type BibleVerse } from "@/lib/bible-library";

const prayers = {
  morning: {
    title: "A prayer for the morning",
    text: "God, thank you for the gift of this new day. Give me wisdom for the choices ahead, patience with others, and courage to do what is right. Help me notice the good around me and care for the people I meet. Amen.",
  },
  evening: {
    title: "A prayer before sleep",
    text: "God, thank you for carrying me through this day. Help me release what I cannot change, make peace with where I fell short, and rest without fear. Comfort those who need it, and renew my strength for tomorrow. Amen.",
  },
} as const;

const fallbackVerses: BibleVerse[] = [
  { text: "I will both lay me down in peace, and sleep: for thou, Lord, only makest me dwell in safety.", reference: "Psalm 4:8 - KJV" },
  { text: "The Lord is my shepherd; I shall not want.", reference: "Psalm 23:1 - KJV" },
  { text: "Be still, and know that I am God.", reference: "Psalm 46:10 - KJV" },
  { text: "Trust in the Lord with all thine heart; and lean not unto thine own understanding.", reference: "Proverbs 3:5 - KJV" },
  { text: "I can do all things through Christ which strengtheneth me.", reference: "Philippians 4:13 - KJV" },
  { text: "Casting all your care upon him; for he careth for you.", reference: "1 Peter 5:7 - KJV" },
  { text: "Let all your things be done with charity.", reference: "1 Corinthians 16:14 - KJV" },
];

function verseForDate(date: Date, library: BibleVerse[]) {
  const dayKey = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  let hash = 2_166_136_261;
  for (let index = 0; index < dayKey.length; index += 1) {
    hash ^= dayKey.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return library[(hash >>> 0) % library.length];
}

export function PrayerIslandTool() {
  const [period, setPeriod] = useState<"morning" | "evening">("morning");
  const [today, setToday] = useState<Date | null>(null);
  const [verseLibrary, setVerseLibrary] = useState<BibleVerse[]>(fallbackVerses);
  const [libraryReady, setLibraryReady] = useState(false);
  useEffect(() => {
    const current = new Date();
    setToday(current);
    setPeriod(current.getHours() < 17 ? "morning" : "evening");
    let active = true;
    void loadKjvVerseLibrary().then((library) => {
      if (active) {
        setVerseLibrary(library);
        setLibraryReady(true);
      }
    }).catch((error) => console.error("Could not load the Bible verse library:", error));
    return () => { active = false; };
  }, []);

  const prayer = prayers[period];
  const verse = verseForDate(today ?? new Date(0), verseLibrary);
  const PeriodIcon = period === "morning" ? Sun : MoonStar;

  return <section aria-label="Prayer and verse of the day" className="flex h-full min-h-0 w-full flex-col overflow-hidden px-7 py-6 text-[color:var(--fg)] sm:px-9">
    <div className="flex shrink-0 items-center justify-between gap-4">
      <div><p className="text-[9px] font-medium uppercase tracking-[0.18em] opacity-45">Daily reflection</p><p className="mt-1 text-[11px] opacity-60">A quiet moment for your day</p></div>
      <div role="tablist" aria-label="Choose a prayer" className="flex shrink-0 items-center gap-1 rounded-full border border-[color:var(--fg)]/[0.12] p-1">
        {(["morning", "evening"] as const).map((item) => {
          const Icon = item === "morning" ? Sun : MoonStar;
          return <button key={item} type="button" role="tab" aria-selected={period === item} onClick={() => setPeriod(item)} className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-[10px] capitalize transition-colors ${period === item ? "bg-[color:var(--ac)] text-[color:var(--bg)]" : "opacity-55 hover:bg-[color:var(--fg)]/[0.06] hover:opacity-90"}`}><Icon aria-hidden="true" className="size-3.5" />{item}</button>;
        })}
      </div>
    </div>

    <article key={period} className="animate-in fade-in slide-in-from-bottom-1 my-auto w-full max-w-[470px] self-center py-6 duration-200">
      <div className="border-l-2 border-[color:var(--ac)] pl-5 sm:pl-7">
        <div className="flex items-center gap-2.5 text-[color:var(--ac)]"><PeriodIcon aria-hidden="true" className="size-4" /><h2 className="text-[13px] font-medium tracking-[-0.02em] text-[color:var(--fg)]">{prayer.title}</h2></div>
        <p className="mt-5 text-[15px] leading-[1.9] opacity-80">{prayer.text}</p>
      </div>
    </article>

    <article className="shrink-0 border-t border-[color:var(--fg)]/[0.12] pt-4">
      <div className="flex items-center gap-2 text-[color:var(--ac)]"><BookOpen aria-hidden="true" className="size-3.5" /><p className="text-[9px] font-medium uppercase tracking-[0.16em]">Verse of the day</p><span className="ml-auto text-[8px] uppercase tracking-[0.1em] opacity-40">{libraryReady ? "KJV · 31,102 verses" : "Loading KJV library"}</span></div>
      <blockquote className="mt-3 max-w-[480px] font-serif text-[15px] leading-[1.65] tracking-[0.005em]">&ldquo;{verse.text}&rdquo;</blockquote>
      <p className="mt-2 text-[9px] font-medium uppercase tracking-[0.12em] opacity-50">{verse.reference}</p>
    </article>
  </section>;
}
