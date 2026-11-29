import type { Metadata } from "next";
import HomePage from "./home-page";

export const metadata: Metadata = {
  title: "Fudge — your desktop, in better flow",
  description: "A thoughtful Windows companion for focus, time, money, tasks, and media controls, right in your Dynamic Island.",
};

export default function Page() {
  return <HomePage />;
}
