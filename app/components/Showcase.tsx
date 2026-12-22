'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowUpLeft } from './Icons';
import { guideUrl } from '../../data/types';
import { useScene } from './useScene';
import styles from './Showcase.module.css';

const scenes = [
  [
    'studio',
    'المتجر',
    'من الكمبيوتر إلى الجوال',
    'شاهد كيف تتغيّر مساحة عرض القطع مع حجم الشاشة.',
    'global-settings',
  ],
  [
    'sections',
    'الأقسام',
    'رتّب واجهتك حسب الحملة',
    'ابدأ بإطلالة الموسم، ثم انتقل إلى القطع المتاحة للشراء.',
    'chic-product-cards',
  ],
  [
    'devices',
    'المكوّنات',
    'طرق مختلفة لعرض المجموعة',
    'جرّب عجلة الأقسام لتسهيل التنقل بين مجموعاتك.',
    'chic-category-wheel',
  ],
  [
    'catalog',
    'التصنيفات',
    'سهّل الوصول للقطعة',
    'قسّم المنتجات حسب النوع واضبط عدد الأعمدة والفلاتر.',
    'product-index',
  ],
  [
    'product',
    'المنتج',
    'من الخامة إلى المقاس',
    'اعرض تفاصيل القطعة وخياراتها بجوار صور المنتج.',
    'product-single',
  ],
  [
    'mobile',
    'الجوال',
    'إطلالة في كل سحبة',
    'قدّم القطع واحدة تلو الأخرى ببطاقات اللوك بوك.',
    'chic-lookbook-stack',
  ],
];

export function Showcase() {
  const { ref, index } = useScene(scenes.length);
  const [, label, title, text, guide] = scenes[index];
  return (
    <section data-dock ref={ref} className={styles.gallery} aria-label="معاينات المتجر">
      <div className={styles.pin}>
        <div className={'wrap ' + styles.layout}>
          <div className={styles.picture}>
            {scenes.map(([key, , alt], i) => (
              <img
                key={key}
                data-active={i === index}
                aria-hidden={i !== index}
                alt={alt}
                loading="lazy"
                decoding="async"
                src={'/showcase/' + key + '-720.webp'}
                srcSet={'/showcase/' + key + '-720.webp 720w, /showcase/' + key + '-1440.webp 1440w'}
                sizes="(max-width: 810px) 100vw, 60vw"
              />
            ))}
          </div>
          <div className={styles.copy}>
            <div className="eyebrow" dir="ltr">
              CHIC / SHOWCASE
            </div>
            <div className={styles.track} />
            <div className="row">
              <bdi dir="ltr">0{index + 1} / 06</bdi> — {label}
            </div>
            <div className={styles.intro} key={guide}>
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
            <Link className="row underline" href={guideUrl(guide)}>
              دليل التخصيص <ArrowUpLeft />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const views = ['الأمام', 'الجانب', 'الخلف'];
const items = ['هودي جرافيك', 'هودي كريمي', 'جاكيت بومبر'];
export function Rack() {
  const { ref, index } = useScene(9);
  const item = Math.floor(index / 3),
    view = index % 3;
  return (
    <section ref={ref} data-dock className={styles.rack}>
      <div className={styles.pin}>
        <div className={'wrap ' + styles.layout}>
          <div className={styles.garment}>
            {items.flatMap((name, i) =>
              views.map((angle, j) => (
                <img
                  key={name + j}
                  loading="lazy"
                  data-active={i === item && j === view}
                  aria-hidden={i !== item || j !== view}
                  alt={name + ' من ' + angle}
                  src={'/showcase/rack-' + (i * 3 + [0, 2, 1][j]) + '.webp'}
                />
              )),
            )}
          </div>
          <div className={styles.copy}>
            <div className="eyebrow" dir="ltr">
              CHIC / METAL RACK
            </div>
            <div className={styles.track} />
            <div className="row">
              <bdi dir="ltr">0{index + 1} / 09</bdi> — {views[view]}
            </div>
            <div key={item} className={styles.intro}>
              <h2>{items[item]}</h2>
              <p>مرّر لتدور القطعة على الستاند وتكتشف الموديل التالي.</p>
            </div>
            <Link href={guideUrl('chic-metal-rack')} className="btn">
              خصّص الستاند <ArrowLeft />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
