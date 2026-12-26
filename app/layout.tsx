import type { Metadata, Viewport } from "next";
import { Lalezar, Tajawal, Unbounded } from "next/font/google";
import "./globals.css";

const tajawal = Tajawal({ subsets: ["arabic", "latin"], weight: ["400", "500", "700"], variable: "--font-body", display: "swap" });
const lalezar = Lalezar({ subsets: ["arabic", "latin"], weight: "400", variable: "--font-display", display: "swap" });
const unbounded = Unbounded({ subsets: ["latin"], weight: ["400", "800"], variable: "--font-latin", display: "swap" });

export const viewport: Viewport = { themeColor: "#eaeaea", width: "device-width", initialScale: 1 };
export const metadata: Metadata = {
  title: "لقطة X1 | كاميرا بتتفكك قدامك",
  description: "كاميرا لقطة X1 ثلاثية الأبعاد: انزل وشوفها بتتفكك قطعة قطعة وبترجع تتركب. اطلب واتساب.",
  openGraph: { title: "لقطة X1", description: "كاميرا وحدة، قطعة قطعة. انزل وشوفها من جوّا.", locale: "ar", type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" className={`${tajawal.variable} ${lalezar.variable} ${unbounded.variable}`}>
      <body>{children}</body>
    </html>
  );
}
