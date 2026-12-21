import { Suspense } from 'react';
import Guide from './Guide';
import './guide.css';

export const metadata = {
  title: 'دليل التجار وبرومبتات الصور | شيك',
  description: 'شرح مكونات شيك وإعدادات تخصيص الثيم في سلة، مع المقاسات وبرومبتات توليد الصور لكل حقل.',
  alternates: { canonical: '/guide' },
};

export default function GuidePage() {
  return (
    <Suspense
      fallback={
        <main className="wrap block">
          <h1>دليل التجار</h1>
        </main>
      }
    >
      <Guide />
    </Suspense>
  );
}
