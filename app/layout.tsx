import type { Metadata, Viewport } from "next";
import { Lalezar, Tajawal } from "next/font/google";
import "./globals.css";
const tajawal = Tajawal({ subsets: ["arabic","latin"], weight: ["400","700"], variable: "--font-tajawal", display: "swap" });
const lalezar = Lalezar({ subsets: ["arabic","latin"], weight: "400", variable: "--font-display", display: "swap" });
export const viewport: Viewport = { themeColor: "#ebebeb" };
export const metadata: Metadata = {
  title: "لقطة | كاميرا بتتفكك قدامك",
  description: "كاميرا لقطة: عدسة وحساس وجسم، كل قطعة إلها قصة. اطلب واتساب.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl" className={`${tajawal.variable} ${lalezar.variable}`}><body>{children}</body></html>;
}
