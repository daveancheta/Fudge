"use client";

import { useEffect, useState } from "react";
import ActivationPageView from "./[id]/activation-view";

export function ActivationRoute() {
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    setOrderId(new URLSearchParams(window.location.search).get("orderId")?.trim() || "");
  }, []);

  if (orderId === null) return <main className="min-h-screen bg-[#090b10]" aria-busy="true" />;
  if (!orderId) return <main className="grid min-h-screen place-items-center bg-[#090b10] px-6 text-center text-sm text-white/70">This activation link is missing its order ID.</main>;
  return <ActivationPageView id={orderId} />;
}
