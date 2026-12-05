import { redirect } from "next/navigation"
import { create } from "zustand";

interface DownloadState {
    activation: ConfirmResponse | null;
    checkout: () => Promise<void>;
    confirmPayment: (orderId: string) => Promise<void>;
}

interface ConfirmResponse {
    checkout: {
        status: string
        activationCode?: string
    },
    updatedActivation: {
        activationCode: string
        status: string
    }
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
        try {
            const res = await fetch(`/api/payments/confirm/${orderId}`)

            const result = await res.json()

            set({ activation: result })
        } catch (error) {
            console.log(error)
        }
    }
}))