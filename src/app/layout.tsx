import type { Metadata } from "next";
import { Inter, Fraunces } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

// A high-contrast, optical serif for the MoveExec mark and the few large words —
// deliberately characterful, to read as crafted rather than templated.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "MoveExec — Private Travel",
  description: "Private travel for people who move often.",
};

// Dark is the default world. Apply the light mood before paint when chosen, so
// there's no flash — and the whole site switches together.
const themeScript = `(function(){try{if(localStorage.getItem('theme')==='light')document.documentElement.classList.add('light');}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full antialiased">
        <div className="ambient-bg" aria-hidden />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
