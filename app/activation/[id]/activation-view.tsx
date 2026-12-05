"use client"
import Image from "next/image";
import { ArrowDownToLine, ArrowRight } from "lucide-react";
import ActivationCodeActions from "../activation-code-actions";
import { DownloadStore } from "@/store/download-store";
import { useEffect, useState } from "react";

export default function ActivationPage({ id }: { id: string }) {
    const codeFile = `Fudge activation code\n${id.toUpperCase()}`;
    const { confirmPayment, activation } = DownloadStore()

    useEffect(() => {
        confirmPayment(id)
    }, [id])

    return (
        <main className="min-h-dvh overflow-y-auto bg-[#f8f9fc] text-[#151821]">
            <header className="mx-auto flex w-full max-w-[1180px] items-center justify-between border-b border-[#e1e6ef] px-5 py-4 sm:px-8 sm:py-5">
                <div className="flex items-center gap-2.5">
                    <Image
                        src="/fudge-app-icon.png"
                        alt=""
                        width={36}
                        height={36}
                        priority
                        className="size-9 rounded-[11px]"
                    />
                    <span className="font-display text-[19px] font-semibold tracking-[-.045em]">fudge</span>
                </div>
                <span className="text-[12px] font-medium text-[#596477]">Windows setup</span>
            </header>

            <section className="mx-auto w-full max-w-[980px] px-5 pb-12 pt-10 sm:px-8 sm:pb-16 sm:pt-14">
                <div className="max-w-[620px]">
                    <h1 className="font-display text-[clamp(2rem,4.5vw,3rem)] leading-[1.05] tracking-[-.05em] text-[#17202e]">
                        Set up your space.
                    </h1>
                    <p className="mt-3 text-[15px] leading-6 text-[#5e697a]">
                        Install Fudge and keep your activation code close by.
                    </p>
                </div>

                <div className="mt-8 grid items-stretch gap-4 md:grid-cols-2">
                    <section aria-labelledby="installer-title" className="flex h-full flex-col rounded-[18px] border border-[#dce2ec] bg-white p-5 shadow-[0_4px_16px_rgba(23,40,68,.045)] sm:p-6">
                        <div className="flex items-center gap-3.5">
                            <Image
                                src="/fudge-app-icon.png"
                                alt=""
                                width={48}
                                height={48}
                                className="size-12 rounded-[12px]"
                            />
                            <div>
                                <h2 id="installer-title" className="text-[16px] font-semibold tracking-[-.02em] text-[#17202e]">
                                    Fudge for Windows
                                </h2>
                                <p className="mt-1 text-[13px] text-[#5e697a]">Version 0.1.0 · 64-bit</p>
                            </div>
                        </div>

                        <p className="mt-6 text-[14px] leading-5 text-[#5e697a]">
                            Open the downloaded file to install Fudge.
                        </p>

                        <a
                            href="/downloads/Fudge_0.1.0_x64-setup.exe"
                            download
                            className="group mt-auto inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-[11px] bg-[#17202e] px-4 text-[14px] font-semibold text-white shadow-[0_2px_5px_rgba(0,0,0,.14)] outline-none transition duration-200 hover:-translate-y-0.5 hover:bg-[#315deb] hover:shadow-[0_6px_14px_rgba(23,40,68,.18)] focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-2 active:translate-y-0"
                        >
                            <ArrowDownToLine aria-hidden="true" className="size-4" />
                            Download installer
                            <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
                        </a>
                    </section>

                    <section aria-labelledby="activation-code-title" className="flex h-full flex-col rounded-[18px] border border-[#dce2ec] bg-[#f3f6fa] p-5 sm:p-6">
                        <h2 id="activation-code-title" className="text-[15px] font-semibold text-[#25334a]">
                            Activation code
                        </h2>

                        <p className="mt-5 rounded-[11px] border border-[#dce2ec] bg-white px-4 py-4 text-center font-mono text-[32px] font-semibold tabular-nums tracking-[.18em] text-[#17202e]">
                            {activation?.updatedActivation.activationCode.toUpperCase()}
                        </p>

                        <div className="mt-auto pt-5">
                            <ActivationCodeActions code={activation?.updatedActivation.activationCode.toUpperCase() as string} codeFile={codeFile} />
                        </div>
                    </section>
                </div>
            </section>
        </main>
    );
}
