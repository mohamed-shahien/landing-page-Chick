import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, unlink, rmdir } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { validContent } from '../app/api/upload/validate';

const svg = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="2"/></svg>';

test('rejects active SVG, fake video and invalid GLB', () => {
  assert.equal(validContent(Buffer.from(svg), 'svg'), true);
  for (const element of ['<script/>','<g onload="x"/>','<use href="https://example.org"/>']) {
    assert.equal(validContent(Buffer.from(svg.replace('<circle r="2"/>', element)), 'svg'), false);
  }
  assert.equal(validContent(Buffer.from(svg), 'mp4'), false);
  assert.equal(validContent(Buffer.from(svg), 'glb'), false);
  const json = Buffer.from('{"asset":{"version":"2.0"}} ');
  const glb = Buffer.alloc(20 + json.length);
  glb.write('glTF');
  glb.writeUInt32LE(2, 4);
  glb.writeUInt32LE(glb.length, 8);
  glb.writeUInt32LE(json.length, 12);
  glb.write('JSON', 16);
  json.copy(glb, 20);
  assert.equal(validContent(glb, 'glb'), true);
});

test('authorized upload, public repository, direct links and byte ranges', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'chic-test-'));
  t.after(async () => {
    for (const name of await readdir(dir)) await unlink(path.join(dir, name));
    await rmdir(dir);
  });
  process.env.MEDIA_DIR = dir;
  delete process.env.VERCEL;
  delete process.env.BLOB_READ_WRITE_TOKEN;
  process.env.ASSETS_GITHUB_TOKEN = 'fake-test-token';
  const repo = 'test-owner/test-assets';
  process.env.ASSETS_GITHUB_REPO = repo;
  const code = 'test-only-123456789';
  process.env.UPLOAD_CODES = code;
  const { POST } = await import('../app/api/upload/route');
  const { GET } = await import('../app/media/[name]/route');
  const upload = (key = code, body = svg, size = body.length) => POST(new Request('https://themechic.com/api/upload', {
    method: 'POST', body,
    headers: { 'x-upload-code': key, 'x-file-format': 'svg', 'content-length': String(size) },
  }));
  let isPrivate = true;
  const sha = 'a'.repeat(40);
  const mock = t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(new Headers(init.headers).get('authorization'), 'Bearer fake-test-token');
    if (init.method !== 'PUT') {
      assert.equal(url, 'https://api.github.com/repos/' + repo);
      return Response.json({ full_name: repo, private: isPrivate });
    }
    assert.ok(url.startsWith('https://api.github.com/repos/' + repo + '/contents/uploads/'));
    assert.equal(JSON.parse(String(init.body)).content, Buffer.from(svg).toString('base64'));
    return Response.json({ commit: { sha } }, { status: 201 });
  });
  assert.equal((await upload('wrong')).status, 401);
  assert.equal((await upload(code, svg, 26 * 1024 ** 2)).status, 413);
  assert.equal((await upload(code, 'not an svg file')).status, 422);
  assert.equal(mock.mock.callCount(), 0);
  assert.equal((await upload()).status, 502);
  assert.deepEqual(await readdir(dir), []);
  isPrivate = false;
  const response = await upload();
  assert.equal(response.status, 201);
  const links = await response.json();
  const name = path.basename(links.path);
  assert.equal(links.github, 'https://raw.githubusercontent.com/' + repo + '/' + sha + '/uploads/' + name);
  assert.deepEqual(await readdir(dir), [name]);
  const read = (range?: string) => GET(new Request('https://themechic.com' + links.path, {
    headers: range ? { range } : {},
  }), { params: Promise.resolve({ name }) });
  const full = await read();
  assert.equal(full.headers.get('content-type'), 'image/svg+xml');
  assert.equal(full.headers.get('access-control-allow-origin'), '*');
  assert.equal(await full.text(), svg);
  const partial = await read('bytes=0-3');
  assert.equal(partial.status, 206);
  assert.equal(await partial.text(), '<svg');
  assert.equal((await read('bytes=9999-')).status, 416);
});

test('Vercel requires storage and issues scoped upload tickets for large files', async () => {
  process.env.VERCEL = '1';
  process.env.ASSETS_GITHUB_REPO = 'test-owner/test-assets';
  process.env.ASSETS_GITHUB_TOKEN = 'test-github-token';
  const code = 'test-only-123456789';
  process.env.UPLOAD_CODES = code;
  delete process.env.BLOB_READ_WRITE_TOKEN;
  const { POST } = await import('../app/api/upload/route');
  const { getPayloadFromClientToken } = await import('@vercel/blob/client');
  const prepare = (key = code) => POST(new Request('https://themechic.com/api/upload', {
    method: 'POST',
    headers: {
      'x-upload-step': 'prepare', 'x-upload-code': key, 'x-file-format': 'mp4',
      'x-file-size': String(25 * 1024 * 1024),
    },
  }));
  assert.equal((await prepare()).status, 503);
  process.env.BLOB_READ_WRITE_TOKEN = ['vercel', 'blob', 'rw', 'teststore', 'testsecret'].join('_');
  assert.equal((await prepare('bad')).status, 401);
  const response = await prepare();
  assert.equal(response.status, 200);
  const ticket = await response.json();
  assert.match(ticket.pathname, /^pending\/0\/[a-f0-9-]{36}\.mp4$/);
  assert.equal(JSON.stringify(ticket).includes('testsecret'), false);
  const payload = getPayloadFromClientToken(ticket.clientToken);
  assert.equal(payload.maximumSizeInBytes, 25 * 1024 * 1024);
  assert.deepEqual(payload.allowedContentTypes, ['video/mp4']);
  assert.equal(payload.allowOverwrite, false);
  assert.equal(payload.ttlDays, 1);
});
