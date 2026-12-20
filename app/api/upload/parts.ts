import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
import { partBytes, type Format } from '../../upload/formats';

type Session = { expires: number; key: string; parts: string[] };

function seal(key: Buffer, bytes: Buffer, context: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(context));
  return Buffer.concat([iv, cipher.update(bytes), cipher.final(), cipher.getAuthTag()]);
}

function open(key: Buffer, bytes: Buffer, context: string) {
  const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(bytes.subarray(-16));
  return Buffer.concat([decipher.update(bytes.subarray(12, -16)), decipher.final()]);
}

// Each request can land on a different server. Only the client carries the sealed
// session. Intermediate Git objects are encrypted and never added to a Git tree.
export function uploadSession(token: string, userCode: string, repo: string, ext: Format, size: number, ticket: string | null) {
  const key = Buffer.from(hkdfSync('sha256', token, userCode, 'themechic-upload-v1', 32));
  const scope = JSON.stringify([repo, ext, size]);
  if (ticket && ticket.length > 2048) throw new Error('Invalid ticket');
  const session: Session = ticket
    ? JSON.parse(open(key, Buffer.from(ticket, 'base64url'), scope).toString('utf8'))
    : { expires: Date.now() + 15 * 60_000, key: randomBytes(32).toString('base64'), parts: [] };
  if (session.expires <= Date.now()) throw new Error('Expired upload');
  const partKey = Buffer.from(session.key, 'base64');
  const remaining = size - session.parts.length * partBytes;
  const endpoint = 'https://api.github.com/repos/' + repo + '/git/blobs';
  const headers = { Authorization: 'Bearer ' + token, 'User-Agent': 'ThemeChic-Uploads' };

  return {
    remaining,
    async append(data: Buffer) {
      const content = seal(partKey, data, String(session.parts.length)).toString('base64');
      const res = await fetch(endpoint, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(45000),
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ encoding: 'base64', content }),
      });
      if (res.status !== 201) throw new Error('Part upload failed');
      const { sha } = await res.json();
      if (typeof sha !== 'string' || !/^[0-9a-f]{40}$/.test(sha)) throw new Error('Invalid part id');
      session.parts.push(sha);
      return seal(key, Buffer.from(JSON.stringify(session)), scope).toString('base64url');
    },
    async assemble(last: Buffer) {
      if (!session.parts.length) return last;
      const parts = await Promise.all(session.parts.map(async (sha, index) => {
        const res = await fetch(endpoint + '/' + sha, {
          headers: { ...headers, Accept: 'application/vnd.github.raw+json' },
          cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(30000),
        });
        if (!res.ok) throw new Error('Missing part');
        const bytes = open(partKey, Buffer.from(await res.arrayBuffer()), String(index));
        if (bytes.length !== partBytes) throw new Error('Invalid part length');
        return bytes;
      }));
      return Buffer.concat([...parts, last]);
    },
  };
}
