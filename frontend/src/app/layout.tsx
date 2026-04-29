import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "NextFlow — The Creative AI Workflow Engine",
  description: "Generate, automate, and orchestrate complex AI workflows in real-time. Built for the next generation of creative builders.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="bg-black">
      <body className="antialiased selection:bg-white selection:text-black" suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
