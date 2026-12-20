'use client';

import { useRef, useState, type FormEvent } from 'react';
import { ArrowUpLeft, Check, CloudUpload, Copy, FileCheck2, Globe2, KeyRound, Link2, X } from 'lucide-react';
import { formatOf, formats, maxBytes } from './formats';
import styles from './upload.module.css';

type Links = { direct: string; github: string };

function Result({ links, reset }: { links: Links; reset: () => void }) {
  const [copied, setCopied] = useState('');
  async function copy(url: string, field: HTMLInputElement | null) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
    } catch {
      field?.select();
      setCopied('manual');
    }
  }
  return (
    <div className={styles.panel} role="status">
      <h2 className="flex items-center gap-3"><Check className="text-teal-300" />تم رفع الملف</h2>
      <p className="mb-6 text-slate-300">انسخ الرابط المباشر والصقه في حقل الرابط على سلة.</p>
      {([['رابط المتجر المباشر', links.direct], ['رابط GitHub المباشر', links.github]] as const).map(([label, url]) =>
        <div key={url} className="mb-5">
          <label className="text-sm" htmlFor={label === 'رابط المتجر المباشر' ? 'direct' : 'github'}>{label}</label>
          <div className={styles.field}>
            <Link2 size={18} />
            <input id={url === links.direct ? 'direct' : 'github'} dir="ltr" readOnly value={url} onFocus={e => e.target.select()} />
            <button type="button" aria-label={'نسخ ' + label} onClick={e => copy(url, e.currentTarget.parentElement?.querySelector('input') ?? null)}>
              {copied === url ? <Check /> : <Copy size={19} />}
            </button>
          </div>
        </div>
      )}
      {copied && <p>{copied === 'manual' ? 'حدّد الرابط وانسخه يدويًا.' : 'تم نسخ الرابط'}</p>}
      <a className="inline-flex items-center gap-2 text-cyan-200" href={links.direct} target="_blank" rel="noopener noreferrer">فتح الملف <ArrowUpLeft size={17}/></a>
      <button className={styles.action} onClick={reset}>رفع ملف آخر</button>
    </div>
  );
}

export default function UploadForm() {
  const picker = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const [code, setCode] = useState('');
  const [drag, setDrag] = useState(false);
  const [progress, setProgress] = useState<number>();
  const [error, setError] = useState('');
  const [links, setLinks] = useState<Links>();
  const busy = progress !== undefined;
  const request = useRef<AbortController | XMLHttpRequest | null>(null);

  function select(files: FileList | null) {
    if (busy || !files?.length) return;
    const item = files[0];
    const ext = formatOf(item.name);
    setFile(undefined);
    if (files.length !== 1) return setError('اختر ملفًا واحدًا في كل مرة.');
    if (!ext || !item.name.includes('.')) return setError('اختر صيغة من الصيغ المدعومة.');
    if (!item.size || item.size > maxBytes) return setError('اختر ملفًا غير فارغ حتى 25 ميجابايت.');
    if (ext === 'svg' && item.size > 2097152) return setError('أقصى حجم لملف SVG هو 2 ميجابايت.');
    setError('');
    setFile(item);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !file) return;
    if (!/^[!-~]{16,128}$/.test(code.trim())) return setError('تحقق من كود الرفع الذي استلمته من الدعم.');
    setError('');
    setProgress(0);
    const controller = new AbortController();
    request.current = controller;
    const ext = formatOf(file.name)!;
    const headers = {
      'X-Upload-Code': code.trim(), 'X-File-Format': ext, 'X-File-Size': String(file.size),
    };
    try {
      const init = await fetch('/api/upload', {
        method: 'POST', headers: { ...headers, 'X-Upload-Step': 'prepare' }, signal: controller.signal,
      });
      const ticket = await init.json();
      if (!init.ok) {
        setError(ticket.error || 'تعذّر بدء الرفع.');
        setProgress(undefined);
        return;
      }
      if (!ticket.local) {
        const { put } = await import('@vercel/blob/client');
        await put(ticket.pathname, file, {
          access: 'private', token: ticket.clientToken, contentType: formats[ext],
          abortSignal: controller.signal,
          onUploadProgress: ({ percentage }) => setProgress(Math.floor(percentage)),
        });
        setProgress(100);
        const result = await fetch('/api/upload', {
          method: 'POST', headers: { ...headers, 'X-Upload-Id': ticket.id }, signal: controller.signal,
        });
        const data = await result.json();
        if (result.status === 201 && data.path && data.github) {
          setLinks({ direct: location.origin + data.path, github: data.github });
          setFile(undefined);
        } else setError(data.error || 'تعذّر إتمام الرفع.');
        setProgress(undefined);
        return;
      }
    } catch {
      if (!controller.signal.aborted) setError('تعذّر الاتصال بخدمة الرفع. حاول مرة أخرى.');
      setProgress(undefined);
      return;
    }
    const xhr = new XMLHttpRequest();
    request.current = xhr;
    xhr.open('POST', '/api/upload');
    xhr.responseType = 'json';
    xhr.timeout = 180000;
    xhr.setRequestHeader('X-Upload-Code', code.trim());
    xhr.setRequestHeader('X-File-Format', formatOf(file.name)!);
    xhr.upload.onprogress = e => { if (e.lengthComputable) setProgress(Math.floor(e.loaded * 100 / e.total)); };
    xhr.onload = () => {
      if (xhr.status === 201 && xhr.response?.path && xhr.response?.github) {
        setLinks({ direct: location.origin + xhr.response.path, github: xhr.response.github });
        setFile(undefined);
      } else setError(xhr.response?.error || 'تعذّر الرفع. تحقق من حجم الملف وحاول مرة أخرى.');
    };
    xhr.onerror = xhr.ontimeout = () => setError('انقطع الاتصال. تحقق من الإنترنت وحاول مرة أخرى.');
    xhr.onloadend = () => { setProgress(undefined); request.current = null; };
    xhr.send(file);
  }

  if (links) return <Result links={links} reset={() => setLinks(undefined)} />;
  return (
    <form className={styles.panel} onSubmit={submit}>
      <h2>رفع ملف</h2>
      <input hidden ref={picker} type="file" accept={Object.keys(formats).map(t => '.' + t).join(',')}
        onChange={e => { select(e.target.files); e.target.value = ''; }} />
      <button type="button" disabled={busy} className={styles.drop} data-drag={drag}
        onDragOver={e => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); select(e.dataTransfer.files); }}
        onClick={() => picker.current?.click()}>
        {file ? <FileCheck2 /> : <CloudUpload />}
        <strong dir="auto">{file ? file.name : 'اسحب ملفك وأفلته هنا'}</strong>
        <span>{file ? (file.size / 1048576).toFixed(2) + ' MB' : 'أو اختر ملفًا من جهازك'}</span>
        <small>{file ? 'اضغط لتغيير الملف' : 'حتى 25 ميجابايت للملف الواحد'}</small>
      </button>
      <details className="text-sm text-slate-300 my-4">
        <summary className="cursor-pointer">الصيغ المدعومة</summary>
        <p dir="ltr" className="text-right mt-2">{Object.keys(formats).join(' · ').toUpperCase()}</p>
        <p>ملف SVG ثابت حتى 2 ميجابايت، وGLB بإصدار 2 مع موارده المضمّنة.</p>
      </details>
      <label htmlFor="code" className="font-medium">كود الرفع</label>
      <div className={styles.field}>
        <KeyRound size={19} />
        <input id="code" autoComplete="off" type="password" required disabled={busy} value={code}
          placeholder="أدخل الكود الذي استلمته من الدعم" onChange={e => setCode(e.target.value)} />
      </div>
      <p className="flex gap-2 text-sm text-slate-300 mt-4"><Globe2 size={17} className="shrink-0 mt-0.5"/>الملفات تُنشر علنًا على GitHub. لا ترفع ملفات خاصة.</p>
      {error && <p role="alert" className="mt-3 text-rose-300">{error}</p>}
      <button className={styles.action} disabled={!file || !code.trim() || busy} aria-live="polite">
        {busy ? progress === 100 ? 'جارٍ الحفظ في GitHub…' : 'جارٍ الرفع ' + progress + '%' : <>رفع الملف والحصول على الرابط <ArrowUpLeft size={20}/></>}
      </button>
      {busy && progress < 100 && <button type="button" className="flex gap-1 mt-3 mx-auto" onClick={() => request.current?.abort()}><X size={18}/>إلغاء الرفع</button>}
    </form>
  );
}
