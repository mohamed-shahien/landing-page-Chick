import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../app/api/upload/route';
import { maxBytes, partBytes } from '../app/upload/formats';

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

const code = 'test-only-123456789';
const repo = 'test-owner/test-assets';
const endpoint = 'https://api.github.com/repos/' + repo;
const sha = 'a'.repeat(40);

function send(bytes: Uint8Array, format: string, size = bytes.length, ticket = '', key = code) {
  process.env.ASSETS_GITHUB_TOKEN = 'fake-test-token';
  process.env.ASSETS_GITHUB_REPO = repo;
  process.env.UPLOAD_CODES = code;
  return POST(new Request('https://themechic.com/api/upload', {
    method: 'POST', body: new Uint8Array(bytes),
    headers: {
      'x-upload-code': key, 'x-file-format': format, 'content-length': String(bytes.length),
      'x-file-size': String(size), 'x-upload-ticket': ticket,
    },
  }));
}

test('publishes only to the public asset repository and returns a single raw link', async t => {
  const body = Buffer.from(svg);
  let isPrivate = true;
  const mock = t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(new Headers(init.headers).get('authorization'), 'Bearer fake-test-token');
    if (init.method !== 'PUT') {
      assert.equal(url, endpoint);
      return Response.json({ full_name: repo, private: isPrivate });
    }
    assert.ok(url.startsWith(endpoint + '/contents/uploads/'));
    assert.equal(JSON.parse(String(init.body)).content, body.toString('base64'));
    return Response.json({ commit: { sha } }, { status: 201 });
  });
  assert.equal((await send(body, 'svg', body.length, '', 'wrong')).status, 401);
  assert.equal((await send(body, 'mp4', maxBytes + 1)).status, 413);
  assert.equal((await send(Buffer.from('not an svg file'), 'svg')).status, 422);
  assert.equal(mock.mock.callCount(), 0);
  assert.equal((await send(body, 'svg')).status, 502);
  isPrivate = false;
  const response = await send(body, 'svg');
  assert.equal(response.status, 201);
  const result = await response.json();
  assert.deepEqual(Object.keys(result), ['github']);
  assert.ok(result.github.startsWith('https://raw.githubusercontent.com/' + repo + '/' + sha + '/uploads/'));
  assert.ok(result.github.endsWith('.svg'));
});

test('25 MiB multipart upload preserves bytes and rejects altered or incomplete sessions', async t => {
  const video = Buffer.alloc(maxBytes);
  video.writeUInt32BE(24);
  video.write('ftypisom', 4);
  for (let i = partBytes; i < maxBytes; i += partBytes) video[i] = i / partBytes;
  const objects = new Map<string, Buffer>();
  let commits = 0;
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    if (url === endpoint) return Response.json({ full_name: repo, private: false });
    if (url === endpoint + '/git/blobs' && init.method === 'POST') {
      const id = String(objects.size + 1).padStart(40, '0');
      const bytes = Buffer.from(JSON.parse(String(init.body)).content, 'base64');
      assert.equal(bytes.length, partBytes + 28);
      assert.equal(bytes.includes('ftypisom'), false);
      objects.set(id, bytes);
      return Response.json({ sha: id }, { status: 201 });
    }
    if (url.startsWith(endpoint + '/git/blobs/')) {
      const bytes = objects.get(url.slice(-40))!;
      return new Response(new Uint8Array(bytes));
    }
    assert.equal(init.method, 'PUT');
    assert.ok(url.startsWith(endpoint + '/contents/uploads/'));
    const data = Buffer.from(JSON.parse(String(init.body)).content, 'base64');
    assert.ok(data.equals(video));
    commits++;
    return Response.json({ commit: { sha } }, { status: 201 });
  });
  let ticket = '';
  for (let offset = 0; offset < maxBytes; offset += partBytes) {
    const chunk = video.subarray(offset, offset + partBytes);
    if (ticket) {
      assert.equal((await send(chunk, 'mp4', maxBytes, 'bad' + ticket)).status, 400);
      assert.equal((await send(chunk, 'webm', maxBytes, ticket)).status, 400);
      assert.equal((await send(chunk.subarray(1), 'mp4', maxBytes, ticket)).status, 400);
    }
    const response = await send(chunk, 'mp4', maxBytes, ticket);
    if (offset + chunk.length < maxBytes) {
      assert.equal(response.status, 202);
      ticket = (await response.json()).ticket;
      assert.ok(ticket && !ticket.includes('fake-test-token'));
    } else {
      assert.equal(response.status, 201);
      const result = await response.json();
      assert.deepEqual(Object.keys(result), ['github']);
      assert.ok(result.github.endsWith('.mp4'));
    }
  }
  assert.equal(objects.size, 6);
  assert.equal(commits, 1);
});
