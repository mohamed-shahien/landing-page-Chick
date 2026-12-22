'use client';

import { useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpLeft,
  Check,
  CloudUpload,
  Copy,
  FileCheck2,
  Globe2,
  KeyRound,
  Link2,
  X,
} from '../components/Icons';
import { formatOf, formats, maxBytes, partBytes } from './formats';
import styles from './upload.module.css';

function Result({ url, reset }: { url: string; reset: () => void }) {
  const field = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage('تم نسخ الرابط');
    } catch {
      field.current?.select();
      setMessage('حدّد الرابط وانسخه يدويًا.');
    }
  }
  return (
    <div className={styles.panel} role="status">
      <div className={styles.steps}>
        <span data-current>03 / الرابط المباشر</span>
      </div>
      <h2 className="flex items-center gap-3">
        <Check className="success" />
        تم رفع الملف
      </h2>
      <p className="mb-6 muted">انسخ الرابط المباشر والصقه في حقل الرابط على سلة.</p>
      <label className="text-sm" htmlFor="github">
        رابط GitHub المباشر
      </label>
      <div className={styles.field}>
        <Link2 size={18} />
        <input
          id="github"
          ref={field}
          dir="ltr"
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
        />
        <button type="button" aria-label="نسخ رابط GitHub المباشر" onClick={copy}>
          <Copy size={19} />
        </button>
      </div>
      {message && <p>{message}</p>}
      <a
        className="mt-5 inline-flex items-center gap-2 underline"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
      >
        فتح الملف <ArrowUpLeft size={17} />
      </a>
      <button className={styles.action} onClick={reset}>
        رفع ملف آخر
      </button>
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
  const [url, setUrl] = useState<string>();
  const busy = progress !== undefined;
  const request = useRef<XMLHttpRequest | null>(null);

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
    if (!/^[!-~]{16,128}$/.test(code.trim()))
      return setError('تحقق من كود الرفع الذي استلمته من الدعم.');
    setError('');
    setProgress(0);
    const ext = formatOf(file.name)!;
    let ticket = '';
    try {
      for (let offset = 0; offset < file.size; offset += partBytes) {
        const xhr = new XMLHttpRequest();
        request.current = xhr;
        xhr.open('POST', '/api/upload');
        xhr.responseType = 'json';
        xhr.timeout = 210000;
        xhr.setRequestHeader('X-Upload-Code', code.trim());
        xhr.setRequestHeader('X-File-Format', ext);
        xhr.setRequestHeader('X-File-Size', String(file.size));
        if (ticket) xhr.setRequestHeader('X-Upload-Ticket', ticket);
        xhr.upload.onprogress = (e) => setProgress(Math.floor(((offset + e.loaded) * 100) / file.size));
        await new Promise<void>((resolve, reject) => {
          xhr.onload = () => resolve();
          xhr.onerror = xhr.ontimeout = () => reject(new Error('connection'));
          xhr.onabort = () => reject(new DOMException('Cancelled', 'AbortError'));
          xhr.send(file.slice(offset, offset + partBytes));
        });
        if (xhr.status === 201 && xhr.response?.github) {
          setUrl(xhr.response.github);
          setFile(undefined);
          return;
        }
        if (xhr.status !== 202 || !xhr.response?.ticket) {
          setError(xhr.response?.error || 'تعذّر رفع الملف. حاول مجددًا.');
          return;
        }
        ticket = xhr.response.ticket;
      }
      setError('لم يكتمل الرفع. حاول مجددًا.');
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setError('تعذّر الاتصال بخدمة الرفع. حاول مرة أخرى.');
      }
    } finally {
      setProgress(undefined);
      request.current = null;
    }
  }

  if (url) return <Result url={url} reset={() => setUrl(undefined)} />;
  return (
    <form className={styles.panel} onSubmit={submit}>
      <div className={styles.steps}>
        <span data-current={!file}>01 اختيار الملف</span>
        <span data-current={!!file && !busy}>02 كود الرفع</span>
        <span data-current={busy}>03 الرابط</span>
      </div>
      <h2>{busy ? 'جارٍ رفع الملف' : file ? 'ملفك جاهز للرفع' : 'اختر ملفًا من جهازك'}</h2>
      <input
        hidden
        ref={picker}
        type="file"
        accept={Object.keys(formats)
          .map((t) => '.' + t)
          .join(',')}
        onChange={(e) => {
          select(e.target.files);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        disabled={busy}
        className={styles.drop}
        data-drag={drag}
        data-selected={!!file}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          select(e.dataTransfer.files);
        }}
        onClick={() => picker.current?.click()}
      >
        {file ? <FileCheck2 /> : <CloudUpload />}
        <strong dir="auto">{file ? file.name : 'اسحب ملفك وأفلته هنا'}</strong>
        <span>{file ? (file.size / 1048576).toFixed(2) + ' MB' : 'أو اضغط لتصفّح الملفات'}</span>
        <small>{file ? 'اضغط لاختيار ملف آخر' : 'حتى 25 ميجابايت للملف الواحد'}</small>
      </button>
      {busy && (
        <progress className={styles.progress} aria-label="نسبة الرفع" max="100" value={progress} />
      )}
      <details className="text-sm muted my-4">
        <summary className="cursor-pointer">الصيغ المدعومة</summary>
        <p dir="ltr" className="text-right mt-2">
          {Object.keys(formats).join(' · ').toUpperCase()}
        </p>
        <p>ملف SVG ثابت حتى 2 ميجابايت، وGLB بإصدار 2 مع موارده المضمّنة.</p>
      </details>
      <label htmlFor="code" className="font-medium">
        كود الرفع
      </label>
      <div className={styles.field}>
        <KeyRound size={19} />
        <input
          id="code"
          autoComplete="off"
          type="password"
          required
          disabled={busy}
          value={code}
          placeholder="أدخل الكود الذي استلمته من الدعم"
          onChange={(e) => setCode(e.target.value)}
        />
      </div>
      <p className="flex gap-2 text-sm muted mt-4">
        <Globe2 size={17} className="shrink-0 mt-0.5" />
        الملفات تُنشر علنًا على GitHub. لا ترفع ملفات خاصة.
      </p>
      {error && (
        <p role="alert" className="mt-3 error">
          {error}
        </p>
      )}
      <button className={styles.action} disabled={!file || !code.trim() || busy} aria-live="polite">
        {busy ? (
          progress === 100 ? (
            'جارٍ الحفظ في GitHub…'
          ) : (
            'جارٍ الرفع ' + progress + '%'
          )
        ) : (
          <>
            رفع الملف والحصول على الرابط <ArrowUpLeft size={20} />
          </>
        )}
      </button>
      {busy && progress < 100 && (
        <button
          type="button"
          className="flex gap-1 mt-3 mx-auto"
          onClick={() => request.current?.abort()}
        >
          <X size={18} />
          إلغاء الرفع
        </button>
      )}
    </form>
  );
}
