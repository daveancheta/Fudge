"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIslandTheme } from "@/components/island-theme-provider";
import { getIslandTheme } from "@/lib/themes";

const Select = SelectPrimitive.Root;
const SelectValue = SelectPrimitive.Value;

function SelectTrigger({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Trigger>) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      className={cn(
        "flex h-9 w-full items-center justify-between gap-2 rounded-md border border-white/[0.14] bg-[#141414] px-3 text-left text-[12px] text-white outline-none transition-colors hover:border-white/25 hover:bg-white/[0.035] focus-visible:border-white/40 focus-visible:ring-2 focus-visible:ring-white/10 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <SelectPrimitive.Icon className="shrink-0 text-white/45"><ChevronDown aria-hidden="true" className="size-3.5" /></SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Popup>) {
  const { themeId } = useIslandTheme();
  const theme = getIslandTheme(themeId);
  const themeStyle = { "--bg": theme.bg, "--fg": theme.fg, "--ac": theme.accent } as React.CSSProperties;
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner className="z-[100] outline-none" sideOffset={5}>
        <SelectPrimitive.Popup
          data-slot="select-content"
          data-island-themed-popup="true"
          style={themeStyle}
          className={cn("min-w-[var(--anchor-width)] overflow-hidden rounded-lg border border-white/[0.12] bg-[#191919] text-white shadow-[0_14px_36px_rgba(0,0,0,0.48)] outline-none", className)}
          {...props}
        >
          <SelectPrimitive.List className="scrollable-div max-h-[min(280px,var(--available-height))] overflow-y-auto p-1">
            {children}
          </SelectPrimitive.List>
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

function SelectItem({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn("flex min-h-8 cursor-default items-center gap-2 rounded px-2.5 py-1.5 text-[11px] text-white/75 outline-none select-none data-highlighted:bg-white/[0.08] data-highlighted:text-white data-disabled:opacity-40", className)}
      {...props}
    >
      <SelectPrimitive.ItemIndicator className="grid size-3.5 shrink-0 place-items-center text-white/75"><Check aria-hidden="true" className="size-3" /></SelectPrimitive.ItemIndicator>
      <SelectPrimitive.ItemText className="min-w-0 flex-1 truncate">{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}

export { Select, SelectContent, SelectItem, SelectTrigger, SelectValue };
