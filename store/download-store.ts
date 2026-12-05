import { create } from "zustand";

interface DownloadState {
    activation: ConfirmResponse | null;
    checkout: () => Promise<void>;
    confirmPayment: (orderId: string) => Promise<void>;
}

interface ConfirmResponse {
    checkout: {
        status: string
        amount: number
    },
    updatedActivation: {
        activationCode: string | null
        status: string | null
    }
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isConfirmResponse(value: unknown): value is ConfirmResponse {
    if (!isRecord(value) || !isRecord(value.checkout) || !isRecord(value.updatedActivation)) return false;
    return typeof value.checkout.status === "string"
        && typeof value.checkout.amount === "number"
        && (typeof value.updatedActivation.activationCode === "string" || value.updatedActivation.activationCode === null)
        && (typeof value.updatedActivation.status === "string" || value.updatedActivation.status === null);
}


export const DownloadStore = create<DownloadState>((set) => ({
    activation: null,

    checkout: async () => {
        const paymentTab = window.open("about:blank", "_blank");
        if (!paymentTab) throw new Error("Allow pop-ups to open checkout.");

        paymentTab.opener = null;
        try {
            const res = await fetch("/api/payments/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" }
            })

            const checkout = await res.json()

            paymentTab.location.replace(checkout.checkout.url);
        } catch (error) {
            console.log(error)
        }
    },

    confirmPayment: async (orderId) => {
        set({ activation: null });
        const res = await fetch(`/api/payments/confirm/${encodeURIComponent(orderId)}`, { cache: "no-store" });
        const result: unknown = await res.json().catch(() => null);

        if (!res.ok) {
            const message = isRecord(result) && typeof result.error === "string"
                ? result.error
                : `Payment verification failed (${res.status}).`;
            throw new Error(message);
        }

        if (!isConfirmResponse(result)) throw new Error("The payment service returned an invalid verification response.");
        set({ activation: result });
    }
}))