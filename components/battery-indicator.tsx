"use client";

type BatteryIndicatorProps = {
  percentage: number | null;
  size?: "compact" | "large";
};

/** Vertical battery with a continuous, theme-colored level fill. */
export function BatteryIndicator({ percentage, size = "compact" }: BatteryIndicatorProps) {
  const level = Math.max(0, Math.min(100, percentage ?? 0));
  const large = size === "large";
  const lowBattery = percentage !== null && percentage <= 30;

  return (
    <span
      role="img"
      aria-label={percentage === null ? "Battery unavailable" : `Battery ${Math.round(level)} percent`}
      className={`relative mt-[2px] block shrink-0 ${large ? "h-12 w-7 rounded-md" : "h-[18px] w-3 rounded-[3px]"} border border-[color:color-mix(in_srgb,var(--fg)_62%,transparent)]`}
    >
      <span className={`absolute left-1/2 top-0 -translate-x-1/2 -translate-y-full rounded-t-[2px] bg-[color:color-mix(in_srgb,var(--fg)_62%,transparent)] ${large ? "h-[3px] w-3" : "h-[2px] w-[5px]"}`} />
      <span
        aria-hidden="true"
        className={`absolute inset-x-px bottom-px rounded-[1px] transition-[height,background-color] duration-300 ${lowBattery ? "bg-[color:var(--destructive)]" : "bg-[color:var(--ac)]"}`}
        style={{ height: `${level}%` }}
      />
    </span>
  );
}
