'use client';

import { useDeferredValue, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowUpLeft, Search, X } from '../components/Icons';
import catalog from '../../data/catalog.json';
import links from '../../data/twilight-prompt-links.json';
import { categories } from '../../data/editorial';
import { anchor, guideUrl, type Entry } from '../../data/types';
import ComponentCard from './ComponentCard';
import ComponentSideSheet from './ComponentSideSheet';

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u064b-\u065fـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[_./-]/g, ' ');
const title = (e: Entry) =>
  [e.ar, e.en, e.path, e.intro, e.advice, ...e.flags, categories[e.category]].join(' ');
const entries = catalog.map((e) => ({ entry: e, index: normalize(title(e) + ' ' + e.search) }));
const prompts = links.map((p) => {
  const entry = catalog.find((e) => e.slug === p.component)!;
  return {
    entry,
    p,
    index: normalize(
      [title(entry), p.fieldId, p.label, p.background, p.recommendedSize, p.note].join(' '),
    ),
  };
});

export default function Guide() {
  const params = useSearchParams();
  const library = params?.get('library') === 'prompts';
  const current = catalog.find((e) => e.slug === params?.get('component'));
  const prompt = params?.get('prompt') ?? '';
  const [text, setText] = useState('');
  const [category, filter] = useState(-1);
  const words = normalize(useDeferredValue(text)).trim().split(/\s+/);
  const match = ({ entry, index }: { entry: Entry; index: string }) =>
    (category < 0 || category === entry.category) && words.every((w) => index.includes(w));
  const results = entries.filter(match);
  const shots = prompts.filter(match);
  const count = library ? shots.length : results.length;
  const base = library ? '/guide?library=prompts' : '/guide';
  const open = (slug: string, id?: string) => {
    const url = guideUrl(slug, id) + (library ? '&library=prompts' : '');
    if (current) window.history.replaceState({ peek: window.history.state?.peek }, '', url);
    else window.history.pushState({ peek: true }, '', url);
  };
  const close = () => {
    if (window.history.state?.peek) window.history.back();
    else window.history.replaceState(null, '', base);
  };
  useEffect(() => {
    function followHash() {
      const found = links.find((p) => '#' + anchor(p.component, p.fieldId) === window.location.hash);
      if (found) window.history.replaceState(null, '', guideUrl(found.component, found.fieldId));
    }
    followHash();
    window.addEventListener('hashchange', followHash);
    return () => window.removeEventListener('hashchange', followHash);
  }, []);
  const sequence =
    !library && results.some((r) => r.entry === current) ? results.map((r) => r.entry) : catalog;
  const step = (delta: number) => {
    const i = sequence.findIndex((e) => e === current);
    open(sequence[(i + delta + sequence.length) % sequence.length].slug);
  };
  return (
    <main className="wrap library">
      <div className="directory">
        <div>
          <div className="eyebrow" dir="ltr">
            CHIC / {library ? 'AI PROMPTS' : 'MERCHANT GUIDE'}
          </div>
          <h1>{library ? 'برومبتات الصور' : 'دليل التجار'}</h1>
          <p>
            {library
              ? 'اختر موضع الصورة، وانسخ البرومبت بالمقاس والخلفية المناسبين.'
              : 'من لوحة سلة، افتح تصميم المتجر ثم تخصيص الثيم. اختر القسم الذي تعمل عليه.'}
          </p>
        </div>
        <div className="finder row">
          <Search />
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="البحث في الدليل"
            placeholder={library ? 'ابحث بالحقل أو المقاس أو المكوّن' : 'ابحث عن مكوّن أو وظيفة أو حقل'}
          />
          {text && (
            <button onClick={() => setText('')} aria-label="مسح البحث">
              <X />
            </button>
          )}
        </div>
      </div>
      <div className="filters row" aria-label="التصنيفات">
        {['الكل', ...categories].map((name, i) => (
          <button aria-pressed={category === i - 1} onClick={() => filter(i - 1)} key={name}>
            {name}
          </button>
        ))}
      </div>
      <div className="found small" role="status">
        {count} {library ? 'برومبت' : 'نتيجة'}
      </div>
      {library ? (
        <div className="shotList">
          {shots.map(({ p, entry }) => (
            <button key={p.deepLinkUrl} className="row" onClick={() => open(p.component, p.fieldId)}>
              <span>
                <span className="small">{entry.ar}</span>
                <strong>{p.label}</strong>
                <bdi dir="ltr" className="small">
                  {p.fieldId}
                </bdi>
              </span>
              <span>
                <bdi dir="ltr">{p.recommendedSize}</bdi>
                <span className="small">{p.background}</span>
              </span>
              <ArrowUpLeft />
            </button>
          ))}
        </div>
      ) : (
        <div className="cardGrid">
          {results.map(({ entry }) => (
            <ComponentCard key={entry.slug} entry={entry} open={() => open(entry.slug)} />
          ))}
        </div>
      )}
      {!count && (
        <div className="blank">
          <p>ما لقينا نتيجة مطابقة. جرّب اسمًا أقصر أو غيّر التصنيف.</p>
          <button
            className="btn"
            onClick={() => {
              filter(-1);
              setText('');
            }}
          >
            عرض الكل
          </button>
        </div>
      )}
      {current && (
        <ComponentSideSheet
          key={current.slug}
          entry={current}
          prompt={prompt}
          close={close}
          open={open}
          step={step}
          canStep={sequence.length > 1}
        />
      )}
    </main>
  );
}
