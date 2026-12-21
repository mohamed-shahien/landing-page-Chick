import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpLeft } from 'lucide-react';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import './globals.css';
import Navbar from './components/Navbar';
import { site } from '../data/site';
import { socials } from './constants';

export const metadata: Metadata = {
  metadataBase: new URL(site.base),
  title: 'ثيم شيك لمتاجر سلة | CHIC',
  description: 'اكتشف ثيم شيك لمتجرك على سلة. تصفّح مكونات الصفحة الرئيسية ودليل التخصيص ومقاسات الصور.',
  icons: { icon: '/CHIC.svg' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <Navbar />
        {children}
        <footer className="foot">
          <div className="wrap row">
            <Link href="/">
              <img src="/CHIC.svg" width="94" alt="شيك" />
            </Link>
            <Link href="/guide">دليل التجار</Link>
            <a className="row" href={site.support}>
              تواصل مع الدعم <ArrowUpLeft />
            </a>
          </div>
          <div className="wrap row social" dir="ltr">
            {socials.map((s) => (
              <a key={s.name} href={s.link}>
                {s.name}
              </a>
            ))}
          </div>
        </footer>
      </body>
    </html>
  );
}
