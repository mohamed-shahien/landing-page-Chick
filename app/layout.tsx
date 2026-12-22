import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Instagram, Tiktok, Mail, Whatsapp, Call } from "./components/Icons";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "lenis/dist/lenis.css";
import "./globals.css";
import SmoothScroll from "./components/SmoothScroll";
import Navbar from "./components/Navbar";
import { site } from "../data/site";
import { socials } from "./constants";

const channels = {
  Instagram: [Instagram, "إنستغرام"],
  TikTok: [Tiktok, "تيك توك"],
  Email: [Mail, "البريد الإلكتروني"],
  WhatsApp: [Whatsapp, "واتساب"],
  Call: [Call, "اتصال هاتفي"],
} as const;

export const metadata: Metadata = {
  metadataBase: new URL(site.base),
  title: "ثيم شيك لمتاجر سلة | CHIC",
  description:
    "اكتشف ثيم شيك لمتجرك على سلة. تصفّح مكونات الصفحة الرئيسية ودليل التخصيص ومقاسات الصور.",
  icons: { icon: "/CHIC.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      {/* Extensions can inject attributes such as cz-shortcut-listen on body. */}
      <body suppressHydrationWarning>
        <SmoothScroll />
        <Navbar />
        {children}
        <footer className="foot" aria-label="التواصل وحساباتنا">
          <div dir="ltr">
            {socials.map(({ name, link }) => {
              const [Icon, label] = channels[name];
              return (
                <a key={name} href={link} aria-label={label} title={label}>
                  <Icon />
                </a>
              );
            })}
          </div>
        </footer>
      </body>
    </html>
  );
}
