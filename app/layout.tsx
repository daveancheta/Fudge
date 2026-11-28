import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fudge — Find your flow",
  description: "Your music, favorite apps, and everyday tasks in one delightful spot.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
