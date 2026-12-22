'use client';

import { useScene } from './useScene';
import Link from 'next/link';

import { ArrowLeft, ArrowDown, ArrowUpLeft } from './Icons';
import { site } from '../../data/site';

const slides = [
  [
    'ثيم شيك لمتاجر سلة',
    'امنح كل قطعة مساحتها. صمّم واجهة بهوية أزياء الشارع، من أول صورة للحملة إلى اختيار المقاس على الجوال.',
  ],
  [
    'مجموعة تتحرّك بالسحب',
    'علّق القطع على الستاند، ودع عملاءك يقلّبون كل قطعة ويشاهدون تفاصيلها من أكثر من زاوية.',
  ],
  [
    'من الصورة إلى السلة',
    'اربط كل قطعة في الإطلالة بمنتجها. يكتشف العميل تفاصيل القطعة ويختارها من داخل المشهد.',
  ],
];
export default function Hero() {
  const { ref, index: slide } = useScene(slides.length);
  return (
    <section ref={ref} data-dock className="heroScroll" aria-label="تعرف على شيك">
      <div className="hero">
        {slides.map(([title], i) => (
          <img
            key={title}
            className="look"
            data-visible={slide === i}
            src={'/chic/look-' + (i + 1) + '.webp'}
            alt=""
            fetchPriority={i === 0 ? 'high' : 'low'}
            loading={i === 0 ? 'eager' : 'lazy'}
          />
        ))}
        <div className="wrap">
          <div className="heroBody">
            <div className="eyebrow" dir="ltr">
              CHIC <i /> SALLA THEME
            </div>
            <div key={slide} aria-live="polite">
              <h1>{slides[slide][0]}</h1>
              <p>{slides[slide][1]}</p>
            </div>
            <div className="row actions">
              <a className="btn light" href={site.store}>
                استكشف الثيم <ArrowUpLeft />
              </a>
              <Link
                className="btn ghost"
                href={
                  ['/guide', '/guide?component=chic-metal-rack', '/guide?component=chic-shop-the-look'][
                    slide
                  ]
                }
              >
                {['دليل التجار', 'اكتشف الستاند', 'تسوّق الإطلالة'][slide]} <ArrowLeft />
              </Link>
            </div>
          </div>
          <div className="row slider" dir="ltr">
            <ArrowDown />
            <span>0{slide + 1}</span>
            <div className="rail">
              <i style={{ width: ((slide + 1) * 100) / 3 + '%' }} />
            </div>
            03
          </div>
        </div>
      </div>
    </section>
  );
}
