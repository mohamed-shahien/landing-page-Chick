'use client';

import { useState, type FormEvent } from 'react';
import { ArrowUpLeft, Check, LoaderCircle } from 'lucide-react';

export default function ContactForm() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [length, setLength] = useState(0);
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === 'sending') return;
    const form = e.currentTarget;
    const values = new FormData(form);
    const formURL =
      'https://docs.google.com/forms/u/0/d/e/1FAIpQLSe2Y40a_hx36UM0WmvXmcZkT19Y58j_A6hejWkM0uyt4ci2nw/formResponse';
    const formBody = new URLSearchParams();
    formBody.append('entry.25397604', String(values.get('name')).trim());
    formBody.append('entry.838003227', String(values.get('email')).trim());
    formBody.append('entry.1467162486', String(values.get('store')).trim());
    formBody.append('entry.2108675564', String(values.get('message')).trim());

    setStatus('sending');
    try {
      await fetch(formURL, {
        method: 'POST',
        mode: 'no-cors',
        body: formBody,
        signal: AbortSignal.timeout(20000),
      });
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  }
  if (status === 'sent')
    return (
      <div className="receipt" role="status">
        <Check />
        <h3>شكرًا لتواصلك</h3>
        <p>أرسلنا طلبك إلى نموذج الدعم. إذا احتجت متابعة سريعة، تواصل معنا عبر واتساب.</p>
        <button
          className="btn"
          onClick={() => {
            setLength(0);
            setStatus('idle');
          }}
        >
          رسالة جديدة
        </button>
      </div>
    );
  return (
    <form onSubmit={handleSubmit}>
      <label>
        الاسم الكامل
        <input name="name" autoComplete="name" placeholder="اسمك الكامل" pattern=".*\S.*" required />
      </label>
      <label>
        البريد الإلكتروني
        <input
          name="email"
          type="email"
          dir="ltr"
          autoComplete="email"
          placeholder="name@example.com"
          required
        />
      </label>
      <label className="wide">
        اسم المتجر أو رابطه
        <input name="store" dir="auto" placeholder="متجرك على سلة" pattern=".*\S.*" required />
      </label>
      <label className="wide">
        <span className="row">
          رسالتك <small dir="ltr">{length} / 1500</small>
        </span>
        <textarea
          name="message"
          rows={5}
          placeholder="اذكر اسم القسم وما الذي ترغب في تعديله…"
          maxLength={1500}
          onChange={(e) => {
            setLength(e.target.value.length);
            e.target.setCustomValidity(e.target.value.trim() ? '' : 'اكتب رسالتك أولًا');
          }}
          required
        />
      </label>
      {status === 'error' && (
        <p className="error wide" role="alert">
          تعذّر تأكيد الإرسال. تحقّق من اتصالك أو تواصل عبر واتساب.
        </p>
      )}
      <button className="btn wide" disabled={status === 'sending'}>
        {status === 'sending' ? (
          <>
            جارٍ الإرسال <LoaderCircle />
          </>
        ) : (
          <>
            إرسال الرسالة <ArrowUpLeft />
          </>
        )}
      </button>
    </form>
  );
}
