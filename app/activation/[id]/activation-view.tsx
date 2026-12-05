"use client"
import Image from "next/image";
import Link from "next/link";
import { ArrowDownToLine, ArrowRight, Check, LoaderCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { DownloadStore } from "@/store/download-store";
import ActivationCodeActions from "../activation-code-actions";
import styles from "./activation-view.module.css";

export default function ActivationPage({ id }: { id: string }) {
    const confirmPayment = DownloadStore((state) => state.confirmPayment);
    const activation = DownloadStore((state) => state.activation);
    const [verification, setVerification] = useState<{
        orderId: string;
        status: "loading" | "error" | "complete";
    } | null>(null);
    const [retryCount, setRetryCount] = useState(0);
    const [downloadState, setDownloadState] = useState<"idle" | "loading" | "complete" | "error">("idle");

    useEffect(() => {
        let isCurrent = true;

        void confirmPayment(id)
            .then(() => {
                if (isCurrent) setVerification({ orderId: id, status: "complete" });
            })
            .catch(() => {
                if (isCurrent) {
                    setVerification({ orderId: id, status: "error" });
                }
            });

        return () => {
            isCurrent = false;
        };
    }, [confirmPayment, id, retryCount]);

    const isLoading = !verification || verification.orderId !== id || verification.status === "loading";
    const hasVerificationError = verification?.orderId === id && verification.status === "error";
    const activationCode = activation?.updatedActivation.activationCode;
    const paymentConfirmed = activation?.checkout.status === "paid"
        && activation.updatedActivation.status === "paid";
    const verifiedCode = activation?.checkout.status === "paid"
        && activation.updatedActivation.status === "paid"
        ? activationCode
        : null;
    const hasVerifiedCode = typeof verifiedCode === "string" && verifiedCode.length > 0;
    const codeFile = hasVerifiedCode ? `Fudge activation code\n${verifiedCode.toUpperCase()}` : "";
    const isInstallerBusy = isLoading || downloadState === "loading";
    const statusText = isLoading
        ? "Checking payment"
        : paymentConfirmed
            ? "Payment confirmed"
            : hasVerificationError
                ? "Payment check needed"
                : "Payment pending";
    const retryPaymentCheck = () => {
        setVerification({ orderId: id, status: "loading" });
        setRetryCount((count) => count + 1);
    };
    const downloadInstaller = async () => {
        setDownloadState("loading");

        try {
            const response = await fetch("/downloads/Fudge_0.1.0_x64_en-US.msi");
            if (!response.ok) throw new Error("Installer download failed.");

            const installer = await response.blob();
            const downloadUrl = URL.createObjectURL(installer);
            const link = document.createElement("a");
            link.href = downloadUrl;
            link.download = "Fudge_0.1.0_x64_en-US.msi";
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
            setDownloadState("complete");
        } catch {
            setDownloadState("error");
        }
    };

    return (
        <main className={`${styles.page} h-dvh overflow-x-hidden overflow-y-auto overscroll-y-contain bg-[#f8f9fc] text-[#151821]`}>
            <header className="mx-auto flex w-full max-w-[1180px] items-center px-5 py-4 sm:px-8 sm:py-5">
                <Link href="/home" aria-label="Fudge home" className="inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-4">
                    <Image src="/fudge-app-icon.png" alt="" width={36} height={36} priority className="size-9 rounded-[11px]" />
                    <span className="font-display text-[19px] font-semibold tracking-[-.045em]">fudge</span>
                </Link>
            </header>

            <section className="mx-auto w-full max-w-[1180px] px-5 pb-8 pt-5 sm:px-8 sm:pb-10 sm:pt-7">
                <div className="mx-auto max-w-[720px] text-center">
                    <p key={id} role="status" aria-live="polite" className={`${styles.statusPill} mb-4 inline-flex min-h-10 items-center gap-2.5 rounded-full bg-[#17202e] px-4 py-2 text-[13px] font-semibold text-white`}>
                        <span aria-hidden="true" className="size-2 rounded-full bg-[#34d399]" />
                        {statusText}
                    </p>
                    <h1 className="font-display text-[clamp(2.4rem,5vw,4rem)] leading-[.98] tracking-[-.025em] text-[#17202e]">
                        You&apos;re in.
                    </h1>
                    <p className="mt-3 text-[15px] leading-6 text-[#5e697a]">
                        Download, install, and activate Fudge in three quick steps.
                    </p>
                </div>

                <ol className="mx-auto mt-7 max-w-[720px] list-none space-y-7 rounded-[18px] border border-[#dce2ec] bg-white p-5 shadow-[0_3px_14px_rgba(23,40,68,.045)] sm:mt-8 sm:p-8">
                    <li className="relative grid grid-cols-[40px_minmax(0,1fr)] items-start gap-x-4">
                        <span aria-hidden="true" className="relative z-10 grid size-10 place-items-center rounded-full border border-[#dce2ec] bg-white font-mono text-[14px] font-semibold tabular-nums text-[#17202e]">
                            {downloadState === "loading" || downloadState === "complete"
                                ? <Check className="size-4 text-[#34d399]" />
                                : "01"}
                        </span>
                        <span aria-hidden="true" className="absolute left-[19px] top-10 bottom-[-28px] w-px bg-[#dce2ec]" />
                        <div className="min-w-0 pt-1">
                            <h2 className="font-display text-[20px] font-semibold tracking-[-.025em] text-[#17202e]">
                                <span className="sr-only">Step 1: </span>
                                Download the installer
                            </h2>
                            <button
                                type="button"
                                onClick={() => void downloadInstaller()}
                                disabled={isInstallerBusy}
                                aria-busy={isInstallerBusy}
                                className="group mt-4 inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-[14px] border border-[#27364f] bg-[#17202e] px-5 text-[15px] font-semibold text-white shadow-[0_7px_18px_rgba(23,32,46,.18)] outline-none transition duration-200 ease-out hover:-translate-y-0.5 hover:border-[#3d5275] hover:bg-[#202d42] hover:shadow-[0_11px_24px_rgba(23,32,46,.24)] active:translate-y-0 focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-80"
                            >
                                {isInstallerBusy ? (
                                    <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                                ) : downloadState === "complete" ? (
                                    <Check aria-hidden="true" className="size-4 text-[#34d399]" />
                                ) : (
                                    <ArrowDownToLine aria-hidden="true" className="size-4" />
                                )}
                                {isLoading
                                    ? "Checking payment…"
                                    : downloadState === "loading"
                                    ? "Downloading MSI…"
                                    : downloadState === "complete"
                                        ? "Download started"
                                        : downloadState === "error"
                                            ? "Try download again"
                                            : "Download Fudge for Windows"}
                                {!isInstallerBusy && downloadState === "idle" && (
                                    <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
                                )}
                            </button>
                            {downloadState === "error" ? (
                                <p role="alert" className="mt-3 text-[14px] leading-5 text-[#8b3030]">
                                    We couldn&apos;t download the installer. Please try again.
                                </p>
                            ) : downloadState === "complete" ? (
                                <p role="status" className="mt-3 text-[14px] leading-5 text-[#52617a]">
                                    The installer is in your downloads.
                                </p>
                            ) : null}
                        </div>
                    </li>

                    <li className="relative grid grid-cols-[40px_minmax(0,1fr)] items-start gap-x-4">
                        <span aria-hidden="true" className="relative z-10 grid size-10 place-items-center rounded-full border border-[#dce2ec] bg-white font-mono text-[14px] font-semibold tabular-nums text-[#17202e]">02</span>
                        <span aria-hidden="true" className="absolute left-[19px] top-10 bottom-[-28px] w-px bg-[#dce2ec]" />
                        <p className="pt-2 text-[15px] leading-6 text-[#17202e]">
                            <span className="sr-only">Step 2: </span>
                            <span className="font-semibold">Install Fudge.</span> Open the downloaded file.
                        </p>
                    </li>

                    <li className="grid grid-cols-[40px_minmax(0,1fr)] items-start gap-x-4">
                        <span aria-hidden="true" className="relative z-10 grid size-10 place-items-center rounded-full border border-[#dce2ec] bg-white font-mono text-[14px] font-semibold tabular-nums text-[#17202e]">03</span>
                        <div className="min-w-0 pt-1">
                            <h3 className="font-display text-[20px] font-semibold tracking-[-.025em] text-[#17202e]">
                                <span className="sr-only">Step 3: </span>
                                Activate Fudge
                            </h3>
                            <div className={`${styles.codeSurface} mt-4 rounded-[12px] p-4 sm:p-5`}>
                                {isLoading ? (
                                    <div role="status" aria-label="Loading activation code" className="flex min-h-[58px] items-center justify-center">
                                        <span className={styles.codeSkeleton} aria-hidden="true">
                                            <span /><span /><span /><span />
                                        </span>
                                    </div>
                                ) : hasVerifiedCode ? (
                                    <p className="min-h-[58px] text-center font-mono text-[clamp(2rem,4vw,2.7rem)] font-semibold tabular-nums tracking-[.2em] text-[#17202e]">
                                        {verifiedCode.toUpperCase()}
                                    </p>
                                ) : (
                                    <div className="text-center">
                                        <p role={hasVerificationError ? "alert" : "status"} className="text-[14px] leading-5 text-[#52617a]">
                                            {hasVerificationError
                                                ? "We couldn't confirm this payment. Try again."
                                                : paymentConfirmed
                                                    ? "Your code is still being prepared. Check again in a moment."
                                                    : "Payment is still processing. Check again in a moment."}
                                        </p>
                                        <button
                                            type="button"
                                            onClick={retryPaymentCheck}
                                            className="mt-3 inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#cfd8e8] bg-white px-4 text-[14px] font-semibold text-[#17202e] outline-none transition-colors hover:bg-[#f1f4f8] focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-2 active:bg-[#e8edf5]"
                                        >
                                            <RefreshCw aria-hidden="true" className="mr-2 size-4" />
                                            Retry
                                        </button>
                                    </div>
                                )}

                                {hasVerifiedCode && !isLoading && (
                                    <>
                                        <div aria-hidden="true" className={`${styles.codeDivider} my-4`} />
                                        <ActivationCodeActions code={verifiedCode.toUpperCase()} codeFile={codeFile} />
                                        <p className="mt-3 text-[14px] leading-5 text-[#52617a]">
                                            Keep this code. You&apos;ll need it to activate Fudge.
                                        </p>
                                    </>
                                )}
                            </div>
                        </div>
                    </li>
                </ol>
            </section>
        </main>
    );
}
