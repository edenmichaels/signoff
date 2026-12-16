import type { Metadata, Viewport } from "next";
import { Archivo, Inter } from "next/font/google";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
// Archivo's width axis gives the slightly wide, heavy sign-lettering look for headings and totals.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: { default: "SignOff", template: "%s · SignOff" },
  description: "Proofing, approval and ordering for sign shops.",
  // Opened from the iPhone home screen: full screen, named SignOff.
  appleWebApp: { capable: true, title: "SignOff", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#1C1917", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${archivo.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Applies Light / Dark / Match my device before first paint, so there is no flash. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
