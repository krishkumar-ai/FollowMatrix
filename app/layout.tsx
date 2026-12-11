import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FOLLOWMATRIX — Next-Gen 3D Instagram Analytics",
  description:
    "Discover who doesn't follow you back, mutuals, and follow trends in a luxury 3D Cosmic Dashboard — 100% browser-local.",
  icons: {
    icon: "/extension-icon.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="bg-[#03040c] text-white min-h-screen antialiased selection:bg-purple-500/40 selection:text-white">
        {children}
      </body>
    </html>
  );
}
