import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { get, head, BlobNotFoundError } from '@vercel/blob';
import { mediaDir } from '../../storage';
import { formatOf, formats } from '../../upload/formats';

export const runtime = 'nodejs';

export async function GET(request: Request, context: RouteContext<'/media/[name]'>) {
  const { name } = await context.params;
  const ext = formatOf(name);
  if (!ext || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.[a-z0-9]+$/.test(name)) {
    return new Response(null, { status: 404 });
  }
  const file = path.join(mediaDir, name);
  const cloud = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  const key = 'media/' + name;
  let size: number;
  try {
    size = cloud ? (await head(key)).size : (await stat(file)).size;
  } catch (err) {
    return new Response(null, { status: !cloud || err instanceof BlobNotFoundError ? 404 : 503 });
  }
  const headers = new Headers({
    'Content-Type': formats[ext],
    'Content-Disposition': 'inline',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=86400',
  });
  const range = request.headers.get('range');
  let start = 0;
  let end = size - 1;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match) {
      start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
      if (match[1] && match[2]) end = Math.min(end, Number(match[2]));
    }
    if (!match || start > end) {
      return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
    }
    headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
  }
  headers.set('Content-Length', String(end - start + 1));
  let stream: ReadableStream | null = null;
  if (request.method !== 'HEAD') {
    if (cloud) {
      const blob = await get(key, {
        access: 'private',
        headers: range ? { Range: 'bytes=' + start + '-' + end } : undefined,
      });
      if (!blob?.stream) return new Response(null, { status: 404 });
      if (range && !blob.headers.has('content-range')) {
        // Some storage gateways ignore Range and return the full object.
        const bytes = await new Response(blob.stream).arrayBuffer();
        stream = new Response(bytes.slice(start, end + 1)).body;
      } else stream = blob.stream;
    } else {
      stream = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream;
    }
  }
  return new Response(stream, { status: range ? 206 : 200, headers });
}

export const HEAD = GET;

export function OPTIONS() {
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Range, Content-Type',
  } });
}
