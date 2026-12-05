"use client"
import Image from "next/image";
import { ArrowDownToLine, ArrowRight, Check, LoaderCircle, RefreshCw } from "lucide-react";
import ActivationCodeActions from "../activation-code-actions";
import { DownloadStore } from "@/store/download-store";
import { useEffect, useState } from "react";

export default function ActivationPage({ id }: { id: string }) {
    const confirmPayment = DownloadStore((state) => state.confirmPayment);
    const activation = DownloadStore((state) => state.activation);
    const [verification, setVerification] = useState<{
        orderId: string;
        status: "loading" | "error" | "complete";
        message?: string;
    } | null>(null);
    const [retryCount, setRetryCount] = useState(0);
    const [downloadState, setDownloadState] = useState<"idle" | "loading" | "complete" | "error">("idle");
    const [downloadError, setDownloadError] = useState<string | null>(null);

    useEffect(() => {
        let isCurrent = true;

        void confirmPayment(id)
            .then(() => {
                if (isCurrent) setVerification({ orderId: id, status: "complete" });
            })
            .catch((reason: unknown) => {
                if (isCurrent) {
                    setVerification({
                        orderId: id,
                        status: "error",
                        message: reason instanceof Error ? reason.message : "Could not verify this payment."
                    });
                }
            });

        return () => {
            isCurrent = false;
        };
    }, [confirmPayment, id, retryCount]);

    const isLoading = verification?.orderId !== id || verification.status === "loading";
    const error = verification?.orderId === id && verification.status === "error"
        ? verification.message ?? "Could not verify this payment."
        : null;
    const activationCode = activation?.updatedActivation.activationCode;
    const verifiedCode = activation?.checkout.status === "paid"
        && activation.updatedActivation.status === "paid"
        ? activationCode
        : null;
    const hasVerifiedCode = typeof verifiedCode === "string" && verifiedCode.length > 0;
    const codeFile = hasVerifiedCode ? `Fudge activation code\n${verifiedCode.toUpperCase()}` : "";
    const isInstallerBusy = isLoading || downloadState === "loading";
    const retryPaymentCheck = () => {
        setVerification({ orderId: id, status: "loading" });
        setRetryCount((count) => count + 1);
    };
    const downloadInstaller = async () => {
        setDownloadState("loading");
        setDownloadError(null);

        try {
            const response = await fetch("/downloads/Fudge_0.1.0_x64_en-US.msi");
            if (!response.ok) throw new Error(`Installer download failed (${response.status}).`);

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
        } catch (reason) {
            setDownloadState("error");
            setDownloadError(reason instanceof Error ? reason.message : "Could not download the installer.");
        }
    };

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

                        <div className="mt-auto">
                            <button
                                type="button"
                                onClick={() => void downloadInstaller()}
                                disabled={isInstallerBusy}
                                aria-busy={isInstallerBusy}
                                className="group inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[11px] bg-[#17202e] px-4 text-[14px] font-semibold text-white shadow-[0_2px_5px_rgba(0,0,0,.14)] outline-none transition duration-200 hover:-translate-y-0.5 hover:bg-[#315deb] hover:shadow-[0_6px_14px_rgba(23,40,68,.18)] focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-2 active:translate-y-0 disabled:cursor-wait disabled:opacity-80"
                            >
                                {isInstallerBusy ? (
                                    <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                                ) : downloadState === "complete" ? (
                                    <Check aria-hidden="true" className="size-4" />
                                ) : (
                                    <ArrowDownToLine aria-hidden="true" className="size-4" />
                                )}
                                {isLoading
                                    ? "Loading activation page…"
                                    : downloadState === "loading"
                                        ? "Downloading MSI…"
                                    : downloadState === "complete"
                                        ? "Download started"
                                        : downloadState === "error"
                                            ? "Try download again"
                                            : "Download MSI installer"}
                                {downloadState === "idle" && !isLoading && (
                                    <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
                                )}
                            </button>
                            {downloadError ? (
                                <p role="alert" className="mt-2 text-[13px] leading-5 text-[#8b3030]">{downloadError}</p>
                            ) : downloadState === "complete" ? (
                                <p role="status" className="mt-2 text-[13px] leading-5 text-[#4b5a70]">Check your downloads for the MSI installer.</p>
                            ) : null}
                        </div>
                    </section>

                    <section aria-labelledby="activation-code-title" className="flex h-full flex-col rounded-[18px] border border-[#dce2ec] bg-[#f3f6fa] p-5 sm:p-6">
                        <h2 id="activation-code-title" className="text-[15px] font-semibold text-[#25334a]">
                            Activation code
                        </h2>

                        <div className="mt-5 flex min-h-[112px] flex-col justify-center">
                            {isLoading ? (
                                <div role="status" className="flex items-center justify-center gap-2 text-[14px] font-medium text-[#4b5a70]">
                                    <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                                    Checking your payment…
                                </div>
                            ) : error ? (
                                <div role="alert" className="text-center">
                                    <p className="text-[14px] leading-5 text-[#8b3030]">{error}</p>
                                    <button
                                        type="button"
                                        onClick={retryPaymentCheck}
                                        className="mt-3 inline-flex min-h-10 items-center justify-center gap-2 rounded-[10px] border border-[#cfd8e8] bg-white px-3 text-[13px] font-semibold text-[#25334a] outline-none transition-colors hover:bg-[#f8f9fc] focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-2 active:bg-[#eef2fb]"
                                    >
                                        <RefreshCw aria-hidden="true" className="size-4" />
                                        Try again
                                    </button>
                                </div>
                            ) : hasVerifiedCode ? (
                                <p className="rounded-[11px] border border-[#dce2ec] bg-white px-4 py-4 text-center font-mono text-[32px] font-semibold tabular-nums tracking-[.18em] text-[#17202e]">
                                    {verifiedCode.toUpperCase()}
                                </p>
                            ) : (
                                <div role="status" className="text-center">
                                    <p className="text-[14px] leading-5 text-[#4b5a70]">
                                        Payment is not confirmed yet. Check again after completing payment.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={retryPaymentCheck}
                                        className="mt-3 inline-flex min-h-10 items-center justify-center gap-2 rounded-[10px] border border-[#cfd8e8] bg-white px-3 text-[13px] font-semibold text-[#25334a] outline-none transition-colors hover:bg-[#f8f9fc] focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-2 active:bg-[#eef2fb]"
                                    >
                                        <RefreshCw aria-hidden="true" className="size-4" />
                                        Check again
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="mt-auto pt-5">
                            {hasVerifiedCode && !isLoading && !error && (
                                <ActivationCodeActions
                                    code={verifiedCode.toUpperCase()}
                                    codeFile={codeFile}
                                />
                            )}
                        </div>
                    </section>
                </div>
            </section>
        </main>
    );
}
