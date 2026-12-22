import type { Metadata } from "next";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/700.css";
import "@fontsource/archivo-black/400.css";
import "./globals.css";

// The root layout wraps every page in the app.
export const metadata: Metadata = {
  title: "RestaurantOS",
  description: "QR ordering and kitchen display for restaurants",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
