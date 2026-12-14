import type { Metadata, Viewport } from "next";

import "@/app/globals.css";

import { ThemeProvider } from "@/components/atomic/provider/ThemeProvider";
import { Ambient } from "@/components/atomic/effects/Ambient";
import { CursorGlow } from "@/components/atomic/effects/CursorGlow";
import { ToastProvider } from "@/components/admin/toast";
import { inter, jetbrainsMono, spaceGrotesk } from "@/lib/fonts";
import { THEME_SCRIPT } from "@/lib/theme-script";

export const metadata: Metadata = {
  title: { default: "Console", template: "%s · Console" },
  description: "Private admin console",
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = { themeColor: "#05060f" };

export default function AdminRootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} antialiased`}
      >
        <ThemeProvider>
          <ToastProvider>
            <Ambient />
            <CursorGlow />
            <div className="relative z-1 min-h-screen">{children}</div>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
