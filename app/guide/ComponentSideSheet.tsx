import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpLeft, X } from '../components/Icons';
import links from '../../data/twilight-prompt-links.json';
import { anchor, type Detail, type Entry } from '../../data/types';
import { sectors, exampleFor, type Sector } from '../../data/guidance';
import { Preview } from './ComponentCard';
import SettingsExplorer from './SettingsExplorer';
import PromptCard from './PromptCard';

type Props = {
  entry: Entry;
  prompt: string;
  close: () => void;
  open: (slug: string, id?: string) => void;
  step: (delta: number) => void;
  canStep: boolean;
};

function useDetails(slug: string) {
  const [data, setData] = useState<Detail>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/guide-data/' + slug + '.json', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [slug]);
  return { data, failed };
}

function StoreTip({ category }: { category: number }) {
  const [sector, select] = useState<Sector>('أزياء');
  return (
    <div className="storeTip">
      <h3>نصيحة حسب نشاطك</h3>
      <div className="row filters">
        {(Object.keys(sectors) as (keyof typeof sectors)[]).map((s) => (
          <button key={s} aria-pressed={s === sector} onClick={() => select(s)}>
            {s}
          </button>
        ))}
      </div>
      <p>{exampleFor(sector, category)}</p>
    </div>
  );
}

export default function ComponentSideSheet({ entry, prompt, close, open, step, canStep }: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const { data, failed } = useDetails(entry.slug);
  const group = entry.category === 6;
  const shots = links.filter(
    (p) => p.component === (group ? 'global-settings' : entry.slug) && entry.prompts.includes(p.fieldId),
  );
  const target = shots.find((p) => p.fieldId === prompt);
  const [active, setTab] = useState(0);
  const tab = target ? 2 : active;
  useEffect(() => {
    const dialog = modal.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    const panel = body.current!;
    if (tab !== 2 || !target) {
      panel.scrollTop = 0;
      return;
    }
    const el = document.getElementById(anchor(target.component, target.fieldId));
    if (!el) return;
    const frame = requestAnimationFrame(() => {
      panel.scrollTo({
        top: el.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop - 22,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    });
    const start = setTimeout(() => el.classList.add('spotlight'), 350);
    const end = setTimeout(() => el.classList.remove('spotlight'), 2350);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(start);
      clearTimeout(end);
      el.classList.remove('spotlight');
    };
  }, [tab, target]);

  function changeTab(i: number) {
    if (target && i !== 2) open(entry.slug);
    setTab(i);
  }
  function dismiss() {
    if (closing.current) return;
    const dialog = modal.current;
    if (!dialog || matchMedia('(prefers-reduced-motion: reduce)').matches) return close();
    closing.current = true;
    const motion = dialog.animate(
      [{ transform: getComputedStyle(dialog).transform }, { transform: 'translateX(-100%)' }],
      { duration: 340, easing: getComputedStyle(dialog).getPropertyValue('--ease').trim(), fill: 'forwards' },
    );
    motion.onfinish = () => {
      if (dialog.isConnected) close();
    };
  }
  return (
    <dialog
      ref={modal}
      className="peek"
      aria-labelledby="peek-title"
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <div className="peekInner">
        <div className="peekBar row">
          <button aria-label="إغلاق الدليل" onClick={dismiss}>
            <X />
          </button>
          <div className="row">
            <button className="row" disabled={!canStep} onClick={() => step(-1)}>
              <ArrowRight />
              السابق
            </button>
            <button className="row" disabled={!canStep} onClick={() => step(1)}>
              التالي
              <ArrowLeft />
            </button>
          </div>
        </div>
        <div className="peekHead">
          <bdi dir="ltr" className="small">
            {entry.path}
          </bdi>
          <h2 id="peek-title">{entry.ar}</h2>
          <div className="row tabs">
            {['نظرة عامة', 'الحقول (' + entry.count + ')', 'البرومبتات (' + shots.length + ')'].map(
              (name, i) => (
                <button key={name} aria-pressed={tab === i} onClick={() => changeTab(i)}>
                  {name}
                </button>
              ),
            )}
          </div>
        </div>
        <div className="peekBody" ref={body} tabIndex={0}>
          {tab === 0 && (
            <>
              <div className="overview">
                <Preview entry={entry} />
                <div>
                  <div className="small">
                    تصميم المتجر › تخصيص الثيم › {group ? 'إعدادات الثيم' : 'عناصر الصفحة الرئيسية'}
                  </div>
                  <h3>{entry.en}</h3>
                  <p>{entry.intro}</p>
                  <h3>متى تستخدمه؟</h3>
                  <p>{entry.advice}</p>
                </div>
              </div>
              <StoreTip category={entry.category} />
              {entry.flags.some((f) => f === 'فيديو' || f === '3D') && (
                <div className="assetTip">
                  لملفات الفيديو ومجسّمات GLB استخدم رابط الملف المباشر في الحقول المخصّصة لذلك.{' '}
                  <a className="underline" href="/upload" target="_blank" rel="noreferrer">
                    ارفع ملفك واحصل على الرابط ↗
                  </a>
                </div>
              )}
            </>
          )}
          {tab === 1 && data && <SettingsExplorer fields={data.fields} prompts={shots} open={open} />}
          {tab === 2 && (
            <>
              {shots.length === 0 && (
                <p>
                  لا يحتوي هذا القسم على حقل صورة مستقل. راجع خيارات المحتوى والمصادر في تبويب الحقول.
                </p>
              )}
              {shots.map((p) => (
                <PromptCard item={p} key={p.fieldId} />
              ))}
            </>
          )}
          {!data && (
            <p role="status">
              {failed
                ? 'تعذّر تحميل الحقول والمعاينات. أعد فتح القسم للمحاولة مرة أخرى.'
                : 'جارٍ تحميل تفاصيل القسم…'}
            </p>
          )}
          {data && data.media.length > 0 && (
            <details className="mediaList">
              <summary>ملفات العرض التجريبي ({data.media.length})</summary>
              {data.media.map((m, i) => (
                <a key={i} href={m.url} className="row" target="_blank" rel="noreferrer">
                  <bdi dir="ltr">{m.key}</bdi>
                  <ArrowUpLeft />
                </a>
              ))}
            </details>
          )}
        </div>
      </div>
    </dialog>
  );
}
