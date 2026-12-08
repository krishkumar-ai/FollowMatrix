import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FOLLOWMATRIX",
  description: "See who doesn't follow you back on Instagram — in 3D.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-black text-white min-h-screen">{children}</body>
    </html>
  );
}
