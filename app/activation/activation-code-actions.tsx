"use client";

import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";

export default function ActivationCodeActions({ code, codeFile }: { code: string; codeFile: string }) {
  const [copyState, setCopyState] = useState<"copied" | "failed" | null>(null);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  const downloadHref = `data:text/plain;charset=utf-8,${encodeURIComponent(codeFile)}`;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copyCode}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[11px] bg-[#17202e] px-4 text-[13px] font-semibold text-white outline-none transition-colors hover:bg-[#315deb] focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-2 active:bg-[#263b79]"
        >
          {copyState === "copied" ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
          {copyState === "copied" ? "Copied" : "Copy"}
        </button>
        <a
          href={downloadHref}
          download="fudge-activation-code.txt"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[11px] border border-[#cfd8e8] bg-white px-4 text-[13px] font-semibold text-[#25334a] outline-none transition-colors hover:border-[#9aafd9] hover:bg-[#f8f9fc] focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-2 active:bg-[#eef2fb]"
        >
          <Download aria-hidden="true" className="size-4 text-[#315deb]" />
          Save as .txt
        </a>
      </div>
      <p aria-live="polite" className="mt-3 min-h-5 text-[13px] leading-5 text-[#4b5a70]">
        {copyState === "copied" ? "Activation code copied." : copyState === "failed" ? "Copy unavailable. Use Save as .txt." : ""}
      </p>
    </>
  );
}
