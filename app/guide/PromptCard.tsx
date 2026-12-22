import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Link2 } from '../components/Icons';
import { anchor, type Prompt } from '../../data/types';

export default function PromptCard({ item: p }: { item: Prompt }) {
  const [copied, setCopied] = useState('');
  const timeout = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timeout.current), []);
  async function copy(link = false) {
    window.clearTimeout(timeout.current);
    try {
      await navigator.clipboard.writeText(link ? p.deepLinkUrl : p.prompt);
      setCopied(link ? 'تم نسخ الرابط' : 'تم نسخ البرومبت');
    } catch {
      setCopied('تعذّر النسخ التلقائي. حدّد النص وانسخه يدويًا.');
    }
    timeout.current = window.setTimeout(() => setCopied(''), 2400);
  }
  return (
    <article id={anchor(p.component, p.fieldId)} className="prompt">
      <h3>{p.label}</h3>
      <bdi dir="ltr" className="small">
        {p.fieldId}
      </bdi>
      <div className="row specs">
        <bdi dir="ltr">{p.recommendedSize}</bdi>
        <bdi dir="ltr">{p.ratio}</bdi>
        <span>{p.background}</span>
      </div>
      <div>{p.note}</div>
      {p.exampleUrl && (
        <a className="underline small" href={p.exampleUrl} target="_blank" rel="noreferrer">
          شاهد الصورة المستخدمة في العرض ↗
        </a>
      )}
      <p>
        استبدل <bdi dir="ltr">[YOUR_PRODUCT]</bdi> بوصف القطعة أو العلامة و<bdi dir="ltr">[COLOR]</bdi>{' '}
        باللون المطلوب.
      </p>
      <div className="copyText" dir="ltr" lang="en">
        {p.prompt}
      </div>
      <div className="row copyRow">
        <button className="btn" onClick={() => copy()}>
          {copied === 'تم نسخ البرومبت' ? <Check /> : <Copy />} نسخ البرومبت
        </button>
        <button className="btn light" onClick={() => copy(true)}>
          <Link2 /> نسخ الرابط
        </button>
        <span role="status" className={copied.startsWith('تم') ? 'success' : 'error'}>
          {copied}
        </span>
      </div>
    </article>
  );
}
