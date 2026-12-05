import type { Metadata } from "next";
import { ArrowDownToLine, ArrowRight, KeyRound, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Activation — Fudge",
  description: "Install Fudge for Windows and save your sample activation code.",
};

const activationCode = "F4DG";
const codeFile = `Fudge activation code\n${activationCode}\n\nDemo only — not valid for activation yet.\n`;

export default function ActivationPage() {
  return (
    <main className="min-h-dvh bg-[#f8f9fc] px-5 py-10 text-[#151821] sm:px-8 sm:py-14">
      <div className="mx-auto max-w-[760px]">
        <div className="mb-8 flex items-center gap-2.5">
          <span aria-hidden="true" className="grid size-9 place-items-center rounded-[11px] bg-[#17202e] text-white">
            <KeyRound className="size-[17px]" />
          </span>
          <span className="font-display text-[19px] font-semibold tracking-[-.045em]">fudge</span>
          <span className="ml-1 rounded-full border border-[#dce3f0] bg-white px-2.5 py-1 text-[10px] font-medium text-[#61718d]">Activation</span>
        </div>

        <section className="relative isolate overflow-hidden rounded-[28px] border border-[#dce3f0] bg-[linear-gradient(145deg,#fff_0%,#f8faff_55%,#eff3fb_100%)] p-6 shadow-[0_18px_48px_rgba(23,40,68,.08)] sm:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-[#315deb]/[0.045] blur-3xl" />

          <div className="relative">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#dce3f0] bg-white/80 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.12em] text-[#52617a]">
              <span className="size-1.5 rounded-full bg-[#315deb]" />
              Windows setup
            </p>
            <h1 className="font-display mt-5 max-w-xl text-[clamp(2.2rem,6vw,3.8rem)] leading-[1.02] tracking-[-.055em] text-[#17202e]">
              Get Fudge ready for your desktop.
            </h1>
            <p className="mt-4 max-w-lg text-[14px] leading-6 text-[#657188]">
              Install the app, then keep your activation code somewhere safe.
            </p>

            <div className="mt-8 rounded-[20px] border border-[#dce3f0] bg-white/85 p-4 shadow-[0_6px_20px_rgba(23,40,68,.045)] sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#52617a]">
                  <KeyRound aria-hidden="true" className="size-4 text-[#315deb]" />
                  Sample activation code
                </p>
                <span className="rounded-full bg-[#eef2fb] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[.09em] text-[#52617a]">Demo</span>
              </div>
              <p className="mt-4 overflow-x-auto rounded-[14px] bg-[#17202e] px-4 py-4 font-mono text-center text-[clamp(1.05rem,4vw,1.55rem)] font-semibold tracking-[.16em] text-white sm:px-6 sm:py-5">
                {activationCode}
              </p>
              <p className="mt-3 text-[11px] leading-5 text-[#748095]">
                Preview code only. Activation is not connected yet.
              </p>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <a
                href="/downloads/Fudge_0.1.0_x64-setup.exe"
                download
                className="group inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-[14px] bg-[#17202e] px-5 text-[13px] font-semibold text-white shadow-[0_7px_18px_rgba(23,32,46,.16)] outline-none transition duration-200 hover:-translate-y-0.5 hover:bg-[#24334b] hover:shadow-[0_11px_24px_rgba(23,32,46,.22)] focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-2"
              >
                <ArrowDownToLine aria-hidden="true" className="size-4 text-[#8faaff]" />
                Download Fudge installer
                <ArrowRight aria-hidden="true" className="size-4 text-[#8faaff] transition-transform group-hover:translate-x-0.5" />
              </a>
              <a
                href={`data:text/plain;charset=utf-8,${encodeURIComponent(codeFile)}`}
                download="fudge-activation-code.txt"
                className="inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-[14px] border border-[#dce3f0] bg-white px-5 text-[13px] font-semibold text-[#25334a] shadow-[0_3px_10px_rgba(23,40,68,.035)] outline-none transition duration-200 hover:-translate-y-0.5 hover:border-[#b8c8e8] hover:bg-[#f7f9fd] focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-2"
              >
                <ArrowDownToLine aria-hidden="true" className="size-4 text-[#315deb]" />
                Download code (.txt)
              </a>
            </div>

            <p className="mt-5 flex items-start gap-2 text-[11px] leading-5 text-[#748095]">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#315deb]" />
              This is placeholder data for the activation page preview; the sample code will not unlock the app.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
