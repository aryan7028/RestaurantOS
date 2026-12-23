import type { Metadata } from "next";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/700.css";
import "@fontsource/archivo-black/400.css";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/instrument-sans/400.css";
import "@fontsource/instrument-sans/500.css";
import "@fontsource/instrument-sans/600.css";
import { themeScript } from "@/features/theme/theme-script";
import "./globals.css";

// The root layout wraps every page in the app.
export const metadata: Metadata = {
  title: "RestaurantOS",
  description: "QR ordering and kitchen display for restaurants",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script may add data-theme before React starts, hence suppressHydrationWarning.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
