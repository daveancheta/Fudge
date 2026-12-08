import type { Metadata } from "next";
import { ActivationRoute } from "./activation-route";

export const metadata: Metadata = {
  title: "Activation — Fudge",
  description: "Install Fudge for Windows and save your activation code.",
};

export default function ActivationPage() {
  return <ActivationRoute />;
}
