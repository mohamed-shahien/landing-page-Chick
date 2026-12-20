import { randomUUID, timingSafeEqual } from 'node:crypto';
import { formatOf, maxBytes, partBytes } from '../../upload/formats';
import { validContent } from './validate';
import { uploadSession } from './parts';

export const runtime = 'nodejs';
export const maxDuration = 180;
const attempts = new Map<number, number[]>();


function error(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const token = process.env.ASSETS_GITHUB_TOKEN;
  const repo = process.env.ASSETS_GITHUB_REPO ?? '';
  const codes = (process.env.UPLOAD_CODES ?? '').split(',').map(s => s.trim()).filter(s => /^[!-~]{16,128}$/.test(s));
  if (!token || !codes.length || !/^[\w-]+\/[\w-][\w.-]*$/.test(repo) ||
      repo.toLowerCase() === 'mohamed-shahien/landing-page-chick') {
    return error(503, 'خدمة الرفع غير مفعّلة حاليًا. تواصل مع دعم ثيم شيك.');
  }
  const origin = request.headers.get('origin');
  const hosts = ['themechic.com', 'www.themechic.com', process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL];
  if (origin && !hosts.some(host => host && origin === 'https://' + host) &&
      !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
    return error(403, 'افتح صفحة الرفع على موقع ثيم شيك.');
  }
  const input = Buffer.from(request.headers.get('x-upload-code') ?? '');
  const index = codes.findIndex(code => Buffer.byteLength(code) === input.length && timingSafeEqual(input, Buffer.from(code)));
  if (index < 0) return error(401, 'كود الرفع غير صحيح. راجعه وحاول مرة أخرى.');
  const ext = formatOf(request.headers.get('x-file-format') ?? '');
  if (!ext) return error(415, 'صيغة الملف غير مدعومة.');
  const length = Number(request.headers.get('content-length'));
  const size = Number(request.headers.get('x-file-size') ?? length);
  if (!request.body || !Number.isSafeInteger(size) || size <= 0 || size > maxBytes ||
      length <= 0 || length > partBytes || (ext === 'svg' && size > 2097152)) {
    return error(413, 'حجم الملف غير صالح أو أكبر من الحد المسموح.');
  }

  const ticket = request.headers.get('x-upload-ticket');
  let session;
  try {
    session = uploadSession(token, codes[index], repo, ext, size, ticket);
  } catch {
    return error(400, 'انتهت جلسة الرفع أو تغيّرت بيانات الملف. ابدأ الرفع مجددًا.');
  }
  if (length !== Math.min(partBytes, session.remaining)) return error(400, 'حجم الجزء غير صحيح.');

  const now = Date.now();
  // Separate limits for starting uploads and resuming a ticket on this instance.
  const bucket = ticket ? -index - 1 : index;
  const recent = (attempts.get(bucket) ?? []).filter(time => time > now - 3600000);
  if (recent.length >= (ticket ? 120 : 20)) return error(429, 'وصلت إلى حد الرفع في الساعة. حاول لاحقًا.');
  attempts.set(bucket, [...recent, now]);

  try {
    const part = Buffer.from(await request.arrayBuffer());
    if (part.length !== length) return error(400, 'لم يكتمل إرسال الملف.');
    if (session.remaining > partBytes) {
      return Response.json({ ticket: await session.append(part) }, {
        status: 202, headers: { 'Cache-Control': 'no-store' },
      });
    }
    const data = await session.assemble(part);
    if (data.length !== size || !validContent(data, ext)) {
      return error(422, ext === 'svg' ? 'استخدم SVG ثابتًا حتى 2 ميجابايت، بدون أكواد أو أنماط CSS أو روابط خارجية.' :
        'محتوى الملف لا يطابق الصيغة المدعومة. تحقق من الملف وأعد تصديره.');
    }
    const headers = {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ThemeChic-Uploads',
    };
    const endpoint = 'https://api.github.com/repos/' + repo;
    const target = await fetch(endpoint, {
      headers, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(12000),
    });
    const metadata = target.ok ? await target.json() : null;
    if (metadata?.private !== false || metadata.archived ||
        metadata.full_name?.toLowerCase() !== repo.toLowerCase()) {
      return error(502, 'مستودع الملفات غير متاح. تواصل مع الدعم.');
    }
    const name = randomUUID() + '.' + ext;
    const file = 'uploads/' + name;
    const result = await fetch(endpoint + '/contents/' + file, {
      method: 'PUT',
      redirect: 'error',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message: 'Add ' + name, content: data.toString('base64') }),
      signal: AbortSignal.timeout(90000),
    });
    if (result.status !== 201) {
      console.error('GitHub upload failed', result.status, result.headers.get('x-github-request-id'));
      return error(502, 'تعذّر حفظ الملف في GitHub. حاول لاحقًا أو تواصل مع الدعم.');
    }
    const { commit } = await result.json();
    if (!/^[a-f0-9]{40}$/.test(commit?.sha)) throw new Error('Invalid commit');
    return Response.json({
      github: 'https://raw.githubusercontent.com/' + repo + '/' + commit.sha + '/' + file,
    }, { status: 201 });
  } catch {
    return error(503, 'تعذّر إتمام الرفع. حاول مرة أخرى أو تواصل مع الدعم.');
  }
}
