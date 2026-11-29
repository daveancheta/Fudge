"use client";

import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

export function useBatteryPercentage() {
  const [percentage, setPercentage] = useState<number | null>(null);

  useEffect(() => {
    let disposed = false;
    const refresh = () => {
      invoke<number | null>("get_battery_percentage")
        .then((value) => { if (!disposed) setPercentage(value); })
        .catch(() => { if (!disposed) setPercentage(null); });
    };
    refresh();
    const interval = setInterval(refresh, 30_000);
    return () => { disposed = true; clearInterval(interval); };
  }, []);

  return percentage;
}
