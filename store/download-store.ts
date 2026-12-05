import { redirect } from "next/navigation"
import { create } from "zustand";

interface DownloadState {
    checkout: () => Promise<void>;
}

export const DownloadStore = create<DownloadState>(() => ({
    checkout: async () => {
        const paymentTab = window.open("about:blank", "_blank");
        if (!paymentTab) throw new Error("Allow pop-ups to open checkout.");

        paymentTab.opener = null;
        try {
            const res = await fetch("api/payments/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" }
            })

            const checkout = await res.json()

            paymentTab.location.replace(checkout.checkout.url);
        } catch (error) {
            console.log(error)
        }
    }
}))