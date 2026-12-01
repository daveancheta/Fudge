import type { Metadata } from "next";
import "./globals.css";
import { IslandThemeProvider } from "@/components/island-theme-provider";

export const metadata: Metadata = {
  title: "Fudge — Find your flow",
  description: "Your music, favorite apps, and everyday tasks in one delightful spot.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col"><IslandThemeProvider>{children}</IslandThemeProvider></body>
    </html>
  );
}
