import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Sweety", template: "%s | Sweety" },
  description: "Track and manage your blood glucose, daily.",
};

// Runs before the page is drawn, so night mode never flashes white. The key is
// THEME_STORAGE_KEY in theme-toggle.tsx, which only the browser can import.
const NIGHT_MODE_SCRIPT = `try{if(localStorage.getItem("boardui:theme")==="dark")document.documentElement.classList.add("dark")}catch{}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below may add a class before React starts.
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: NIGHT_MODE_SCRIPT }} />
      </head>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
