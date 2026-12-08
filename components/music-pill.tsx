"use client";

type MusicPillProps = {
  title: string;
  artist: string;
  albumArt: string | null;
  isPlaying: boolean;
  waveColor: string;
};

/** Shared compact now-playing display for the Island and chat surfaces. */
export function MusicPill({ title, artist, albumArt, isPlaying, waveColor }: MusicPillProps) {
  return (
    <div
      aria-label={`Now playing ${title} by ${artist}`}
      className="island-compact-content flex h-12 w-full min-w-0 items-center gap-2.5 rounded-full px-3"
    >
      <span aria-hidden="true" className="flex h-6 w-5 shrink-0 items-center justify-center gap-[2px]">
        {[9, 16, 12, 21, 14].map((height, index) => (
          <span
            key={index}
            className={`${isPlaying ? "music-bar" : "music-bar-still"} w-[2px] rounded-full`}
            style={{ height, backgroundColor: waveColor, animationDelay: `${index * 85}ms` }}
          />
        ))}
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 leading-tight">
        <span className="truncate text-[11px] font-semibold text-[color:var(--fg)]">{title}</span>
        <span className="truncate text-[10px] text-[color:color-mix(in_srgb,var(--fg)_68%,transparent)]">{artist}</span>
      </span>
      <span
        aria-hidden="true"
        className="size-10 shrink-0 rounded-[11px] border border-[color:color-mix(in_srgb,var(--fg)_14%,transparent)] bg-cover bg-center"
        style={albumArt ? { backgroundImage: `url(${albumArt})` } : undefined}
      />
    </div>
  );
}
