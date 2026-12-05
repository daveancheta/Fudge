"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download } from "lucide-react";

export default function ActivationCodeActions({ code, codeFile }: { code: string; codeFile: string }) {
  const [copyState, setCopyState] = useState<"copied" | "failed" | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
  }, []);

  async function copyCode() {
    if (copyTimer.current) clearTimeout(copyTimer.current);
    try {
      await navigator.clipboard.writeText(code);
      setCopyState("copied");
      copyTimer.current = setTimeout(() => setCopyState(null), 2000);
    } catch {
      setCopyState("failed");
    }
  }

  const downloadHref = `data:text/plain;charset=utf-8,${encodeURIComponent(codeFile)}`;

  return (
    <>
      <div className="flex w-fit max-w-full overflow-hidden rounded-[12px] border border-[#dce2ec]">
        <button
          type="button"
          onClick={copyCode}
          className="inline-flex min-h-12 items-center justify-center gap-2 bg-[#17202e] px-4 text-[14px] font-semibold text-white outline-none transition-colors hover:bg-[#202d42] focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#315deb] active:bg-[#101722]"
        >
          {copyState === "copied"
            ? <Check aria-hidden="true" className="size-4 text-[#34d399]" />
            : <Copy aria-hidden="true" className="size-4" />}
          <span className={copyState === "copied" ? "text-[#34d399]" : undefined}>
            {copyState === "copied" ? "Copied" : "Copy"}
          </span>
        </button>
        <a
          href={downloadHref}
          download="fudge-activation-code.txt"
          className="inline-flex min-h-12 items-center justify-center gap-2 border-l border-[#dce2ec] bg-white px-4 text-[14px] font-semibold text-[#25334a] outline-none transition-colors hover:bg-[#f1f4f8] focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#315deb] active:bg-[#e8edf5]"
        >
          <Download aria-hidden="true" className="size-4 text-[#52617a]" />
          Save as .txt
        </a>
      </div>
      <p aria-live="polite" className="mt-2 min-h-5 text-[13px] leading-5 text-[#52617a]">
        {copyState === "copied" ? "Activation code copied." : copyState === "failed" ? "Copy unavailable. Use Save as .txt." : ""}
      </p>
    </>
  );
}
