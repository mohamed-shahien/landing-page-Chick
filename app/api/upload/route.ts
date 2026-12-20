import { randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { mediaDir } from '../../storage';
import { formatOf, maxBytes } from '../../upload/formats';
import { validContent } from './validate';
import { del, get, put } from '@vercel/blob';
import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client';
import { formats } from '../../upload/formats';

export const runtime = 'nodejs';
export const maxDuration = 120;
const attempts = new Map<number, number[]>();
let busy = false;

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
  const cloud = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  if (!cloud && process.env.VERCEL === '1') return error(503, 'مساحة تخزين الملفات غير متصلة. تواصل مع الدعم.');
  const prepare = request.headers.get('x-upload-step') === 'prepare';
  const pending = request.headers.get('x-upload-id');
  if (pending && (!cloud || !/^[a-f0-9-]{36}$/.test(pending))) return error(400, 'معرّف رفع غير صالح.');
  const size = Number(request.headers.get(pending || prepare ? 'x-file-size' : 'content-length'));
  if (!Number.isInteger(size) || size <= 0 || size > maxBytes || (ext === 'svg' && size > 2097152)) {
    return error(413, 'الملف فارغ أو يتجاوز 25 ميجابايت.');
  }

  const now = Date.now();
  const bucket = prepare ? -index - 1 : index;
  const recent = (attempts.get(bucket) ?? []).filter(time => time > now - 3600000);
  if (recent.length >= 20) return error(429, 'وصلت إلى حد الرفع في الساعة. حاول لاحقًا.');
  if (prepare) {
    if (!cloud) return Response.json({ local: true });
    attempts.set(bucket, [...recent, now]);
    const id = randomUUID();
    const pathname = 'pending/' + index + '/' + id + '.' + ext;
    const clientToken = await generateClientTokenFromReadWriteToken({
      pathname, maximumSizeInBytes: size, allowedContentTypes: [formats[ext]],
      validUntil: now + 600000, addRandomSuffix: false, allowOverwrite: false, ttlDays: 1,
    });
    return Response.json({ id, pathname, clientToken }, { headers: { 'Cache-Control': 'no-store' } });
  }
  // Serialize writes to the same Git branch and bound peak memory per instance.
  if (busy) return error(429, 'هناك ملف قيد الرفع. حاول بعد قليل.');
  busy = true;
  attempts.set(bucket, [...recent, now]);
  const name = randomUUID() + '.' + ext;
  const temp = path.join(mediaDir, name + '.part');
  const staged = pending ? 'pending/' + index + '/' + pending + '.' + ext : null;
  let cleanup: string | undefined;
  try {
    let data: Buffer;
    if (staged) {
      const blob = await get(staged, { access: 'private', useCache: false });
      if (!blob || blob.statusCode !== 200 || blob.blob.size !== size) {
        return error(422, 'لم يكتمل رفع الملف. حاول مجددًا.');
      }
      data = Buffer.from(await new Response(blob.stream).arrayBuffer());
    } else {
      data = Buffer.from(await request.arrayBuffer());
    }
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
    if (cloud) {
      const saved = await put('media/' + name, data, {
        access: 'private', contentType: formats[ext], addRandomSuffix: false,
      });
      cleanup = saved.url;
    } else {
      await mkdir(mediaDir, { recursive: true });
      await writeFile(temp, data, { flag: 'wx' });
    }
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
    if (!cloud) await rename(temp, path.join(/* turbopackIgnore: true */ mediaDir, name));
    cleanup = undefined;
    return Response.json({
      path: '/media/' + name,
      github: 'https://raw.githubusercontent.com/' + repo + '/' + commit.sha + '/' + file,
    }, { status: 201 });
  } catch {
    return error(503, 'تعذّر إتمام الرفع. حاول مرة أخرى أو تواصل مع الدعم.');
  } finally {
    busy = false;
    if (!cloud) await rm(temp, { force: true }).catch(() => {});
    if (cleanup) await del(cleanup).catch(() => console.error('Blob rollback failed'));
    if (staged) await del(staged).catch(() => console.error('Pending blob cleanup failed'));
  }
}
