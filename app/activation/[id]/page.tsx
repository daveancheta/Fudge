import type { Metadata } from "next";
import ActivationPage from "./activation-view";

export const metadata: Metadata = {
  title: "Activation — Fudge",
  description: "Install Fudge for Windows and save your activation code.",
};

export default async function page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return (
    <ActivationPage id={id} />
  );
}
