import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from 'react-hot-toast';
import { Navigation } from "@/components/layout/Navigation";
import { AICopilot } from "@/components/chat/AICopilot";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SwipeHire",
  description: "Discover your next career move",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-[#0c0e14] text-white antialiased min-h-screen overflow-x-hidden`}>
        <Toaster position="top-center" />
        
        {/* The Navigation component handles its own visibility on Auth screens */}
        <Navigation />

        <AICopilot />

        {/* 
          Main Content Wrapper: 
          - pb-20: Adds bottom padding for mobile so content isn't hidden by the bottom bar.
          - md:pb-0: Removes bottom padding on desktop.
          - md:pl-64: Adds left padding on desktop to make room for the 64px wide sidebar.
        */}
        <main className="pb-20 md:pb-0 min-h-screen">
          {children}
        </main>
      </body>
    </html>
  );
}