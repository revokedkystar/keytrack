import type { Metadata, Viewport } from "next";
import { BRAND_COLORS } from "@/lib/brand";
import { inter } from "@/lib/fonts";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: { default: "keytrack", template: "%s · keytrack" },
  description: "Apprentice work log, college, photos, diary and projects.",
  applicationName: "keytrack",
  appleWebApp: { capable: true, title: "keytrack", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: BRAND_COLORS.black },
    { media: "(prefers-color-scheme: light)", color: BRAND_COLORS.white },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The inline script sets data-theme before hydration, so React must not flag the mismatch.
    <html lang="en" className={`${inter.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-canvas text-label">{children}</body>
    </html>
  );
}
