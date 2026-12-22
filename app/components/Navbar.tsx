'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { ArrowUpLeft, Menu, X } from './Icons';
import { site } from '../../data/site';
import { HeaderLogo } from './BrandMotion';

const routes = [
  ['/', 'الرئيسية'],
  ['/guide', 'دليل التجار'],
  ['/guide?library=prompts', 'برومبتات الصور'],
  ['/upload', 'رفع الملفات'],
  ['/#contact', 'تواصل معنا'],
];

function Routes({ close, current }: { close: () => void; current?: string }) {
  return routes.map(([href, title]) => (
    <Link onClick={close} aria-current={current === href ? 'page' : undefined} key={href} href={href}>
      {title}
    </Link>
  ));
}
function CurrentRoutes({ close }: { close: () => void }) {
  const path = usePathname() ?? '/';
  const library = useSearchParams()?.get('library');
  return (
    <Routes close={close} current={path === '/guide' && library === 'prompts' ? routes[2][0] : path} />
  );
}
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header
      className="mast"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
      }}
    >
      <div className="wrap row">
        <button
          type="button"
          className="menu"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="nav"
          aria-label="القائمة"
        >
          {open ? <X /> : <Menu />}
        </button>
        <Link href="/" onClick={close} className="logo" aria-label="شيك الرئيسية">
          <HeaderLogo />
        </Link>
        {open && <button className="shade" onClick={close} aria-label="إغلاق القائمة" />}
        <nav id="nav" data-open={open} aria-label="التنقل الرئيسي">
          <Suspense fallback={<Routes close={close} />}>
            <CurrentRoutes close={close} />
          </Suspense>
        </nav>
        <a href={site.store} className="btn">
          الثيم على سلة <ArrowUpLeft />
        </a>
      </div>
    </header>
  );
}
